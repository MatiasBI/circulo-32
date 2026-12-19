import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import type { Pod } from "./model";

const redisUrl =
  process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
const redisToken =
  process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
const hasRedis = Boolean(redisUrl && redisToken);
const folder = path.join(process.cwd(), ".data");
const locks = new Map<string, Promise<unknown>>();
const limits = new Map<string, { count: number; expires: number }>();
export class ApiError extends Error {
  constructor(
    message: string,
    public status = 400,
  ) {
    super(message);
  }
}
export function checkStorage() {
  if (process.env.VERCEL && !hasRedis)
    throw new ApiError(
      "Falta conectar la base del pod. Conectá Upstash Redis desde Storage en Vercel y volvé a desplegar.",
      503,
    );
}
export function keyFor(token: string | null) {
  if (!token || !/^[A-Za-z0-9_-]{32}$/.test(token))
    throw new ApiError("Este link del pod no es válido.", 404);
  return `circulo:pod:${createHash("sha256").update(token).digest("hex")}`;
}
async function redis<T>(command: (string | number)[]): Promise<T> {
  const response = await fetch(redisUrl!, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${redisToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(command),
    cache: "no-store",
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok)
    throw new ApiError(
      "No pudimos conectar con la base. Probá de nuevo en un momento.",
      503,
    );
  const data = await response.json();
  if (data.error)
    throw new ApiError(
      "La base del pod no está disponible. Probá de nuevo.",
      503,
    );
  return data.result as T;
}
async function rawGet(key: string): Promise<string | null> {
  checkStorage();
  if (hasRedis) return redis<string | null>(["GET", key]);
  try {
    return await readFile(
      path.join(folder, key.replaceAll(":", "_") + ".json"),
      "utf8",
    );
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw error;
  }
}
async function writeLocal(key: string, value: string) {
  await mkdir(folder, { recursive: true });
  const target = path.join(folder, key.replaceAll(":", "_") + ".json");
  const temporary = `${target}.${randomBytes(6).toString("hex")}.tmp`;
  await writeFile(temporary, value, "utf8");
  await rename(temporary, target);
}
export async function readPod(token: string | null): Promise<Pod> {
  const value = await rawGet(keyFor(token));
  if (!value)
    throw new ApiError(
      "No encontramos este pod. Revisá que el link esté completo.",
      404,
    );
  return JSON.parse(value) as Pod;
}
export async function createPod(input: Pick<Pod, "name" | "members" | "mode">) {
  checkStorage();
  const token = randomBytes(24).toString("base64url");
  const pod: Pod = {
    ...input,
    createdAt: new Date().toISOString(),
    decks: [],
    version: 1,
  };
  const key = keyFor(token);
  if (hasRedis) await redis(["SET", key, JSON.stringify(pod), "NX"]);
  else await writeLocal(key, JSON.stringify(pod));
  return { token, pod };
}
// Compare-and-set keeps concurrent edits from overwriting another player's deck.
export async function mutatePod(
  token: string | null,
  change: (pod: Pod) => Pod,
): Promise<Pod> {
  const key = keyFor(token);
  const perform = async () => {
    for (let attempt = 0; attempt < 6; attempt++) {
      const before = await rawGet(key);
      if (!before) throw new ApiError("No encontramos este pod.", 404);
      const pod = JSON.parse(before) as Pod;
      const next = { ...change(pod), version: pod.version + 1 };
      const after = JSON.stringify(next);
      if (!hasRedis) {
        await writeLocal(key, after);
        return next;
      }
      const result = await redis<number>([
        "EVAL",
        "if redis.call('GET', KEYS[1]) == ARGV[1] then redis.call('SET', KEYS[1], ARGV[2]); return 1 else return 0 end",
        1,
        key,
        before,
        after,
      ]);
      if (result === 1) return next;
    }
    throw new ApiError(
      "El pod está actualizando varios decks. Volvé a guardar en un momento.",
      409,
    );
  };
  if (hasRedis) return perform();
  const previous = locks.get(key) || Promise.resolve();
  const task = previous.catch(() => {}).then(perform);
  locks.set(key, task);
  try {
    return await task;
  } finally {
    if (locks.get(key) === task) locks.delete(key);
  }
}
export async function limitCreation(ip: string) {
  checkStorage();
  const key = `circulo:limit:${createHash("sha256").update(ip).digest("hex")}`;
  if (hasRedis) {
    const count = await redis<number>([
      "EVAL",
      "local n = redis.call('INCR', KEYS[1]); if n == 1 then redis.call('EXPIRE', KEYS[1], 3600) end; return n",
      1,
      key,
    ]);
    if (count > 15)
      throw new ApiError(
        "Ya creaste varios pods. Volvé a intentar en una hora.",
        429,
      );
  } else {
    const now = Date.now();
    for (const [k, v] of limits) if (v.expires < now) limits.delete(k);
    const entry = limits.get(key) || { count: 0, expires: now + 3600000 };
    entry.count++;
    limits.set(key, entry);
    if (entry.count > 50)
      throw new ApiError("Demasiados pods nuevos. Probá más tarde.", 429);
  }
}

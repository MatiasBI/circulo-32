import { IDENTITIES } from "./identities.ts";
export type Deck = {
  id: string;
  identity: string;
  name: string;
  commander: string;
  player: string;
  moxfieldUrl: string;
  status: "built" | "planned";
  notes: string;
  artUrl: string;
  artist: string;
  createdAt: string;
  updatedAt: string;
};
export type Pod = {
  name: string;
  members: string[];
  mode: "collective" | "individual";
  createdAt: string;
  decks: Deck[];
  version: number;
};
export function progress(decks: Deck[], player = "all") {
  const filtered = decks.filter((d) => player === "all" || d.player === player);
  const built = new Set(
    filtered.filter((d) => d.status === "built").map((d) => d.identity),
  ).size;
  const planned = new Set(
    filtered
      .filter(
        (d) =>
          d.status === "planned" &&
          !filtered.some(
            (b) => b.identity === d.identity && b.status === "built",
          ),
      )
      .map((d) => d.identity),
  ).size;
  return {
    built,
    planned,
    remaining: 32 - built,
    percent: (built / 32) * 100,
    decks: filtered,
  };
}
export function text(value: unknown, max: number, required = false): string {
  if (typeof value !== "string") {
    if (required) throw new Error("Falta completar un campo obligatorio.");
    return "";
  }
  const result = value.trim();
  if (result.length > max || (required && !result))
    throw new Error(`Revisá los campos: el máximo es ${max} caracteres.`);
  return result;
}
export function validatePod(
  input: Record<string, unknown>,
): Pick<Pod, "name" | "members" | "mode"> {
  const name = text(input.name, 50, true);
  if (
    !Array.isArray(input.members) ||
    input.members.length < 1 ||
    input.members.length > 16
  )
    throw new Error("Agregá entre 1 y 16 integrantes.");
  const members = input.members.map((m) => text(m, 24, true));
  if (
    new Set(members.map((m) => m.toLocaleLowerCase())).size !== members.length
  )
    throw new Error("Los nombres de los integrantes deben ser distintos.");
  if (input.mode !== "collective" && input.mode !== "individual")
    throw new Error("Elegí el tipo de desafío.");
  return { name, members, mode: input.mode };
}
export function validateDeck(
  input: Record<string, unknown>,
  members: string[],
): Omit<Deck, "id" | "createdAt" | "updatedAt"> {
  const identity = text(input.identity, 5, true);
  if (!IDENTITIES.some((i) => i.id === identity))
    throw new Error("Identidad de color inválida.");
  const player = text(input.player, 24, true);
  if (!members.includes(player))
    throw new Error("Elegí un integrante del pod.");
  const moxfieldUrl = text(input.moxfieldUrl, 300);
  if (moxfieldUrl) {
    let url: URL;
    try {
      url = new URL(moxfieldUrl);
    } catch {
      throw new Error("Usá un link válido de Moxfield.");
    }
    if (
      url.protocol !== "https:" ||
      !["moxfield.com", "www.moxfield.com"].includes(url.hostname) ||
      !/^\/decks\/[\w-]+\/?$/.test(url.pathname) ||
      url.username ||
      url.password
    )
      throw new Error("El link debe ser https://moxfield.com/decks/…");
  }
  const artUrl = text(input.artUrl, 600);
  if (
    artUrl &&
    !/^https:\/\/cards\.scryfall\.io\/art_crop\//.test(artUrl) &&
    !/^\/art\/[\w-]+\.jpg$/.test(artUrl)
  )
    throw new Error("La ilustración debe venir de Scryfall.");
  if (input.status !== "built" && input.status !== "planned")
    throw new Error("Estado inválido.");
  return {
    identity,
    player,
    name: text(input.name, 70, true),
    commander: text(input.commander, 120, true),
    moxfieldUrl,
    status: input.status,
    notes: text(input.notes, 500),
    artUrl,
    artist: text(input.artist, 100),
  };
}
export function upsertDeck(pod: Pod, deck: Deck) {
  if (
    pod.decks.some(
      (d) =>
        d.id !== deck.id &&
        d.identity === deck.identity &&
        d.player === deck.player,
    )
  )
    throw new Error(
      "Ese jugador ya tiene un deck en esta identidad. Podés editarlo desde su ficha.",
    );
  return {
    ...pod,
    decks: [...pod.decks.filter((d) => d.id !== deck.id), deck],
  };
}
export function updatePod(
  pod: Pod,
  settings: Pick<Pod, "name" | "members" | "mode">,
  input: unknown = {},
) {
  if (!input || typeof input !== "object" || Array.isArray(input))
    throw new Error("Los cambios de nombres no son válidos.");
  const renames = new Map<string, string>();
  for (const [before, after] of Object.entries(input)) {
    const name = text(after, 24, true);
    if (!pod.members.includes(before) || !settings.members.includes(name))
      throw new Error("Revisá los nombres de los integrantes.");
    renames.set(before, name);
  }
  const retained = pod.members
    .map((m) => renames.get(m) || m)
    .filter((m) => settings.members.includes(m));
  if (new Set(retained).size !== retained.length)
    throw new Error("Cada integrante necesita un nombre distinto.");
  const decks = pod.decks.map((d) => ({
    ...d,
    player: renames.get(d.player) || d.player,
  }));
  if (decks.some((d) => !settings.members.includes(d.player)))
    throw new Error(
      "No se puede quitar a un integrante que tiene decks cargados.",
    );
  return { ...pod, ...settings, decks };
}

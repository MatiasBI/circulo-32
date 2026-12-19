"use client";
import {
  forwardRef,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
} from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronDown,
  CircleHelp,
  Copy,
  Download,
  Flag,
  Images,
  Layers3,
  Link2,
  Loader2,
  Plus,
  Search,
  Settings2,
  ShieldCheck,
  Shuffle,
  Trash2,
  Trophy,
  Users,
  X,
} from "lucide-react";
import {
  IDENTITIES,
  GROUPS,
  COLOR_META,
  type Color,
  type Identity,
} from "@/lib/identities";
import { DEMO } from "@/lib/demo";
import {
  progress,
  updatePod,
  upsertDeck,
  validateDeck,
  validatePod,
  type Deck,
  type Pod,
} from "@/lib/model";
import { Mana, ManaRow } from "./mana";
import { ChallengeMark } from "./challenge-mark";
import { Dialog } from "./dialog";
import { ArtGallery } from "./art-gallery";

const AVATARS = [
  "#44515c",
  "#4b554a",
  "#52505d",
  "#5b5146",
  "#40545d",
  "#5a4643",
];
const initials = (name: string) =>
  name
    .split(/\s+/)
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
function Avatar({
  name,
  index = 0,
  size = 30,
}: {
  name: string;
  index?: number;
  size?: number;
}) {
  return (
    <span
      className="avatar"
      style={{
        backgroundColor: AVATARS[index % AVATARS.length],
        width: size,
        height: size,
        fontSize: size * 0.33,
      }}
      aria-hidden="true"
    >
      {initials(name)}
    </span>
  );
}
async function request<T>(
  url: string,
  token: string | undefined,
  method = "GET",
  data?: unknown,
  signal?: AbortSignal,
): Promise<T> {
  const response = await fetch(url, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { "x-pod-token": token } : {}),
    },
    ...(data ? { body: JSON.stringify(data) } : {}),
    cache: "no-store",
    signal,
  });
  const value = await response.json();
  if (!response.ok)
    throw new Error(
      value.error || "No pudimos completar la acción. Probá de nuevo.",
    );
  return value as T;
}

export function Tracker({ token }: { token?: string }) {
  const [pod, setPod] = useState<Pod | null>(token ? null : DEMO);
  const [player, setPlayer] = useState("Nico");
  const [group, setGroup] = useState<number | "all">("all");
  const [status, setStatus] = useState("all");
  const [query, setQuery] = useState("");
  const [modal, setModal] = useState<
    "create" | "settings" | "rules" | "share" | null
  >(null);
  const [editor, setEditor] = useState<{
    identity?: string;
    deck?: Deck;
  } | null>(null);
  const [toast, setToast] = useState<{ text: string; good?: boolean } | null>(
    null,
  );
  const [celebration, setCelebration] = useState<string | null>(null);
  const [loadError, setLoadError] = useState("");
  const [syncError, setSyncError] = useState(false);
  const [loading, setLoading] = useState(Boolean(token));
  const [lastPod, setLastPod] = useState("");
  const [showPlayerMenu, setShowPlayerMenu] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const latestVersion = useRef(0);
  const isDemo = !token;
  const notify = useCallback(
    (text: string, good = false) => setToast({ text, good }),
    [],
  );
  const acceptPod = useCallback((next: Pod) => {
    if (next.version >= latestVersion.current) {
      latestVersion.current = next.version;
      setPod(next);
    }
  }, []);

  useEffect(() => {
    if (!token) {
      try {
        const saved = localStorage.getItem("circulo-demo-v1");
        if (saved) {
          const parsed = JSON.parse(saved) as Pod;
          if (Array.isArray(parsed.decks) && parsed.members?.length)
            setPod(parsed);
        }
        setLastPod(localStorage.getItem("circulo-last-pod") || "");
      } catch {
        /* Storage can be disabled; the demo still works. */
      }
      return;
    }
    let active = true;
    const controller = new AbortController();
    request<Pod>("/api/pod", token, "GET", undefined, controller.signal)
      .then((next) => {
        if (!active) return;
        acceptPod(next);
        setLoading(false);
        try {
          const selected = localStorage.getItem(`circulo-player-${token}`);
          setPlayer(
            selected && next.members.includes(selected)
              ? selected
              : next.members[0],
          );
          localStorage.setItem("circulo-last-pod", token);
        } catch {
          setPlayer(next.members[0]);
        }
      })
      .catch((error) => {
        if (active) {
          setLoadError(error.message);
          setLoading(false);
        }
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, [token, acceptPod]);

  useEffect(() => {
    if (!token || !pod) return;
    let active = true;
    let pending = false;
    const controller = new AbortController();
    const refresh = async () => {
      if (document.visibilityState !== "visible" || pending) return;
      pending = true;
      try {
        const next = await request<Pod>(
          "/api/pod",
          token,
          "GET",
          undefined,
          controller.signal,
        );
        if (active) {
          acceptPod(next);
          setSyncError(false);
        }
      } catch {
        if (active) setSyncError(true);
      } finally {
        pending = false;
      }
    };
    const timer = setInterval(refresh, 15000);
    window.addEventListener("focus", refresh);
    return () => {
      active = false;
      clearInterval(timer);
      window.removeEventListener("focus", refresh);
      controller.abort();
    };
  }, [token, Boolean(pod), acceptPod]);
  useEffect(() => {
    if (!pod) return;
    if (!pod.members.includes(player)) setPlayer(pod.members[0]);
    try {
      if (!token) localStorage.setItem("circulo-demo-v1", JSON.stringify(pod));
      else localStorage.setItem(`circulo-player-${token}`, player);
    } catch {
      /* Optional local preference. */
    }
  }, [pod, player, token]);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4400);
    return () => clearTimeout(timer);
  }, [toast]);
  useEffect(() => {
    if (!celebration) return;
    const timer = setTimeout(() => setCelebration(null), 2600);
    return () => clearTimeout(timer);
  }, [celebration]);
  useEffect(() => {
    if (!showPlayerMenu) return;
    const dismiss = (e: MouseEvent) => {
      if (!menuRef.current?.contains(e.target as Node))
        setShowPlayerMenu(false);
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") setShowPlayerMenu(false);
    };
    document.addEventListener("click", dismiss);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("click", dismiss);
      document.removeEventListener("keydown", escape);
    };
  }, [showPlayerMenu]);

  const stats = useMemo(
    () => progress(pod?.decks || [], player),
    [pod, player],
  );
  const visible = useMemo(
    () =>
      IDENTITIES.filter((identity) => {
        if (group !== "all" && identity.group !== group) return false;
        const deck = stats.decks.find((d) => d.identity === identity.id);
        if (status === "built" && deck?.status !== "built") return false;
        if (status === "pending" && deck?.status === "built") return false;
        if (status === "planned" && deck?.status !== "planned") return false;
        if (
          query &&
          !`${identity.name} ${identity.subtitle} ${identity.id} ${deck?.name || ""} ${deck?.commander || ""}`
            .toLocaleLowerCase()
            .includes(query.toLocaleLowerCase())
        )
          return false;
        return true;
      }),
    [stats, group, status, query],
  );

  const saveDeck = async (data: Record<string, unknown>) => {
    if (!pod) return;
    let next: Pod;
    if (isDemo) {
      const valid = validateDeck(data, pod.members);
      const now = new Date().toISOString();
      const original = pod.decks.find((d) => d.id === data.id);
      next = {
        ...upsertDeck(pod, {
          ...valid,
          id: original?.id || crypto.randomUUID(),
          createdAt: original?.createdAt || now,
          updatedAt: now,
        }),
        version: pod.version + 1,
      };
    } else next = await request<Pod>("/api/decks", token, "PUT", data);
    const newlyCompleted =
      data.status === "built" &&
      !pod.decks.some(
        (d) =>
          d.player === data.player &&
          d.identity === data.identity &&
          d.status === "built",
      );
    acceptPod(next);
    setEditor(null);
    const identity = IDENTITIES.find((i) => i.id === data.identity)!;
    if (newlyCompleted) {
      setCelebration(identity.name);
      const count = progress(next.decks, data.player as string).built;
      notify(
        count === 32
          ? `¡${data.player} completó las 32 identidades!`
          : `${identity.name} completado. ${count} de 32, ${data.player}.`,
        true,
      );
    } else
      notify(
        data.status === "planned" ? "Proyecto guardado." : "Deck actualizado.",
        true,
      );
  };
  const deleteDeck = async (deck: Deck) => {
    if (!pod) return;
    if (isDemo)
      acceptPod({
        ...pod,
        decks: pod.decks.filter((d) => d.id !== deck.id),
        version: pod.version + 1,
      });
    else
      acceptPod(
        await request<Pod>("/api/decks", token, "DELETE", { id: deck.id }),
      );
    setEditor(null);
    notify("Deck eliminado. La identidad vuelve a estar disponible.");
  };
  const randomIdentity = () => {
    const pending = IDENTITIES.filter(
      (i) =>
        !stats.decks.some((d) => d.identity === i.id && d.status === "built"),
    );
    if (!pending.length) {
      notify("Ya completaste las 32 identidades.", true);
      return;
    }
    const pick = pending[Math.floor(Math.random() * pending.length)];
    setEditor({
      identity: pick.id,
      deck: stats.decks.find((d) => d.identity === pick.id),
    });
  };
  const exportPod = () => {
    if (!pod) return;
    const blob = new Blob(
      [
        JSON.stringify(
          {
            format: "circulo-backup-v1",
            exportedAt: new Date().toISOString(),
            ...pod,
          },
          null,
          2,
        ),
      ],
      { type: "application/json" },
    );
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `circulo-${pod.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.json`;
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    notify("Copia del pod descargada.", true);
  };
  const choosePlayer = (name: string) => {
    setPlayer(name);
    setShowPlayerMenu(false);
    setQuery("");
    setStatus("all");
    setGroup("all");
  };

  if (loading || !pod)
    return (
      <div className="loading-screen">
        <div className="brand-mark">
          <Layers3 size={22} />
        </div>
        <span className="wordmark">
          DECK<span> / 32</span>
        </span>
        {loadError ? (
          <>
            <h1>No encontramos este pod.</h1>
            <p>{loadError}</p>
            <a className="button button-dark" href="/">
              Volver al inicio <ArrowRight size={16} />
            </a>
          </>
        ) : (
          <>
            <Loader2 className="spin" size={20} />
            <p>Cargando pod…</p>
          </>
        )}
      </div>
    );

  return (
    <div className="site-shell">
      <a href="#collection" className="skip-link">
        Ir a las identidades
      </a>
      {isDemo && (
        <div className="demo-banner">
          <span>
            <span className="demo-dot" />
            Demo interactiva.{" "}
            <span className="demo-extra">Este pod es de ejemplo.</span>
          </span>
          <div>
            {lastPod && (
              <a href={`/p/${lastPod}`}>
                Volver a mi pod <ArrowUpRight size={12} />
              </a>
            )}
            <button onClick={() => setModal("create")}>
              Crear pod <ArrowRight size={13} />
            </button>
          </div>
        </div>
      )}
      <header className="site-header page-width">
        <a href="/" className="brand" aria-label="Deck 32, inicio">
          <span className="brand-mark">
            <Layers3 size={22} />
          </span>
          <span className="wordmark">
            DECK<span> / 32</span>
          </span>
        </a>
        <nav aria-label="Navegación principal">
          <a className="nav-active" href="#collection">
            Colección
          </a>
          <a href="#pod">
            Jugadores <span className="nav-count">{pod.members.length}</span>
          </a>
          <button onClick={() => setModal("rules")}>
            Reglas <ArrowUpRight size={12} />
          </button>
        </nav>
        <button
          className="button button-outline share-button"
          onClick={() => setModal(isDemo ? "create" : "share")}
        >
          <Users size={15} />
          <span>Invitar al pod</span>
          <ArrowUpRight size={14} />
        </button>
      </header>

      <main>
        <section className="hero page-width" aria-labelledby="hero-title">
          <div className="hero-copy">
            <motion.div
              initial={reduced ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="eyebrow hero-eyebrow"
            >
              <span className="tiny-diamond" /> COMMANDER / 32 DECK CHALLENGE
            </motion.div>
            <motion.h1
              id="hero-title"
              initial={reduced ? false : { opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.08 }}
            >
              32 identidades.
              <br />
              <em>32 decks.</em>
            </motion.h1>
            <motion.p
              initial={reduced ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.18 }}
            >
              Un deck por cada identidad de color.
              <br />
              El progreso de cada jugador en un solo tracker.
            </motion.p>
            <div className="hero-bottom">
              <ManaRow colors={["W", "U", "B", "R", "G"]} size={19} />
              <span>5 COLORES / 32 COMBINACIONES</span>
            </div>
          </div>
          <div className="hero-art">
            <ChallengeMark completed={stats.built} />
          </div>
        </section>

        <section
          className="progress-section page-width"
          aria-label={`Progreso de ${player}`}
        >
          <div className="player-block">
            <span className="eyebrow">JUGADOR</span>
            <div className="player-picker" ref={menuRef}>
              <button
                className="player-select"
                onClick={() => setShowPlayerMenu(!showPlayerMenu)}
                aria-expanded={showPlayerMenu}
                aria-haspopup="listbox"
              >
                <Avatar
                  name={player}
                  index={pod.members.indexOf(player)}
                  size={37}
                />
                <span>{player}</span>
                <ChevronDown
                  size={16}
                  className={showPlayerMenu ? "rotate" : ""}
                />
              </button>
              {showPlayerMenu && (
                <div
                  className="player-menu"
                  role="listbox"
                  aria-label="Ver progreso de un jugador"
                >
                  {pod.members.map((member, i) => (
                    <button
                      key={member}
                      role="option"
                      aria-selected={member === player}
                      onClick={() => choosePlayer(member)}
                    >
                      <Avatar name={member} index={i} />
                      <span>{member}</span>
                      <small>{progress(pod.decks, member).built}/32</small>
                      {member === player && <Check size={14} />}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
          <div className="main-progress">
            <div className="progress-caption">
              <span>Progreso del desafío</span>
              <strong>
                {stats.percent.toLocaleString("es-AR", {
                  maximumFractionDigits: 0,
                })}
                %
              </strong>
            </div>
            <div
              className="segment-progress"
              role="progressbar"
              aria-label="Identidades completadas"
              aria-valuenow={stats.built}
              aria-valuemin={0}
              aria-valuemax={32}
            >
              {IDENTITIES.map((i, n) => (
                <span
                  key={i.id}
                  className={n < stats.built ? "filled" : ""}
                  style={{ transitionDelay: `${n * 14}ms` }}
                />
              ))}
            </div>
            <div className="progress-foot">
              <span>
                {stats.built === 32
                  ? "Desafío completo. 32 de 32."
                  : stats.built === 0
                    ? "32 identidades pendientes."
                    : `${stats.remaining} identidades pendientes.`}
              </span>
              <span>{stats.built} / 32</span>
            </div>
          </div>
          <div className="stat-pair">
            <div>
              <motion.strong
                key={`built-${stats.built}`}
                initial={{ opacity: 0.4, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
              >
                {String(stats.built).padStart(2, "0")}
              </motion.strong>
              <span>
                <span className="status-dot" />
                COMPLETADOS
              </span>
            </div>
            <div>
              <strong>{String(stats.remaining).padStart(2, "0")}</strong>
              <span>
                <span className="status-dot pending-dot" />
                PENDIENTES
              </span>
            </div>
          </div>
        </section>

        <section
          id="collection"
          className="collection page-width"
          aria-labelledby="collection-title"
        >
          <div className="section-heading">
            <div>
              <div className="eyebrow section-kicker">
                <span>01</span> / DECKS
              </div>
              <h2 id="collection-title">Identidades de color</h2>
            </div>
            <div className="collection-actions">
              <button
                className="button button-quiet random-button"
                onClick={randomIdentity}
              >
                <Shuffle size={15} />
                <span>Identidad al azar</span>
              </button>
              <button
                className="button button-dark"
                onClick={() => setEditor({})}
              >
                <Plus size={16} />
                Agregar deck
              </button>
            </div>
          </div>
          <div className="collection-toolbar">
            <div
              className="group-tabs"
              role="group"
              aria-label="Filtrar por cantidad de colores"
            >
              <button
                className={group === "all" ? "active" : ""}
                onClick={() => setGroup("all")}
              >
                Todas <span>32</span>
              </button>
              {GROUPS.map((label, i) => (
                <button
                  key={i}
                  className={group === i ? "active" : ""}
                  onClick={() => setGroup(i)}
                >
                  {i === 2
                    ? "Bicolor"
                    : i === 3
                      ? "Tricolor"
                      : i === 4
                        ? "4 colores"
                        : i === 5
                          ? "5 colores"
                          : label}
                </button>
              ))}
            </div>
            <label className="search-box">
              <Search size={16} />
              <input
                aria-label="Buscar identidad, deck o comandante"
                placeholder="Buscar en tu colección"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              {query && (
                <button
                  aria-label="Limpiar búsqueda"
                  onClick={() => setQuery("")}
                >
                  <X size={13} />
                </button>
              )}
            </label>
          </div>
          <div className="collection-meta">
            <div
              className="status-filters"
              role="group"
              aria-label="Filtrar por estado"
            >
              {[
                ["all", "Todas"],
                ["built", "Completadas"],
                ["pending", "Pendientes"],
                ["planned", "En proyecto"],
              ].map(([value, label]) => (
                <button
                  key={value}
                  onClick={() => setStatus(value)}
                  className={status === value ? "selected" : ""}
                >
                  <span className={`filter-dot filter-dot-${value}`} />
                  {label}
                  {value === "planned" && stats.planned > 0 && (
                    <small>{stats.planned}</small>
                  )}
                </button>
              ))}
            </div>
            <span className="results-count">
              {visible.length} identidades <span className="meta-slash">/</span>{" "}
              {player}
            </span>
          </div>
          {syncError && (
            <div className="sync-warning" role="status">
              No pudimos sincronizar el pod. Conservamos la última vista y
              reintentaremos automáticamente.
            </div>
          )}
          <motion.div layout={!reduced} className="identity-grid">
            <AnimatePresence mode="popLayout" initial={false}>
              {visible.map((identity) => (
                <IdentityCard
                  key={identity.id}
                  identity={identity}
                  deck={stats.decks.find((d) => d.identity === identity.id)}
                  index={IDENTITIES.indexOf(identity)}
                  onClick={() =>
                    setEditor({
                      identity: identity.id,
                      deck: stats.decks.find((d) => d.identity === identity.id),
                    })
                  }
                />
              ))}
            </AnimatePresence>
          </motion.div>
          {visible.length === 0 && (
            <div className="empty-results">
              <Search size={26} />
              <h3>Sin resultados</h3>
              <p>Probá otra búsqueda o cambiá los filtros.</p>
              <button
                className="button button-outline"
                onClick={() => {
                  setGroup("all");
                  setQuery("");
                  setStatus("all");
                }}
              >
                Ver las 32 identidades <ArrowRight size={14} />
              </button>
            </div>
          )}
          <div className="collection-note">
            <p>
              {stats.built === 32
                ? "Las 32 identidades están completas."
                : "Un deck completado por identidad. Los proyectos no suman al total."}
            </p>
          </div>
        </section>

        <section
          id="pod"
          className="pod-section page-width"
          aria-labelledby="pod-title"
        >
          <div className="section-heading">
            <div>
              <div className="eyebrow section-kicker">
                <span>02</span> / JUGADORES
              </div>
              <h2 id="pod-title">Progreso del pod</h2>
            </div>
            <button
              className="button button-outline"
              onClick={() => setModal("settings")}
            >
              <Settings2 size={14} />
              Editar pod
            </button>
          </div>
          <div className="pod-summary">
            <span className="pod-name">
              <span className="status-dot" />
              {pod.name}
            </span>
            <span>
              {pod.members.length} integrantes <span>·</span>{" "}
              {pod.members.reduce(
                (n, m) => n + progress(pod.decks, m).built,
                0,
              )}{" "}
              / {pod.members.length * 32} decks completados
            </span>
          </div>
          <div className="members-grid">
            {[...pod.members]
              .sort(
                (a, b) =>
                  progress(pod.decks, b).built - progress(pod.decks, a).built,
              )
              .map((member, i) => {
                const p = progress(pod.decks, member);
                return (
                  <button
                    key={member}
                    className={`member-card ${member === player ? "member-active" : ""}`}
                    onClick={() => {
                      choosePlayer(member);
                      document.getElementById("collection")?.scrollIntoView({
                        behavior: reduced ? "instant" : "smooth",
                      });
                    }}
                  >
                    <div className="member-card-top">
                      <Avatar
                        name={member}
                        index={pod.members.indexOf(member)}
                        size={40}
                      />
                      <span className="member-rank">
                        {i === 0 && p.built > 0 ? (
                          <Trophy size={14} />
                        ) : (
                          <span>0{i + 1}</span>
                        )}
                      </span>
                    </div>
                    <div className="member-card-name">
                      <h3>{member}</h3>
                      <ArrowUpRight size={17} />
                    </div>
                    <div className="member-progress-label">
                      <strong>
                        {p.built}
                        <span> / 32</span>
                      </strong>
                      <span>{Math.round(p.percent)}%</span>
                    </div>
                    <div className="member-progress">
                      <span style={{ width: `${p.percent}%` }} />
                    </div>
                    <div className="member-card-bottom">
                      <span>{p.remaining} pendientes</span>
                      {member === player && (
                        <span className="viewing">Viendo ahora</span>
                      )}
                    </div>
                  </button>
                );
              })}
          </div>
          <div className="pod-bottom">
            <div className="pod-avatars">
              {pod.members.slice(0, 5).map((m, i) => (
                <Avatar key={m} name={m} index={i} size={25} />
              ))}
            </div>
            <p>32 decks por jugador.</p>
            <button onClick={() => setModal(isDemo ? "create" : "share")}>
              Compartir el desafío <ArrowUpRight size={14} />
            </button>
          </div>
        </section>
      </main>
      <footer className="page-width site-footer">
        <a href="/" className="brand">
          <span className="brand-mark">
            <Layers3 size={22} />
          </span>
          <span className="wordmark">
            DECK<span> / 32</span>
          </span>
        </a>
        <span>COMMANDER / 32 DECK CHALLENGE</span>
        <button onClick={() => setModal("rules")}>
          Información del proyecto <CircleHelp size={13} />
        </button>
      </footer>

      <AnimatePresence>
        {toast && (
          <motion.div
            role="status"
            className={`toast ${toast.good ? "toast-good" : ""}`}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
          >
            {toast.good ? <Check size={16} /> : <Layers3 size={16} />}
            <span>{toast.text}</span>
            <button
              onClick={() => setToast(null)}
              aria-label="Cerrar notificación"
            >
              <X size={14} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {celebration && !reduced && (
          <motion.div
            className="completion-stamp"
            role="status"
            initial={{ opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 24 }}
            transition={{ duration: 0.22 }}
          >
            <span className="completion-icon">
              <Check size={24} />
            </span>
            <div>
              <span>IDENTIDAD COMPLETADA</span>
              <strong>{celebration}</strong>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {editor && (
        <DeckEditor
          pod={pod}
          player={player}
          initial={editor}
          onSave={saveDeck}
          onDelete={deleteDeck}
          onClose={() => setEditor(null)}
        />
      )}
      {(modal === "create" || modal === "settings") && (
        <PodEditor
          existing={modal === "settings" ? pod : undefined}
          token={token}
          isDemo={isDemo}
          onClose={() => setModal(null)}
          onSaved={(next) => {
            acceptPod(next);
            setModal(null);
            notify("El pod está actualizado.", true);
          }}
          onExport={exportPod}
        />
      )}
      {modal === "share" && (
        <Dialog
          title="Compartir pod"
          subtitle="Compartí el enlace para que el grupo cargue y actualice sus decks."
          onClose={() => {
            setModal(null);
            setShareCopied(false);
          }}
        >
          <div className="share-art">
            <Users size={29} />
            <div className="share-avatar-row">
              {pod.members.map((member, i) => (
                <Avatar key={member} name={member} index={i} size={38} />
              ))}
            </div>
            <h3>{pod.name}</h3>
            <p>{pod.members.length} jugadores · 32 identidades por persona</p>
          </div>
          <label className="field-label">
            LINK DEL POD
            <div className="copy-input">
              <input
                readOnly
                value={
                  typeof window !== "undefined" ? window.location.href : ""
                }
                onFocus={(e) => e.target.select()}
                aria-label="Link para compartir el pod"
              />
              <button
                className="button button-dark"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(window.location.href);
                    setShareCopied(true);
                  } catch {
                    notify("Seleccioná y copiá el link del campo.");
                  }
                }}
              >
                {shareCopied ? <Check size={15} /> : <Copy size={15} />}{" "}
                {shareCopied ? "Copiado" : "Copiar"}
              </button>
            </div>
          </label>
          <div className="info-note">
            <ShieldCheck size={17} />
            <p>
              Quien tenga este link puede ver y editar el pod. Compartanlo entre
              ustedes y guarden una copia para volver.
            </p>
          </div>
        </Dialog>
      )}
      {modal === "rules" && (
        <Dialog
          title="Reglas del desafío"
          subtitle="32 identidades de color por jugador."
          onClose={() => setModal(null)}
        >
          <div className="rules-list">
            {[
              [
                "01",
                "Un deck por identidad",
                "Cada integrante completa sus propias 32 combinaciones: 1 incolora, 5 monocolor, 10 bicolor, 10 tricolor, 5 de cuatro colores y 1 de cinco.",
              ],
              [
                "02",
                "La identidad la pone el comandante",
                "Contá los colores de la identidad completa, incluidos símbolos en el texto de reglas. Si usás partners, cuenta su identidad combinada.",
              ],
              [
                "03",
                "Armado significa completado",
                "Un deck terminado suma al progreso. Las ideas y listas que todavía estás armando pueden guardarse como “En proyecto”.",
              ],
              [
                "04",
                "Las reglas de la casa son del pod",
                "Ustedes deciden si valen proxies, precons o decks desarmados. Definan esas condiciones antes de empezar.",
              ],
            ].map(([n, title, copy]) => (
              <div key={n}>
                <span>{n}</span>
                <div>
                  <h3>{title}</h3>
                  <p>{copy}</p>
                </div>
              </div>
            ))}
          </div>
          <div className="legal-note">
            Deck / 32 es un proyecto independiente y no está afiliado a Wizards
            of the Coast, Moxfield ni Scryfall. Magic: The Gathering y las
            ilustraciones pertenecen a sus respectivos titulares. Los créditos
            de cada ilustración aparecen en su deck.
          </div>
        </Dialog>
      )}
    </div>
  );
}

const IdentityCard = forwardRef<
  HTMLElement,
  { identity: Identity; deck?: Deck; index: number; onClick: () => void }
>(function IdentityCard({ identity, deck, index, onClick }, ref) {
  const reduced = useReducedMotion();
  const built = deck?.status === "built";
  return (
    <motion.article
      ref={ref}
      layout={!reduced}
      initial={{ opacity: 0, y: reduced ? 0 : 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.97 }}
      transition={{ duration: 0.24 }}
      className={`identity-card ${deck ? "has-deck" : "empty-card"} ${built ? "built-card" : ""} ${deck?.status === "planned" ? "planned-card" : ""}`}
      style={
        {
          "--card-accent": identity.colors.length
            ? COLOR_META[identity.colors[0]].hex
            : "#aaa59c",
        } as CSSProperties
      }
    >
      <button
        className="card-main"
        onClick={onClick}
        aria-label={`${identity.name}: ${deck ? `${deck.name}, ${built ? "completado" : "en proyecto"}. Editar deck` : "Agregar deck"}`}
      >
        <div className="card-top">
          <ManaRow colors={identity.colors} size={21} />
          <span className="identity-number">
            {String(index + 1).padStart(2, "0")}
          </span>
        </div>
        <div className="identity-label">
          <h3>{identity.name}</h3>
          <span>{deck ? deck.commander : identity.subtitle}</span>
        </div>
        {deck ? (
          <div
            className="deck-art"
            style={
              deck.artUrl ? { backgroundImage: `url("${deck.artUrl}")` } : {}
            }
          >
            <span className="deck-art-shade" />
            <div className="deck-art-content">
              <span
                className={`deck-status ${built ? "status-built" : "status-planned"}`}
              >
                {built ? <Check size={10} /> : <Flag size={10} />}{" "}
                {built ? "COMPLETADO" : "EN PROYECTO"}
              </span>
              <h4>{deck.name}</h4>
              <span className="deck-commander">{deck.commander}</span>
            </div>
            <span className="deck-edit-icon">
              <ArrowUpRight size={15} />
            </span>
          </div>
        ) : (
          <div className="empty-deck">
            <span className="empty-sigil">
              <ManaRow colors={identity.colors} size={36} />
            </span>
            <span className="add-deck-label">
              <Plus size={14} />
              Sin deck
            </span>
          </div>
        )}
      </button>
      <div className="card-footer">
        <span>
          {built ? (
            <>
              <span className="status-dot" />
              Completado
            </>
          ) : deck ? (
            <>
              <span className="status-dot planned-dot" />
              En construcción
            </>
          ) : (
            <>
              <span className="empty-status-dot" />
              Pendiente
            </>
          )}
        </span>
        {deck?.moxfieldUrl ? (
          <a
            href={deck.moxfieldUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Ver ${deck.name} en Moxfield`}
          >
            Moxfield <ArrowUpRight size={12} />
          </a>
        ) : (
          <button
            onClick={onClick}
            aria-label={
              deck ? `Editar ${deck.name}` : `Agregar deck ${identity.name}`
            }
          >
            {deck ? "Editar" : "Agregar"}
            <Plus size={12} />
          </button>
        )}
      </div>
    </motion.article>
  );
});

type CardSuggestion = {
  oracleId?: string;
  name: string;
  artUrl: string;
  artist: string;
  colors: string[];
};
function DeckEditor({
  pod,
  player,
  initial,
  onSave,
  onDelete,
  onClose,
}: {
  pod: Pod;
  player: string;
  initial: { identity?: string; deck?: Deck };
  onSave: (data: Record<string, unknown>) => Promise<void>;
  onDelete: (deck: Deck) => Promise<void>;
  onClose: () => void;
}) {
  const original = initial.deck;
  const [identityId, setIdentityId] = useState(
    original?.identity || initial.identity || "",
  );
  const [name, setName] = useState(original?.name || "");
  const [commander, setCommander] = useState(original?.commander || "");
  const [owner, setOwner] = useState(original?.player || player);
  const [moxfieldUrl, setMoxfieldUrl] = useState(original?.moxfieldUrl || "");
  const [status, setStatus] = useState<Deck["status"]>(
    original?.status || "built",
  );
  const [notes, setNotes] = useState(original?.notes || "");
  const [artUrl, setArtUrl] = useState(original?.artUrl || "");
  const [artist, setArtist] = useState(original?.artist || "");
  const [oracleId, setOracleId] = useState("");
  const [artPickerOpen, setArtPickerOpen] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [suggestions, setSuggestions] = useState<CardSuggestion[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [colorWarning, setColorWarning] = useState("");
  const identity = IDENTITIES.find((i) => i.id === identityId);
  const searchController = useRef<AbortController | null>(null);
  useEffect(() => () => searchController.current?.abort(), []);
  async function findCard() {
    if (commander.trim().length < 3) {
      setSearchError("Escribí al menos 3 letras del nombre del comandante.");
      return;
    }
    searchController.current?.abort();
    const controller = new AbortController();
    searchController.current = controller;
    setSearching(true);
    setSearchError("");
    setSearchOpen(true);
    try {
      const result = await request<{ cards: CardSuggestion[] }>(
        `/api/cards?q=${encodeURIComponent(commander.trim())}`,
        undefined,
        "GET",
        undefined,
        controller.signal,
      );
      setSuggestions(result.cards);
      if (!result.cards.length)
        setSearchError(
          "No encontramos esa carta. Podés escribir el nombre y guardar igual.",
        );
    } catch (e) {
      if (!controller.signal.aborted) setSearchError((e as Error).message);
    } finally {
      if (!controller.signal.aborted) setSearching(false);
    }
  }
  function selectCard(card: CardSuggestion) {
    setCommander(card.name);
    setArtUrl(card.artUrl);
    setArtist(card.artist);
    setOracleId(card.oracleId || "");
    setArtPickerOpen(true);
    setSearchOpen(false);
    if (!name) setName(card.name.split(",")[0]);
    const colors = identity?.colors || [];
    setColorWarning(
      identity &&
        (colors.length !== card.colors.length ||
          colors.some((c) => !card.colors.includes(c)))
        ? "La identidad de esta carta es diferente a la elegida. Revisala; si usás partners, cuenta la identidad combinada."
        : "",
    );
  }
  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      await onSave({
        ...(original ? { id: original.id } : {}),
        identity: identityId,
        name,
        commander,
        player: owner,
        moxfieldUrl,
        status,
        notes,
        artUrl,
        artist,
      });
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }
  return (
    <Dialog
      wide
      title={original ? "Editar deck" : "Agregar deck"}
      subtitle={
        original
          ? "Actualizá el comandante, la lista o el estado."
          : "Elegí la identidad, el jugador y el comandante."
      }
      onClose={onClose}
      busy={busy}
    >
      <form
        onSubmit={submit}
        className={`deck-form${artPickerOpen ? " art-selecting" : ""}`}
      >
        <div className="editor-columns">
          <div className="editor-fields">
            <div className="form-row">
              <label className="field-label">
                IDENTIDAD DE COLOR
                <select
                  required
                  value={identityId}
                  onChange={(e) => {
                    setIdentityId(e.target.value);
                    setColorWarning("");
                  }}
                  disabled={Boolean(original)}
                >
                  <option value="" disabled>
                    Elegí una identidad
                  </option>
                  {IDENTITIES.map((i) => (
                    <option key={i.id} value={i.id}>
                      {i.name} · {i.id}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field-label">
                JUGADOR
                <select
                  value={owner}
                  onChange={(e) => setOwner(e.target.value)}
                >
                  {pod.members.map((m) => (
                    <option key={m}>{m}</option>
                  ))}
                </select>
              </label>
            </div>
            <label className="field-label">
              NOMBRE DEL DECK
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ej. Krenko Goblins"
                required
                maxLength={70}
              />
            </label>
            <div className="commander-field">
              <label className="field-label">
                COMANDANTE
                <input
                  value={commander}
                  onChange={(e) => {
                    searchController.current?.abort();
                    setSearching(false);
                    setSuggestions([]);
                    setSearchOpen(false);
                    setCommander(e.target.value);
                    setArtUrl("");
                    setArtist("");
                    setOracleId("");
                    setArtPickerOpen(false);
                    setColorWarning("");
                  }}
                  placeholder="Ej. Atraxa, Praetors' Voice"
                  required
                  maxLength={120}
                />
              </label>
              <button
                type="button"
                className="lookup-button"
                disabled={searching}
                onClick={findCard}
              >
                {searching ? (
                  <Loader2 className="spin" size={13} />
                ) : (
                  <Search size={13} />
                )}
                Buscar comandante
              </button>
              {searchOpen && suggestions.length > 0 && (
                <div className="card-suggestions">
                  {suggestions.map((card) => (
                    <button
                      key={card.name}
                      type="button"
                      onClick={() => selectCard(card)}
                    >
                      {card.artUrl && <img src={card.artUrl} alt="" />}
                      <span>
                        {card.name}
                        <small>
                          <ManaRow colors={card.colors as Color[]} size={14} />
                        </small>
                      </span>
                      <Plus size={14} />
                    </button>
                  ))}
                  <button
                    className="suggestion-dismiss"
                    type="button"
                    onClick={() => setSearchOpen(false)}
                  >
                    Cerrar resultados <X size={12} />
                  </button>
                </div>
              )}
              {searchError && <p className="field-hint">{searchError}</p>}
              {colorWarning && (
                <p className="field-hint warning-hint">{colorWarning}</p>
              )}
            </div>
            <label className="field-label">
              LINK DE MOXFIELD <span className="optional">OPCIONAL</span>
              <div className="input-with-icon">
                <Link2 size={15} />
                <input
                  type="url"
                  placeholder="https://moxfield.com/decks/…"
                  value={moxfieldUrl}
                  onChange={(e) => setMoxfieldUrl(e.target.value)}
                  maxLength={300}
                />
              </div>
            </label>
            <label className="field-label">
              NOTAS <span className="optional">OPCIONAL</span>
              <textarea
                placeholder="Plan de juego, cartas pendientes o cambios."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={2}
                maxLength={500}
              />
            </label>
          </div>
          <div className="editor-preview">
            <span className="eyebrow">VISTA PREVIA</span>
            <div
              className="preview-card"
              style={artUrl ? { backgroundImage: `url("${artUrl}")` } : {}}
            >
              <div className="preview-overlay" />
              {identity && (
                <div className="preview-mana">
                  <ManaRow colors={identity.colors} size={25} />
                </div>
              )}
              {!artUrl && (
                <div className="preview-empty">
                  <Layers3 size={44} />
                </div>
              )}
              <div className="preview-copy">
                <span>{identity?.name || "Identidad de color"}</span>
                <h3>{name || "Nombre del deck"}</h3>
                <p>{commander || "Comandante"}</p>
              </div>
            </div>
            {artist && (
              <p className="art-credit">
                Ilustración: {artist} · © Wizards of the Coast
              </p>
            )}
            <button
              type="button"
              className="button button-outline art-picker-trigger"
              disabled={busy || commander.trim().length < 3}
              aria-expanded={artPickerOpen}
              aria-controls="commander-art-panel"
              onClick={() => setArtPickerOpen((open) => !open)}
            >
              <Images size={15} />
              {artPickerOpen
                ? "Ocultar artes"
                : artUrl
                  ? "Cambiar arte"
                  : "Elegir arte"}
            </button>
            <div className="deck-state-picker">
              <span className="field-label">ESTADO DEL DECK</span>
              <button
                type="button"
                className={status === "built" ? "state-selected" : ""}
                onClick={() => setStatus("built")}
              >
                <span className="state-icon">
                  <Check size={16} />
                </span>
                <span>
                  <strong>Completado</strong>
                  <small>Listo para jugar</small>
                </span>
                <span className="radio-dot" />
              </button>
              <button
                type="button"
                className={status === "planned" ? "state-selected" : ""}
                onClick={() => setStatus("planned")}
              >
                <span className="state-icon">
                  <Flag size={15} />
                </span>
                <span>
                  <strong>En proyecto</strong>
                  <small>En construcción</small>
                </span>
                <span className="radio-dot" />
              </button>
            </div>
          </div>
        </div>
        {artPickerOpen && (
          <div id="commander-art-panel">
            <ArtGallery
              key={oracleId || commander}
              commander={commander}
              oracleId={oracleId}
              artUrl={artUrl}
              artist={artist}
              disabled={busy}
              onChoose={(art) => {
                setArtUrl(art.artUrl);
                setArtist(art.artist);
              }}
              onClose={() => setArtPickerOpen(false)}
            />
            <div className="art-gallery-footer">
              <button
                type="button"
                className="button button-dark"
                disabled={busy}
                onClick={() => setArtPickerOpen(false)}
              >
                <Check size={15} />
                {artUrl ? "Usar este arte" : "Volver al deck"}
              </button>
            </div>
          </div>
        )}
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        {confirmDelete && (
          <div className="delete-confirm">
            <p>
              ¿Eliminar este deck? Se libera la identidad para{" "}
              {original?.player}.
            </p>
            <button
              type="button"
              className="danger-button"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                try {
                  await onDelete(original!);
                } catch (e) {
                  setError((e as Error).message);
                  setBusy(false);
                }
              }}
            >
              Sí, eliminar
            </button>
            <button
              type="button"
              className="text-button"
              onClick={() => setConfirmDelete(false)}
            >
              Conservar deck
            </button>
          </div>
        )}
        <div className="form-footer">
          {original ? (
            <button
              type="button"
              className="delete-deck"
              onClick={() => setConfirmDelete(!confirmDelete)}
              disabled={busy}
            >
              <Trash2 size={14} />
              Eliminar deck
            </button>
          ) : (
            <span className="form-footer-note">
              <Layers3 size={14} />
              Guardado compartido.
            </span>
          )}
          <div>
            <button
              className="button button-quiet"
              type="button"
              disabled={busy}
              onClick={onClose}
            >
              Cancelar
            </button>
            <button
              className="button button-dark"
              disabled={busy}
              type="submit"
            >
              {busy ? (
                <Loader2 className="spin" size={15} />
              ) : (
                <Plus size={15} />
              )}{" "}
              {original
                ? "Guardar cambios"
                : status === "built"
                  ? "Guardar deck"
                  : "Guardar proyecto"}
            </button>
          </div>
        </div>
      </form>
    </Dialog>
  );
}

function PodEditor({
  existing,
  token,
  isDemo,
  onClose,
  onSaved,
  onExport,
}: {
  existing?: Pod;
  token?: string;
  isDemo: boolean;
  onClose: () => void;
  onSaved: (pod: Pod) => void;
  onExport: () => void;
}) {
  const [name, setName] = useState(existing?.name || "");
  const [members, setMembers] = useState(
    existing?.members || ["Mati", "Manu", "Tito", "Mecha", "Juan"],
  );
  const [origins, setOrigins] = useState(
    existing?.members || ["", "", "", "", ""],
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const input = validatePod({
        name,
        members: members.filter((m) => m.trim()),
        mode: "individual",
      });
      const renames = Object.fromEntries(
        origins
          .map((before, i) => [before, members[i]?.trim()])
          .filter(([before, after]) => before && after && before !== after),
      );
      if (existing) {
        if (isDemo) {
          onSaved({
            ...updatePod(existing, input, renames),
            version: existing.version + 1,
          });
        } else
          onSaved(
            await request<Pod>("/api/pod", token, "PATCH", {
              ...input,
              renames,
            }),
          );
      } else {
        const result = await request<{ token: string; pod: Pod }>(
          "/api/pods",
          undefined,
          "POST",
          input,
        );
        try {
          localStorage.setItem("circulo-last-pod", result.token);
        } catch {
          /* The URL is sufficient. */
        }
        window.location.assign(`/p/${result.token}`);
      }
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }
  return (
    <Dialog
      title={existing ? "Editar pod" : "Crear pod"}
      subtitle={
        existing
          ? "Configurá el nombre y los integrantes."
          : "Cada jugador tiene su propio tracker de 32 decks."
      }
      onClose={onClose}
      busy={busy}
    >
      <form onSubmit={submit} className="pod-form">
        <label className="field-label">
          NOMBRE DEL POD
          <input
            placeholder="Ej. Nuestro pod"
            required
            maxLength={50}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        <div className="field-label">
          INTEGRANTES <span className="optional">HASTA 16</span>
        </div>
        <div className="member-inputs">
          {members.map((member, i) => (
            <div key={i}>
              <Avatar name={member || String(i + 1)} index={i} size={32} />
              <input
                aria-label={`Nombre del jugador ${i + 1}`}
                placeholder={`Jugador ${i + 1}`}
                maxLength={24}
                value={member}
                onChange={(e) =>
                  setMembers((values) =>
                    values.map((v, j) => (j === i ? e.target.value : v)),
                  )
                }
              />
              <button
                type="button"
                aria-label={`Quitar jugador ${i + 1}`}
                onClick={() => {
                  setMembers((values) => values.filter((_, j) => j !== i));
                  setOrigins((values) => values.filter((_, j) => j !== i));
                }}
                disabled={
                  members.length === 1 ||
                  Boolean(existing?.decks.some((d) => d.player === origins[i]))
                }
              >
                <X size={15} />
              </button>
            </div>
          ))}
        </div>
        {members.length < 16 && (
          <button
            type="button"
            className="lookup-button add-member"
            onClick={() => {
              setMembers([...members, ""]);
              setOrigins([...origins, ""]);
            }}
          >
            <Plus size={14} />
            Sumar integrante
          </button>
        )}
        <div className="info-note">
          <ShieldCheck size={17} />
          <p>
            Sin cuentas ni contraseñas. El link del pod permite que todos vean y
            editen los decks. Guardenlo y compartanlo entre ustedes.
          </p>
        </div>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <div className="form-footer">
          {existing ? (
            <button
              type="button"
              className="text-button export-button"
              onClick={onExport}
            >
              <Download size={14} />
              Exportar datos
            </button>
          ) : (
            <span />
          )}
          <button className="button button-dark" disabled={busy}>
            {busy ? (
              <Loader2 className="spin" size={15} />
            ) : (
              <ArrowRight size={15} />
            )}{" "}
            {existing ? "Guardar pod" : "Crear pod"}
          </button>
        </div>
      </form>
    </Dialog>
  );
}

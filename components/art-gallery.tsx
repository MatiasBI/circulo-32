"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { Check, Loader2, RefreshCw, X } from "lucide-react";
import { artImageKey, type CardArt, type CardArtPage } from "@/lib/card-art";

export function ArtGallery({
  commander,
  oracleId,
  artUrl,
  artist,
  disabled,
  onChoose,
  onClose,
}: {
  commander: string;
  oracleId?: string;
  artUrl: string;
  artist: string;
  disabled: boolean;
  onChoose: (art: Pick<CardArt, "artUrl" | "artist">) => void;
  onClose: () => void;
}) {
  const [arts, setArts] = useState<CardArt[]>([]);
  const resolvedId = useRef(oracleId || "");
  const [nextPage, setNextPage] = useState<number | null>(null);
  const [page, setPage] = useState(1);
  const [attempt, setAttempt] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    setLoading(true);
    setError("");
    const params = new URLSearchParams({ page: String(page) });
    if (resolvedId.current) params.set("oracleId", resolvedId.current);
    else params.set("name", commander.trim());
    fetch(`/api/cards/arts?${params}`, { signal: controller.signal })
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok)
          throw new Error(
            result.error || "No pudimos cargar las ilustraciones.",
          );
        return result as CardArtPage;
      })
      .then((result) => {
        if (!active) return;
        resolvedId.current = result.oracleId;
        setNextPage(result.nextPage);
        setArts((previous) => {
          const all = page === 1 ? result.arts : [...previous, ...result.arts];
          const seen = new Set<string>();
          return all.filter((art) => {
            const key = art.illustrationId || artImageKey(art.artUrl);
            if (seen.has(key)) return false;
            seen.add(key);
            return true;
          });
        });
      })
      .catch((reason) => {
        if (active) setError(reason.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, [commander, page, attempt]);

  const options = useMemo(() => {
    if (
      !artUrl ||
      arts.some((art) => artImageKey(art.artUrl) === artImageKey(artUrl))
    )
      return arts;
    return [
      {
        id: "current",
        illustrationId: "",
        artUrl,
        artist,
        setName: "Arte actual",
        setCode: "",
        collectorNumber: "",
        releasedAt: "",
        faceName: commander,
        faceIndex: 0,
      },
      ...arts,
    ];
  }, [arts, artUrl, artist, commander]);

  return (
    <section
      className="art-gallery"
      aria-labelledby="art-gallery-heading"
      aria-busy={loading}
    >
      <div className="art-gallery-header">
        <div>
          <span className="eyebrow">ILUSTRACIÓN DEL COMANDANTE</span>
          <h3 id="art-gallery-heading">Elegí el arte</h3>
          <p>{commander}</p>
        </div>
        <button
          type="button"
          className="icon-button"
          aria-label="Volver al deck"
          onClick={onClose}
          disabled={disabled}
        >
          <X size={17} />
        </button>
      </div>
      <p className="art-gallery-hint">
        Seleccioná una ilustración para verla en tu deck. Se guarda al guardar
        los cambios.
      </p>
      {loading && arts.length === 0 ? (
        <div className="art-gallery-loading" role="status">
          <Loader2 size={21} className="spin" />
          <span>Cargando ilustraciones de Scryfall…</span>
        </div>
      ) : (
        <>
          <div
            className="art-options"
            role="group"
            aria-label="Ilustraciones disponibles"
          >
            {options.map((art) => {
              const selected = artImageKey(art.artUrl) === artImageKey(artUrl);
              return (
                <button
                  key={art.id}
                  type="button"
                  className={`art-option ${selected ? "art-option-selected" : ""}`}
                  aria-pressed={selected}
                  aria-label={`Elegir arte de ${art.artist} · ${art.setName}${art.faceIndex ? ` · ${art.faceName}` : ""}`}
                  disabled={disabled}
                  onClick={() => onChoose(art)}
                >
                  <span className="art-option-image">
                    <img
                      src={art.artUrl}
                      alt={`Ilustración de ${art.faceName}, por ${art.artist}`}
                      loading="lazy"
                    />
                    {selected && (
                      <span className="art-selected-badge">
                        <Check size={11} />
                        ELEGIDO
                      </span>
                    )}
                    {art.faceIndex > 0 && (
                      <span className="art-face-badge">DORSO</span>
                    )}
                  </span>
                  <span className="art-option-info">
                    <strong>{art.setName}</strong>
                    <span>{art.artist}</span>
                    {art.setCode && (
                      <small>
                        {art.setCode} · #{art.collectorNumber}
                        {art.releasedAt
                          ? ` · ${art.releasedAt.slice(0, 4)}`
                          : ""}
                      </small>
                    )}
                  </span>
                </button>
              );
            })}
          </div>
          {!options.length && !error && (
            <p className="art-gallery-empty">
              Scryfall no tiene ilustraciones disponibles para este comandante.
            </p>
          )}
          {nextPage && !error && (
            <button
              type="button"
              className="button button-outline art-load-more"
              disabled={loading || disabled}
              onClick={() => setPage(nextPage)}
            >
              {loading ? <Loader2 className="spin" size={14} /> : null}Ver más
              ilustraciones
            </button>
          )}
        </>
      )}
      {error && (
        <div className="art-gallery-error" role="alert">
          <p>{error}</p>
          <button
            type="button"
            className="button button-outline"
            disabled={loading || disabled}
            onClick={() => setAttempt((value) => value + 1)}
          >
            <RefreshCw size={13} />
            Reintentar
          </button>
        </div>
      )}
    </section>
  );
}

import { NextResponse } from "next/server";
import {
  cardArtVariants,
  type CardArtPage,
  type ScryfallArtCard,
} from "@/lib/card-art";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const cache = new Map<string, { expires: number; data: CardArtPage }>();
const headers = {
  "User-Agent": "Deck32/1.0 (Commander challenge tracker)",
  Accept: "application/json",
};
const fetchOptions = () => ({
  headers,
  next: { revalidate: 86400 },
  signal: AbortSignal.timeout(8000),
});
const unavailable = () =>
  NextResponse.json(
    {
      error:
        "No pudimos cargar los artes de Scryfall. Reintentá en un momento; podés conservar el arte actual y guardar el deck.",
    },
    { status: 503 },
  );

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const name = params.get("name")?.trim() || "";
  let oracleId = params.get("oracleId") || "";
  const rawPage = params.get("page") || "1";
  const page = Number(rawPage);
  if (
    (oracleId && !UUID.test(oracleId)) ||
    (!oracleId && (name.length < 3 || name.length > 120)) ||
    !/^\d+$/.test(rawPage) ||
    !Number.isSafeInteger(page) ||
    page < 1 ||
    page > 100
  ) {
    return NextResponse.json(
      { error: "Elegí un comandante válido para ver sus ilustraciones." },
      { status: 400 },
    );
  }
  const key = `${oracleId || name.toLowerCase()}:${page}`;
  const cached = cache.get(key);
  if (cached && cached.expires > Date.now())
    return NextResponse.json(cached.data, {
      headers: { "Cache-Control": "public, max-age=3600" },
    });
  try {
    let canonicalName = name;
    if (!oracleId) {
      const namedResponse = await fetch(
        `https://api.scryfall.com/cards/named?exact=${encodeURIComponent(name)}`,
        fetchOptions(),
      );
      if (namedResponse.status === 404)
        return NextResponse.json(
          {
            error:
              "No encontramos ese nombre exacto. Usá «Buscar comandante» y elegí la carta para ver sus artes.",
          },
          { status: 404 },
        );
      if (!namedResponse.ok) return unavailable();
      const card = (await namedResponse.json()) as ScryfallArtCard;
      if (!card.oracle_id || !UUID.test(card.oracle_id)) return unavailable();
      oracleId = card.oracle_id;
      canonicalName = card.name;
    }
    const query = new URLSearchParams({
      q: `oracleid:${oracleId}`,
      unique: "art",
      order: "released",
      dir: "desc",
      include_extras: "true",
      include_variations: "true",
      include_multilingual: "true",
      page: String(page),
    });
    const response = await fetch(
      `https://api.scryfall.com/cards/search?${query}`,
      fetchOptions(),
    );
    if (response.status === 404)
      return NextResponse.json({
        name: canonicalName,
        oracleId,
        arts: [],
        nextPage: null,
      });
    if (!response.ok) return unavailable();
    const result = (await response.json()) as {
      data: ScryfallArtCard[];
      has_more: boolean;
    };
    const data: CardArtPage = {
      name: result.data[0]?.name || canonicalName,
      oracleId,
      arts: cardArtVariants(result.data),
      nextPage: result.has_more ? page + 1 : null,
    };
    if (cache.size >= 200) cache.delete(cache.keys().next().value!);
    cache.set(key, { expires: Date.now() + 3600000, data });
    return NextResponse.json(data, {
      headers: { "Cache-Control": "public, max-age=3600" },
    });
  } catch {
    return unavailable();
  }
}

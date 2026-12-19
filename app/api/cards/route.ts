import { NextResponse } from "next/server";
type Card = {
  oracle_id?: string;
  name: string;
  image_uris?: { art_crop?: string };
  card_faces?: { image_uris?: { art_crop?: string }; artist?: string }[];
  artist: string;
  color_identity: string[];
};
const cache = new Map<string, { expires: number; cards: unknown[] }>();
export async function GET(request: Request) {
  const query = new URL(request.url).searchParams.get("q")?.trim();
  if (!query || query.length < 3 || query.length > 100)
    return NextResponse.json({ cards: [] });
  const key = query.toLowerCase();
  const cached = cache.get(key);
  if (cached && cached.expires > Date.now())
    return NextResponse.json({ cards: cached.cards });
  try {
    const response = await fetch(
      `https://api.scryfall.com/cards/search?q=${encodeURIComponent(`is:commander ${query}`)}&order=edhrec&unique=cards`,
      {
        headers: {
          "User-Agent": "Circulo32/1.0 (Commander challenge tracker)",
          Accept: "application/json",
        },
        next: { revalidate: 86400 },
        signal: AbortSignal.timeout(8000),
      },
    );
    if (response.status === 404) return NextResponse.json({ cards: [] });
    if (!response.ok)
      return NextResponse.json(
        {
          error:
            "Scryfall está ocupado. Podés escribir el comandante y guardar sin ilustración.",
        },
        { status: 503 },
      );
    const data = await response.json();
    const cards = (data.data as Card[]).slice(0, 6).map((card) => ({
      oracleId: card.oracle_id || "",
      name: card.name,
      artUrl:
        card.image_uris?.art_crop ||
        card.card_faces?.[0]?.image_uris?.art_crop ||
        "",
      artist: card.artist || card.card_faces?.[0]?.artist || "",
      colors: card.color_identity,
    }));
    if (cache.size > 200) cache.delete(cache.keys().next().value!);
    cache.set(key, { expires: Date.now() + 3600000, cards });
    return NextResponse.json(
      { cards },
      { headers: { "Cache-Control": "public, max-age=3600" } },
    );
  } catch {
    return NextResponse.json(
      {
        error: "No pudimos buscar la ilustración. Podés guardar el deck igual.",
      },
      { status: 503 },
    );
  }
}

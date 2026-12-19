export type CardArt = {
  id: string;
  illustrationId: string;
  artUrl: string;
  artist: string;
  setName: string;
  setCode: string;
  collectorNumber: string;
  releasedAt: string;
  faceName: string;
  faceIndex: number;
};

export type ScryfallArtCard = {
  id: string;
  name: string;
  oracle_id?: string;
  set: string;
  set_name: string;
  collector_number: string;
  released_at: string;
  illustration_id?: string;
  artist?: string;
  image_uris?: { art_crop?: string };
  card_faces?: {
    name: string;
    artist?: string;
    illustration_id?: string;
    image_uris?: { art_crop?: string };
  }[];
};

export type CardArtPage = {
  name: string;
  oracleId: string;
  arts: CardArt[];
  nextPage: number | null;
};

export function artImageKey(url: string): string {
  return url.split("?")[0];
}

// One tile per illustration, including the individual faces of double-faced cards.
export function cardArtVariants(cards: ScryfallArtCard[]): CardArt[] {
  const seen = new Set<string>();
  const arts: CardArt[] = [];
  for (const card of cards) {
    const faces = card.image_uris?.art_crop
      ? [
          {
            name: card.name,
            artist: card.artist,
            illustration_id: card.illustration_id,
            image_uris: card.image_uris,
          },
        ]
      : card.card_faces || [];
    for (const [faceIndex, face] of faces.entries()) {
      const artUrl = face.image_uris?.art_crop;
      if (!artUrl || !/^https:\/\/cards\.scryfall\.io\/art_crop\//.test(artUrl))
        continue;
      const key = face.illustration_id || artImageKey(artUrl);
      if (seen.has(key)) continue;
      seen.add(key);
      arts.push({
        id: `${card.id}-${faceIndex}`,
        illustrationId: face.illustration_id || "",
        artUrl,
        artist: face.artist || card.artist || "Artista sin acreditar",
        setName: card.set_name,
        setCode: card.set.toUpperCase(),
        collectorNumber: card.collector_number,
        releasedAt: card.released_at,
        faceName: face.name,
        faceIndex,
      });
    }
  }
  return arts;
}

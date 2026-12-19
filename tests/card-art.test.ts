import { test } from "node:test";
import assert from "node:assert/strict";
import {
  artImageKey,
  cardArtVariants,
  type ScryfallArtCard,
} from "../lib/card-art.ts";
const url = "https://cards.scryfall.io/art_crop/front/a/a/example.jpg?1";
const base: ScryfallArtCard = {
  id: "first",
  name: "Comandante",
  set: "abc",
  set_name: "Edición A",
  collector_number: "12",
  released_at: "2026-01-01",
  illustration_id: "art-a",
  artist: "Artista A",
  image_uris: { art_crop: url },
};
test("agrupa reimpresiones del mismo arte por illustration_id", () => {
  const arts = cardArtVariants([
    base,
    {
      ...base,
      id: "second",
      set_name: "Edición B",
      image_uris: { art_crop: url.replace("example", "reprint") },
    },
    {
      ...base,
      id: "third",
      illustration_id: "art-b",
      artist: "Artista B",
      image_uris: { art_crop: url.replace("example", "alternative") },
    },
  ]);
  assert.equal(arts.length, 2);
  assert.equal(arts[0].setName, "Edición A");
  assert.equal(arts[1].artist, "Artista B");
  assert.equal(arts[1].setCode, "ABC");
});
test("incluye los artes de ambas caras con sus artistas y nombres", () => {
  const arts = cardArtVariants([
    {
      ...base,
      image_uris: undefined,
      card_faces: [
        {
          name: "Frente",
          illustration_id: "front",
          artist: "A",
          image_uris: { art_crop: url },
        },
        {
          name: "Dorso",
          illustration_id: "back",
          artist: "B",
          image_uris: { art_crop: url.replace("/front/", "/back/") },
        },
      ],
    },
  ]);
  assert.equal(arts.length, 2);
  assert.equal(arts[1].faceName, "Dorso");
  assert.equal(arts[1].faceIndex, 1);
  assert.equal(arts[1].artist, "B");
});
test("descarta imágenes faltantes y fuentes externas", () => {
  assert.deepEqual(
    cardArtVariants([
      { ...base, image_uris: undefined },
      { ...base, image_uris: { art_crop: "https://evil.example/picture.jpg" } },
    ]),
    [],
  );
});
test("la selección ignora cambios del parámetro de caché de la imagen", () => {
  assert.equal(artImageKey(url), artImageKey(url.replace("?1", "?234")));
  const arts = cardArtVariants([
    { ...base, illustration_id: undefined },
    {
      ...base,
      id: "other",
      illustration_id: undefined,
      image_uris: { art_crop: url.replace("?1", "?2") },
    },
  ]);
  assert.equal(arts.length, 1);
});
test("permite elegir distintas ilustraciones del mismo artista", () => {
  const arts = cardArtVariants([
    base,
    {
      ...base,
      id: "other",
      illustration_id: "another",
      image_uris: { art_crop: url.replace("example", "other") },
    },
  ]);
  assert.equal(arts.length, 2);
  assert.equal(arts[0].artist, arts[1].artist);
  assert.notEqual(arts[0].artUrl, arts[1].artUrl);
});

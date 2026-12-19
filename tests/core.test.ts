import { test } from "node:test";
import assert from "node:assert/strict";
import { IDENTITIES } from "../lib/identities.ts";
import {
  progress,
  validateDeck,
  validatePod,
  upsertDeck,
  updatePod,
  type Deck,
  type Pod,
} from "../lib/model.ts";
const date = "2026-10-29T16:00:00Z";
const pod: Pod = {
  name: "La mesa",
  members: ["Ana", "Luis"],
  mode: "individual",
  decks: [],
  version: 1,
  createdAt: date,
};
const base = {
  identity: "R",
  name: "Goblins",
  commander: "Krenko, Mob Boss",
  player: "Ana",
  moxfieldUrl: "",
  status: "built",
  notes: "",
  artUrl: "",
  artist: "",
};
const deck = (
  id: string,
  player: string,
  identity: string,
  status: Deck["status"] = "built",
): Deck => ({
  ...base,
  id,
  player,
  identity,
  status,
  createdAt: date,
  updatedAt: date,
});
test("son exactamente las 32 combinaciones posibles, incluida la incolora", () => {
  assert.equal(IDENTITIES.length, 32);
  assert.equal(new Set(IDENTITIES.map((i) => i.id)).size, 32);
  const expected = Array.from(
    { length: 32 },
    (_, bits) => [..."WUBRG"].filter((_, i) => bits & (1 << i)).join("") || "C",
  );
  assert.deepEqual(new Set(IDENTITIES.map((i) => i.id)), new Set(expected));
  assert.deepEqual(
    [0, 1, 2, 3, 4, 5].map(
      (n) => IDENTITIES.filter((i) => i.group === n).length,
    ),
    [1, 5, 10, 10, 5, 1],
  );
});
test("el progreso es individual, cuenta identidades únicas y excluye proyectos", () => {
  const decks = [
    deck("1", "Ana", "R"),
    deck("2", "Luis", "U"),
    deck("3", "Ana", "G", "planned"),
  ];
  assert.equal(progress(decks, "Ana").built, 1);
  assert.equal(progress(decks, "Ana").planned, 1);
  assert.equal(progress(decks, "Ana").remaining, 31);
  assert.equal(progress(decks, "Luis").built, 1);
  assert.equal(progress(decks, "Ana").percent, 3.125);
});
test("las 32 completadas dan 100%", () => {
  const result = progress(
    IDENTITIES.map((i) => deck(i.id, "Ana", i.id)),
    "Ana",
  );
  assert.equal(result.built, 32);
  assert.equal(result.remaining, 0);
  assert.equal(result.percent, 100);
});
test("se puede compartir identidad entre jugadores pero no duplicar un slot", () => {
  const first = upsertDeck(pod, deck("1", "Ana", "R"));
  const both = upsertDeck(first, deck("2", "Luis", "R"));
  assert.equal(both.decks.length, 2);
  assert.throws(() => upsertDeck(both, deck("3", "Ana", "R")), /ya tiene/);
  assert.equal(
    upsertDeck(both, { ...both.decks[0], name: "Otro nombre" }).decks.length,
    2,
  );
});
test("valida miembros y evita nombres vacíos o repetidos", () => {
  assert.deepEqual(
    validatePod({
      name: " Mesa ",
      members: [" Ana ", "Luis"],
      mode: "individual",
    }).members,
    ["Ana", "Luis"],
  );
  assert.throws(
    () =>
      validatePod({
        name: "Mesa",
        members: ["Ana", "ana"],
        mode: "individual",
      }),
    /distintos/,
  );
  assert.throws(() =>
    validatePod({ name: "Mesa", members: [], mode: "individual" }),
  );
});
test("los links de Moxfield deben apuntar a un deck real en el dominio correcto", () => {
  const valid = "https://www.moxfield.com/decks/abc123_X-y";
  assert.equal(
    validateDeck({ ...base, moxfieldUrl: valid }, pod.members).moxfieldUrl,
    valid,
  );
  for (const bad of [
    "javascript:alert(1)",
    "https://moxfield.com.evil.com/decks/a",
    "http://moxfield.com/decks/a",
    "https://evil.com/decks/a",
    "https://u:p@moxfield.com/decks/a",
    "https://moxfield.com/",
  ]) {
    assert.throws(
      () => validateDeck({ ...base, moxfieldUrl: bad }, pod.members),
      bad,
    );
  }
});
test("rechaza estados, identidades, jugadores y fuentes de arte inválidos", () => {
  for (const override of [
    { identity: "X" },
    { status: "fake" },
    { player: "Otro" },
    { artUrl: "https://evil.com/art.jpg" },
    { name: "" },
    { commander: "" },
  ])
    assert.throws(() => validateDeck({ ...base, ...override }, pod.members));
});
test("acepta ilustración de Scryfall y datos sin Moxfield", () => {
  assert.ok(
    validateDeck(
      {
        ...base,
        artUrl: "https://cards.scryfall.io/art_crop/front/a/a/test.jpg",
      },
      pod.members,
    ),
  );
  assert.equal(validateDeck(base, pod.members).moxfieldUrl, "");
});
test("renombrar integrantes conserva los decks y no permite fusionar jugadores", () => {
  const current = upsertDeck(pod, deck("1", "Ana", "R"));
  const next = updatePod(
    current,
    { ...pod, members: ["Anita", "Luis"] },
    { Ana: "Anita" },
  );
  assert.equal(next.decks[0].player, "Anita");
  assert.equal(progress(next.decks, "Anita").built, 1);
  assert.throws(() =>
    updatePod(current, { ...pod, members: ["Luis"] }, { Ana: "Luis" }),
  );
  assert.throws(() => updatePod(current, { ...pod, members: ["Luis"] }));
});

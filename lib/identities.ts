export type Color = "W" | "U" | "B" | "R" | "G";
export type Identity = {
  id: string;
  name: string;
  subtitle: string;
  colors: Color[];
  group: number;
};
const identity = (id: string, name: string, subtitle: string): Identity => ({
  id,
  name,
  subtitle,
  colors: id === "C" ? [] : (id.split("") as Color[]),
  group: id === "C" ? 0 : id.length,
});
export const IDENTITIES: Identity[] = [
  identity("C", "Incoloro", "Sin colores"),
  identity("W", "Blanco", "W · Monocolor"),
  identity("U", "Azul", "U · Monocolor"),
  identity("B", "Negro", "B · Monocolor"),
  identity("R", "Rojo", "R · Monocolor"),
  identity("G", "Verde", "G · Monocolor"),
  identity("WU", "Azorius", "Blanco · azul"),
  identity("UB", "Dimir", "Azul · negro"),
  identity("BR", "Rakdos", "Negro · rojo"),
  identity("RG", "Gruul", "Rojo · verde"),
  identity("WG", "Selesnya", "Blanco · verde"),
  identity("WB", "Orzhov", "Blanco · negro"),
  identity("UR", "Izzet", "Azul · rojo"),
  identity("BG", "Golgari", "Negro · verde"),
  identity("WR", "Boros", "Blanco · rojo"),
  identity("UG", "Simic", "Azul · verde"),
  identity("WUG", "Bant", "Blanco · azul · verde"),
  identity("WUB", "Esper", "Blanco · azul · negro"),
  identity("UBR", "Grixis", "Azul · negro · rojo"),
  identity("BRG", "Jund", "Negro · rojo · verde"),
  identity("WRG", "Naya", "Blanco · rojo · verde"),
  identity("WBG", "Abzan", "Blanco · negro · verde"),
  identity("WUR", "Jeskai", "Blanco · azul · rojo"),
  identity("UBG", "Sultai", "Azul · negro · verde"),
  identity("WBR", "Mardu", "Blanco · negro · rojo"),
  identity("URG", "Temur", "Azul · rojo · verde"),
  identity("UBRG", "Sin blanco", "U · B · R · G"),
  identity("WBRG", "Sin azul", "W · B · R · G"),
  identity("WURG", "Sin negro", "W · U · R · G"),
  identity("WUBG", "Sin rojo", "W · U · B · G"),
  identity("WUBR", "Sin verde", "W · U · B · R"),
  identity("WUBRG", "Cinco colores", "W · U · B · R · G"),
];
export const COLOR_META: Record<Color, { name: string; hex: string }> = {
  W: { name: "Blanco", hex: "#e6d9a9" },
  U: { name: "Azul", hex: "#779eae" },
  B: { name: "Negro", hex: "#998aa4" },
  R: { name: "Rojo", hex: "#c88068" },
  G: { name: "Verde", hex: "#819b80" },
};
export const GROUPS = [
  "Incoloro",
  "Monocolor",
  "Dos colores",
  "Tres colores",
  "Cuatro colores",
  "Cinco colores",
];

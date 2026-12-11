// Colorimetría personal estilo coreano (2026-12-10) — Asesoría de Imagen.
//
// HONESTO POR DISEÑO: no hay escaneo por IA aquí. El resultado sale de
// las 4 variables que el usuario elige y de una tabla de reglas fija que
// se muestra en la página. No hay MediaPipe, OpenCV ni GPT Vision: no
// hay backend de visión ni clave de modelo para esto, y no se finge.
//
// Los HEX son colores estándar y conocidos (paleta web clásica y colores
// de moda documentados: terracota #E2725B, camel #C19A6B, mostaza
// #FFDB58, rosa empolvado #DCAEAE, borgoña #800020…). Ningún código es
// inventado: cada color existe con ese valor.

export type Temp = "warm" | "cool";
export type Valor = "light" | "deep";
export type Croma = "bright" | "muted";
export type Contraste = "high" | "low";

export interface Variables {
  temp: Temp | null;
  valor: Valor | null;
  croma: Croma | null;
  contraste: Contraste | null;
}

export type SubtypeId =
  | "lightSpring"
  | "trueSpring"
  | "brightSpring"
  | "lightSummer"
  | "trueSummer"
  | "softSummer"
  | "softAutumn"
  | "trueAutumn"
  | "deepAutumn"
  | "deepWinter"
  | "trueWinter"
  | "brightWinter";

export type Season = "spring" | "summer" | "autumn" | "winter";

export interface PoolColor {
  hex: string;
  nameEs: string;
  nameEn: string;
}

// Paleta de colores estándar (valores canónicos).
export const POOL: Record<string, PoolColor> = {
  white: { hex: "#FFFFFF", nameEs: "Blanco puro", nameEn: "Pure white" },
  black: { hex: "#000000", nameEs: "Negro", nameEn: "Black" },
  ivory: { hex: "#FFFFF0", nameEs: "Marfil", nameEn: "Ivory" },
  cream: { hex: "#FFFDD0", nameEs: "Crema", nameEn: "Cream" },
  warmWhite: { hex: "#FFF8E7", nameEs: "Blanco cálido", nameEn: "Warm white" },
  navy: { hex: "#000080", nameEs: "Azul marino", nameEn: "Navy" },
  royal: { hex: "#4169E1", nameEs: "Azul rey", nameEn: "Royal blue" },
  cobalt: { hex: "#0047AB", nameEs: "Cobalto", nameEn: "Cobalt" },
  sapphire: { hex: "#0F52BA", nameEs: "Zafiro", nameEn: "Sapphire" },
  sky: { hex: "#87CEEB", nameEs: "Celeste", nameEn: "Sky blue" },
  powder: { hex: "#B0E0E6", nameEs: "Azul polvo", nameEn: "Powder blue" },
  ice: { hex: "#A5F2F3", nameEs: "Azul hielo", nameEn: "Ice blue" },
  steel: { hex: "#4682B4", nameEs: "Azul acero", nameEn: "Steel blue" },
  denim: { hex: "#1560BD", nameEs: "Denim", nameEn: "Denim" },
  periwinkle: { hex: "#CCCCFF", nameEs: "Bígaro", nameEn: "Periwinkle" },
  turquoise: { hex: "#40E0D0", nameEs: "Turquesa", nameEn: "Turquoise" },
  aqua: { hex: "#00FFFF", nameEs: "Aqua", nameEn: "Aqua" },
  teal: { hex: "#008080", nameEs: "Verde azulado", nameEn: "Teal" },
  emerald: { hex: "#50C878", nameEs: "Esmeralda", nameEn: "Emerald" },
  forest: { hex: "#228B22", nameEs: "Verde bosque", nameEn: "Forest green" },
  kelly: { hex: "#4CBB17", nameEs: "Verde vivo", nameEn: "Kelly green" },
  mint: { hex: "#98FF98", nameEs: "Menta", nameEn: "Mint" },
  sage: { hex: "#B2AC88", nameEs: "Salvia", nameEn: "Sage" },
  olive: { hex: "#808000", nameEs: "Oliva", nameEn: "Olive" },
  lightGreen: { hex: "#90EE90", nameEs: "Verde claro", nameEn: "Light green" },
  gold: { hex: "#FFD700", nameEs: "Dorado", nameEn: "Gold" },
  mustard: { hex: "#FFDB58", nameEs: "Mostaza", nameEn: "Mustard" },
  lemon: { hex: "#FFF44F", nameEs: "Limón", nameEn: "Lemon" },
  yellow: { hex: "#FFFF00", nameEs: "Amarillo", nameEn: "Yellow" },
  coral: { hex: "#FF7F50", nameEs: "Coral", nameEn: "Coral" },
  salmon: { hex: "#FA8072", nameEs: "Salmón", nameEn: "Salmon" },
  peach: { hex: "#FFDAB9", nameEs: "Durazno", nameEn: "Peach" },
  apricot: { hex: "#FBCEB1", nameEs: "Albaricoque", nameEn: "Apricot" },
  terracotta: { hex: "#E2725B", nameEs: "Terracota", nameEn: "Terracotta" },
  rust: { hex: "#B7410E", nameEs: "Óxido", nameEn: "Rust" },
  brick: { hex: "#CB4154", nameEs: "Ladrillo", nameEn: "Brick" },
  chocolate: { hex: "#7B3F00", nameEs: "Chocolate", nameEn: "Chocolate" },
  camel: { hex: "#C19A6B", nameEs: "Camel", nameEn: "Camel" },
  beige: { hex: "#F5F5DC", nameEs: "Beige", nameEn: "Beige" },
  taupe: { hex: "#483C32", nameEs: "Topo", nameEn: "Taupe" },
  copper: { hex: "#B87333", nameEs: "Cobre", nameEn: "Copper" },
  bronze: { hex: "#CD7F32", nameEs: "Bronce", nameEn: "Bronze" },
  red: { hex: "#FF0000", nameEs: "Rojo", nameEn: "Red" },
  ruby: { hex: "#E0115F", nameEs: "Rubí", nameEn: "Ruby" },
  garnet: { hex: "#9B111E", nameEs: "Granate", nameEn: "Garnet" },
  burgundy: { hex: "#800020", nameEs: "Borgoña", nameEn: "Burgundy" },
  wine: { hex: "#722F37", nameEs: "Vino", nameEn: "Wine" },
  cranberry: { hex: "#950714", nameEs: "Arándano", nameEn: "Cranberry" },
  rose: { hex: "#FF007F", nameEs: "Rosa intenso", nameEn: "Rose" },
  fuchsia: { hex: "#FF00FF", nameEs: "Fucsia", nameEn: "Fuchsia" },
  hotPink: { hex: "#FF69B4", nameEs: "Rosa fuerte", nameEn: "Hot pink" },
  babyPink: { hex: "#F4C2C2", nameEs: "Rosa bebé", nameEn: "Baby pink" },
  dustyRose: { hex: "#DCAEAE", nameEs: "Rosa empolvado", nameEn: "Dusty rose" },
  lavender: { hex: "#E6E6FA", nameEs: "Lavanda", nameEn: "Lavender" },
  lilac: { hex: "#C8A2C8", nameEs: "Lila", nameEn: "Lilac" },
  mauve: { hex: "#E0B0FF", nameEs: "Malva", nameEn: "Mauve" },
  plum: { hex: "#8E4585", nameEs: "Ciruela", nameEn: "Plum" },
  eggplant: { hex: "#614051", nameEs: "Berenjena", nameEn: "Eggplant" },
  grey: { hex: "#808080", nameEs: "Gris", nameEn: "Grey" },
  silver: { hex: "#C0C0C0", nameEs: "Plata", nameEn: "Silver" },
  charcoal: { hex: "#36454F", nameEs: "Carbón", nameEn: "Charcoal" },
};

export interface Subtype {
  id: SubtypeId;
  season: Season;
  temp: Temp;
  nameEs: string;
  nameEn: string;
  descEs: string;
  descEn: string;
  /** 24 colores recomendados (claves de POOL). */
  palette: string[];
  /** 6 colores a evitar cerca del rostro (claves de POOL). */
  avoid: string[];
}

export const SUBTYPES: Record<SubtypeId, Subtype> = {
  lightSpring: {
    id: "lightSpring",
    season: "spring",
    temp: "warm",
    nameEs: "Primavera Clara",
    nameEn: "Light Spring",
    descEs: "Cálida, clara y brillante: colores luminosos y frescos con base dorada.",
    descEn: "Warm, light and bright: luminous, fresh colors with a golden base.",
    palette: ["ivory", "warmWhite", "cream", "white", "peach", "apricot", "coral", "salmon", "lightGreen", "mint", "sky", "powder", "lemon", "gold", "yellow", "aqua", "turquoise", "hotPink", "babyPink", "beige", "camel", "lilac", "lavender", "kelly"],
    avoid: ["white", "black", "ice", "steel", "lavender", "grey"],
  },
  trueSpring: {
    id: "trueSpring",
    season: "spring",
    temp: "warm",
    nameEs: "Primavera Verdadera",
    nameEn: "True Spring",
    descEs: "Cálida y brillante en su punto medio: colores puros, vivos y soleados.",
    descEn: "Warm and bright at its midpoint: pure, vivid, sunny colors.",
    palette: ["coral", "peach", "apricot", "salmon", "gold", "mustard", "lemon", "yellow", "kelly", "emerald", "turquoise", "aqua", "sky", "lightGreen", "warmWhite", "ivory", "cream", "terracotta", "camel", "beige", "copper", "bronze", "hotPink", "rose"],
    avoid: ["black", "ice", "lavender", "grey", "silver", "navy"],
  },
  brightSpring: {
    id: "brightSpring",
    season: "spring",
    temp: "warm",
    nameEs: "Primavera Brillante",
    nameEn: "Bright Spring",
    descEs: "Cálida y muy brillante: colores intensos y saturados que piden presencia.",
    descEn: "Warm and very bright: intense, saturated colors that demand presence.",
    palette: ["red", "coral", "fuchsia", "hotPink", "rose", "gold", "lemon", "yellow", "kelly", "emerald", "turquoise", "royal", "cobalt", "white", "black", "ivory", "cream", "peach", "apricot", "salmon", "sky", "aqua", "navy", "teal"],
    avoid: ["grey", "silver", "lavender", "ice", "beige", "olive"],
  },
  lightSummer: {
    id: "lightSummer",
    season: "summer",
    temp: "cool",
    nameEs: "Verano Claro",
    nameEn: "Light Summer",
    descEs: "Fría, clara y suave: colores pálidos y empolvados con base azulada.",
    descEn: "Cool, light and soft: pale, dusty colors with a bluish base.",
    palette: ["lavender", "lilac", "powder", "ice", "sky", "babyPink", "dustyRose", "mauve", "grey", "silver", "white", "cream", "mint", "sage", "aqua", "steel", "periwinkle", "ivory", "beige", "lightGreen", "turquoise", "teal", "navy", "charcoal"],
    avoid: ["gold", "mustard", "coral", "terracotta", "olive", "chocolate"],
  },
  trueSummer: {
    id: "trueSummer",
    season: "summer",
    temp: "cool",
    nameEs: "Verano Verdadero",
    nameEn: "True Summer",
    descEs: "Fría y suave en su punto medio: colores apagados y elegantes.",
    descEn: "Cool and soft at its midpoint: muted, elegant colors.",
    palette: ["dustyRose", "lavender", "lilac", "mauve", "powder", "steel", "denim", "grey", "silver", "white", "navy", "teal", "sage", "mint", "aqua", "sky", "ice", "plum", "eggplant", "babyPink", "cream", "ivory", "charcoal", "periwinkle"],
    avoid: ["gold", "mustard", "terracotta", "rust", "camel", "coral"],
  },
  softSummer: {
    id: "softSummer",
    season: "summer",
    temp: "cool",
    nameEs: "Verano Suave",
    nameEn: "Soft Summer",
    descEs: "Fría y apagada: colores mezclados con gris, suaves y discretos.",
    descEn: "Cool and muted: colors blended with grey, soft and understated.",
    palette: ["dustyRose", "mauve", "sage", "grey", "taupe", "silver", "powder", "steel", "denim", "navy", "teal", "plum", "eggplant", "lavender", "lilac", "cream", "ivory", "beige", "mint", "aqua", "sky", "charcoal", "periwinkle", "ice"],
    avoid: ["gold", "mustard", "coral", "rust", "terracotta", "yellow"],
  },
  softAutumn: {
    id: "softAutumn",
    season: "autumn",
    temp: "warm",
    nameEs: "Otoño Suave",
    nameEn: "Soft Autumn",
    descEs: "Cálida y apagada: colores suaves y terrosos, mezclados con gris y beige.",
    descEn: "Warm and muted: soft, earthy colors blended with grey and beige.",
    palette: ["sage", "olive", "camel", "beige", "taupe", "terracotta", "copper", "bronze", "mustard", "gold", "cream", "ivory", "dustyRose", "mauve", "rust", "chocolate", "grey", "teal", "forest", "peach", "apricot", "salmon", "coral", "warmWhite"],
    avoid: ["white", "black", "ice", "fuchsia", "lavender", "grey"],
  },
  trueAutumn: {
    id: "trueAutumn",
    season: "autumn",
    temp: "warm",
    nameEs: "Otoño Verdadero",
    nameEn: "True Autumn",
    descEs: "Cálida y apagada en su punto medio: colores terrosos, profundos y naturales.",
    descEn: "Warm and muted at its midpoint: earthy, deep, natural colors.",
    palette: ["terracotta", "rust", "olive", "mustard", "gold", "chocolate", "camel", "bronze", "copper", "cream", "ivory", "beige", "forest", "teal", "wine", "burgundy", "garnet", "peach", "apricot", "coral", "salmon", "sage", "taupe", "grey"],
    avoid: ["black", "white", "fuchsia", "ice", "silver", "lavender"],
  },
  deepAutumn: {
    id: "deepAutumn",
    season: "autumn",
    temp: "warm",
    nameEs: "Otoño Profundo",
    nameEn: "Deep Autumn",
    descEs: "Cálida y profunda: colores intensos y oscuros con base dorada.",
    descEn: "Warm and deep: intense, dark colors with a golden base.",
    palette: ["chocolate", "burgundy", "wine", "garnet", "forest", "teal", "navy", "charcoal", "black", "rust", "terracotta", "copper", "bronze", "gold", "mustard", "olive", "camel", "taupe", "cream", "ivory", "eggplant", "plum", "cranberry", "brick"],
    avoid: ["white", "ice", "lavender", "fuchsia", "silver", "powder"],
  },
  deepWinter: {
    id: "deepWinter",
    season: "winter",
    temp: "cool",
    nameEs: "Invierno Profundo",
    nameEn: "Deep Winter",
    descEs: "Fría y profunda: colores oscuros e intensos con base azulada.",
    descEn: "Cool and deep: dark, intense colors with a bluish base.",
    palette: ["black", "charcoal", "navy", "cobalt", "royal", "sapphire", "emerald", "ruby", "garnet", "burgundy", "wine", "fuchsia", "white", "silver", "grey", "ice", "steel", "teal", "plum", "eggplant", "cranberry", "hotPink", "sky", "powder"],
    avoid: ["gold", "mustard", "coral", "terracotta", "olive", "camel"],
  },
  trueWinter: {
    id: "trueWinter",
    season: "winter",
    temp: "cool",
    nameEs: "Invierno Verdadero",
    nameEn: "True Winter",
    descEs: "Fría y brillante en su punto medio: colores puros, fríos y de alto contraste.",
    descEn: "Cool and bright at its midpoint: pure, cool, high-contrast colors.",
    palette: ["black", "white", "navy", "royal", "cobalt", "sapphire", "emerald", "ruby", "fuchsia", "ice", "silver", "grey", "charcoal", "steel", "teal", "wine", "burgundy", "plum", "eggplant", "cranberry", "hotPink", "sky", "powder", "aqua"],
    avoid: ["gold", "mustard", "coral", "terracotta", "rust", "peach"],
  },
  brightWinter: {
    id: "brightWinter",
    season: "winter",
    temp: "cool",
    nameEs: "Invierno Brillante",
    nameEn: "Bright Winter",
    descEs: "Fría y muy brillante: colores eléctricos y puros que piden contraste.",
    descEn: "Cool and very bright: electric, pure colors that ask for contrast.",
    palette: ["black", "white", "fuchsia", "hotPink", "rose", "ruby", "royal", "cobalt", "sapphire", "emerald", "turquoise", "aqua", "red", "ice", "silver", "steel", "navy", "teal", "plum", "eggplant", "grey", "charcoal", "powder", "sky"],
    avoid: ["gold", "mustard", "terracotta", "olive", "chocolate", "beige"],
  },
};

/**
 * Tabla de reglas fija (temperatura × valor × croma, contraste como
 * desempate). Cubre las 12 subestaciones; se muestra en la página para
 * que cualquiera pueda comprobar el resultado a mano.
 */
export function classify(v: Required<Variables>): SubtypeId {
  if (v.temp === "warm") {
    if (v.croma === "bright") {
      if (v.valor === "light" && v.contraste === "low") return "lightSpring";
      if (v.valor === "deep" && v.contraste === "low") return "trueSpring";
      return "brightSpring";
    }
    if (v.valor === "light") return "softAutumn";
    if (v.contraste === "high") return "deepAutumn";
    return "trueAutumn";
  }
  if (v.croma === "muted") {
    if (v.valor === "light" && v.contraste === "low") return "lightSummer";
    if (v.valor === "deep" && v.contraste === "low") return "trueSummer";
    return "softSummer";
  }
  if (v.valor === "deep" && v.contraste === "low") return "trueWinter";
  if (v.valor === "deep") return "deepWinter";
  return "brightWinter";
}

/** Pares de draping: dos muestras a comparar junto a la foto. */
export const DRAPING_PAIRS: { id: string; a: string; b: string; hintKey: string }[] = [
  { id: "pair1", a: "warmWhite", b: "white", hintKey: "pair1Hint" },
  { id: "pair2", a: "black", b: "navy", hintKey: "pair2Hint" },
  { id: "pair3", a: "beige", b: "grey", hintKey: "pair3Hint" },
  { id: "pair4", a: "coral", b: "terracotta", hintKey: "pair4Hint" },
];

export const OUTFIT_STYLES = [
  "casual",
  "business",
  "formal",
  "street",
  "deportivo",
  "minimal",
  "elegante",
] as const;
export type OutfitStyle = (typeof OUTFIT_STYLES)[number];

/**
 * Fotos generales de referencia por estilo (Unsplash, licencia libre).
 * Son fotos de stock para inspirarse: NO son el usuario ni su foto.
 * URLs directas estables de images.unsplash.com, verificadas con
 * HTTP 200 y revisadas a ojo el 2026-12-10 (cada foto muestra un
 * outfit de su estilo). Sin descargas en el repo: solo URLs remotas.
 */
export const OUTFIT_PHOTOS: Record<OutfitStyle, string> = {
  casual: "https://images.unsplash.com/photo-1488161628813-04466f872be2?auto=format&fit=crop&w=900&q=80",
  business: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=900&q=80",
  formal: "https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=900&q=80",
  street: "https://images.unsplash.com/photo-1520975954732-35dd22299614?auto=format&fit=crop&w=900&q=80",
  deportivo: "https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?auto=format&fit=crop&w=900&q=80",
  minimal: "https://images.unsplash.com/photo-1515372039744-b8f02a3ae446?auto=format&fit=crop&w=900&q=80",
  elegante: "https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&w=900&q=80",
};

/** Neutros para completar outfits: se busca el primero que exista en la paleta. */
const NEUTRALS = ["white", "ivory", "cream", "beige", "grey", "silver", "navy", "charcoal", "black", "camel", "taupe"];
const DARK_NEUTRALS = ["navy", "charcoal", "black", "taupe", "grey", "beige", "camel", "ivory", "white"];

function firstInPalette(palette: string[], keys: string[]): string {
  return keys.find((k) => palette.includes(k)) ?? palette[0];
}

export interface Outfit {
  top: string;
  bottom: string;
  shoes: string;
  accessory: string;
}

/** Outfits por reglas: ranuras fijas de la paleta + neutros de la misma. */
export function buildOutfit(subtype: Subtype, style: OutfitStyle): Outfit {
  const p = subtype.palette;
  const neutral = firstInPalette(p, NEUTRALS);
  const dark = firstInPalette(p, DARK_NEUTRALS);
  switch (style) {
    case "casual":
      return { top: p[0], bottom: neutral, shoes: p[8], accessory: p[14] };
    case "business":
      return { top: p[3], bottom: dark, shoes: p[12], accessory: p[6] };
    case "formal":
      return { top: p[20], bottom: neutral, shoes: p[21], accessory: p[4] };
    case "street":
      return { top: p[1], bottom: dark, shoes: p[2], accessory: p[16] };
    case "deportivo":
      return { top: p[5], bottom: dark, shoes: p[10], accessory: p[18] };
    case "minimal":
      return { top: p[9], bottom: p[22], shoes: p[23], accessory: p[11] };
    case "elegante":
      return { top: p[19], bottom: neutral, shoes: p[17], accessory: p[7] };
  }
}

/**
 * Query processing utilities for EcoAssist AI.
 *
 * Parses, normalizes, and extracts structured intent, category, and keyword
 * signals from incoming natural-language sustainability queries.
 *
 * @example
 * ```ts
 * // app/api/chat/route.ts
 * import { processQuery } from "@/lib/queryProcessor";
 *
 * const processed = processQuery("How can I lower my electricity bill and save energy?");
 * // processed.detectedCategories -> ["energy"]
 * // processed.detectedIntents -> ["reduce_energy", "save_money"]
 * ```
 */

/** Supported sustainability domains across the knowledge base. */
export type SustainabilityCategory =
  | "energy"
  | "waste"
  | "water"
  | "transport"
  | "food"
  | "consumption"
  | "biodiversity"
  | "community";

/** Structured representation of a cleaned and analyzed user query. */
export interface ProcessedQuery {
  /** Original unmodified user message. */
  rawQuery: string;
  /** Lowercased, punctuation-cleaned, whitespace-normalized query string. */
  normalizedQuery: string;
  /** All tokens extracted from the normalized query. */
  tokens: string[];
  /** Meaningful tokens remaining after stop-word removal. */
  filteredTokens: string[];
  /** Detected user intents (e.g. `reduce_energy`, `save_water`). */
  detectedIntents: string[];
  /** Detected sustainability categories matching the query. */
  detectedCategories: SustainabilityCategory[];
  /** Domain keywords/phrases found in the query. */
  matchedKeywords: string[];
}

const STOP_WORDS = new Set<string>([
  "a",
  "an",
  "and",
  "are",
  "as",
  "at",
  "be",
  "by",
  "can",
  "could",
  "do",
  "does",
  "for",
  "from",
  "get",
  "give",
  "good",
  "have",
  "help",
  "how",
  "i",
  "in",
  "into",
  "is",
  "it",
  "its",
  "know",
  "like",
  "make",
  "me",
  "more",
  "most",
  "my",
  "need",
  "of",
  "on",
  "or",
  "our",
  "please",
  "should",
  "some",
  "tell",
  "than",
  "that",
  "the",
  "their",
  "them",
  "there",
  "these",
  "this",
  "to",
  "tips",
  "up",
  "us",
  "use",
  "want",
  "way",
  "ways",
  "we",
  "what",
  "when",
  "where",
  "which",
  "who",
  "why",
  "will",
  "with",
  "would",
  "you",
  "your",
]);

const CATEGORY_KEYWORDS: Record<SustainabilityCategory, string[]> = {
  energy: [
    "energy",
    "electricity",
    "electric",
    "power",
    "light",
    "lighting",
    "led",
    "bulb",
    "bulbs",
    "solar",
    "panel",
    "panels",
    "renewable",
    "ac",
    "air conditioning",
    "heating",
    "heater",
    "cooling",
    "thermostat",
    "insulation",
    "watt",
    "grid",
    "bill",
    "green tech",
    "smart",
    "smart plug",
    "smart home",
    "appliance",
    "appliances",
    "standby",
    "technology",
    "tech",
    "digital",
    "cloud",
  ],
  waste: [
    "waste",
    "trash",
    "garbage",
    "litter",
    "plastic",
    "plastics",
    "bag",
    "bags",
    "bottle",
    "bottles",
    "straw",
    "disposable",
    "single-use",
    "packaging",
    "recycle",
    "recycling",
    "compost",
    "composting",
    "organic",
    "scraps",
    "landfill",
    "ewaste",
    "e-waste",
    "battery",
    "batteries",
    "cardboard",
    "paper",
    "glass",
  ],
  water: [
    "water",
    "shower",
    "faucet",
    "tap",
    "leak",
    "leaks",
    "toilet",
    "flush",
    "laundry",
    "rain",
    "rainwater",
    "barrel",
    "irrigation",
    "runoff",
    "stormwater",
    "drought",
    "drain",
    "freshwater",
  ],
  transport: [
    "transport",
    "commute",
    "bus",
    "train",
    "metro",
    "bike",
    "bicycle",
    "cycle",
    "cycling",
    "walk",
    "walking",
    "carpool",
    "car",
    "cars",
    "driving",
    "drive",
    "ev",
    "electric vehicle",
    "hybrid",
    "fuel",
    "gas",
    "petrol",
    "diesel",
    "traffic",
    "travel",
    "flight",
  ],
  food: [
    "food",
    "diet",
    "meat",
    "beef",
    "plant",
    "plant-based",
    "vegetarian",
    "vegan",
    "meal",
    "meals",
    "grocery",
    "groceries",
    "leftovers",
    "fridge",
    "spoil",
    "expiry",
    "beans",
    "lentils",
    "protein",
    "eating",
    "eat",
    "kitchen",
    "food waste",
  ],
  consumption: [
    "fashion",
    "clothes",
    "clothing",
    "shopping",
    "buy",
    "purchase",
    "secondhand",
    "thrift",
    "repair",
    "reuse",
    "fast fashion",
    "textile",
    "durable",
    "minimalism",
    "product",
    "products",
    "circular",
    "circular economy",
    "refurbish",
    "refurbished",
    "upcycle",
    "rental",
    "borrow",
  ],
  biodiversity: [
    "biodiversity",
    "nature",
    "tree",
    "trees",
    "garden",
    "gardening",
    "native",
    "pollinator",
    "pollinators",
    "bee",
    "bees",
    "bird",
    "birds",
    "wildlife",
    "pesticide",
    "pesticides",
    "soil",
    "habitat",
    "ecosystem",
    "green space",
  ],
  community: [
    "community",
    "neighborhood",
    "volunteer",
    "cleanup",
    "campus",
    "school",
    "college",
    "office",
    "workplace",
    "awareness",
    "policy",
    "advocate",
    "share",
    "library",
    "club",
    "local",
    "climate",
  ],
};

const INTENT_PATTERNS: Record<string, string[]> = {
  reduce_energy: [
    "energy",
    "electricity",
    "power",
    "led",
    "bulb",
    "solar",
    "heating",
    "cooling",
    "ac",
    "thermostat",
    "watt",
  ],
  save_water: [
    "water",
    "shower",
    "leak",
    "tap",
    "faucet",
    "rainwater",
    "irrigation",
    "drought",
    "flush",
  ],
  reduce_waste: [
    "waste",
    "plastic",
    "recycle",
    "recycling",
    "compost",
    "trash",
    "garbage",
    "disposable",
    "single-use",
    "ewaste",
    "e-waste",
    "packaging",
    "zero waste",
    "repair",
  ],
  reduce_carbon: [
    "carbon",
    "co2",
    "emission",
    "emissions",
    "footprint",
    "climate",
    "methane",
    "greenhouse",
    "net zero",
  ],
  save_money: [
    "save money",
    "cheaper",
    "cheap",
    "budget",
    "cost",
    "bill",
    "bills",
    "affordable",
    "save",
    "lower",
  ],
  home_efficiency: [
    "home",
    "house",
    "apartment",
    "room",
    "indoor",
    "insulation",
    "thermostat",
    "appliance",
    "appliances",
  ],
  sustainable_transport: [
    "commute",
    "transport",
    "bus",
    "train",
    "metro",
    "bike",
    "bicycle",
    "walk",
    "carpool",
    "ev",
    "electric vehicle",
    "fuel",
    "driving",
  ],
  sustainable_food: [
    "food",
    "diet",
    "meat",
    "plant",
    "plant-based",
    "vegetarian",
    "vegan",
    "meal",
    "grocery",
    "leftovers",
    "compost",
  ],
  sustainable_shopping: [
    "buy",
    "shop",
    "shopping",
    "fashion",
    "clothes",
    "clothing",
    "secondhand",
    "thrift",
    "packaging",
    "product",
    "durable",
  ],
  protect_nature: [
    "nature",
    "biodiversity",
    "tree",
    "trees",
    "bee",
    "bees",
    "pollinator",
    "wildlife",
    "garden",
    "pesticide",
    "ocean",
    "river",
    "plastic",
  ],
  community_action: [
    "community",
    "neighborhood",
    "volunteer",
    "cleanup",
    "campus",
    "school",
    "office",
    "workplace",
    "group",
    "club",
    "policy",
  ],
};

/**
 * Normalizes a raw user query string by lowercasing, stripping punctuation
 * (preserving hyphens inside compound words), and collapsing whitespace.
 *
 * @param input Raw query text from the user.
 * @returns Cleaned, lowercase query string.
 */
export function normalizeText(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .replace(/-+/g, "-")
    .replace(/\s-\s/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Splits normalized text into individual tokens.
 *
 * @param normalizedQuery Output of {@link normalizeText}.
 * @returns Array of non-empty tokens.
 */
export function tokenize(normalizedQuery: string): string[] {
  if (!normalizedQuery) return [];
  return normalizedQuery.split(" ").filter((token) => token.length > 0);
}

/**
 * Removes common English stop words from a token list.
 *
 * @param tokens Array of query tokens.
 * @returns Filtered tokens preserving original order.
 */
export function removeStopWords(tokens: string[]): string[] {
  return tokens.filter((token) => token.length > 1 && !STOP_WORDS.has(token));
}

function matchesTerm(normalizedQuery: string, tokenSet: Set<string>, term: string): boolean {
  if (term.includes(" ")) {
    return normalizedQuery.includes(term);
  }
  return tokenSet.has(term);
}

/**
 * Parses and analyzes an incoming user sustainability query.
 *
 * Performs normalization, tokenization, stop-word removal, domain keyword
 * matching, category classification, and intent extraction deterministically.
 *
 * @param rawQuery The raw message string submitted by the user.
 * @returns Structured {@link ProcessedQuery} ready for `retrieveKnowledge`.
 */
export function processQuery(rawQuery: string): ProcessedQuery {
  const safeRaw = typeof rawQuery === "string" ? rawQuery : "";
  const normalizedQuery = normalizeText(safeRaw);
  const tokens = tokenize(normalizedQuery);
  const filteredTokens = removeStopWords(tokens);
  const tokenSet = new Set<string>(tokens);

  const matchedKeywordSet = new Set<string>();
  const detectedCategories: SustainabilityCategory[] = [];

  for (const [category, keywords] of Object.entries(CATEGORY_KEYWORDS) as Array<
    [SustainabilityCategory, string[]]
  >) {
    let categoryHits = 0;
    for (const kw of keywords) {
      if (matchesTerm(normalizedQuery, tokenSet, kw)) {
        matchedKeywordSet.add(kw);
        categoryHits += 1;
      }
    }
    if (categoryHits > 0) {
      detectedCategories.push(category);
    }
  }

  const detectedIntents: string[] = [];
  for (const [intent, terms] of Object.entries(INTENT_PATTERNS)) {
    const hasMatch = terms.some((term) => matchesTerm(normalizedQuery, tokenSet, term));
    if (hasMatch) {
      detectedIntents.push(intent);
    }
  }

  return {
    rawQuery: safeRaw,
    normalizedQuery,
    tokens,
    filteredTokens,
    detectedIntents,
    detectedCategories,
    matchedKeywords: Array.from(matchedKeywordSet),
  };
}

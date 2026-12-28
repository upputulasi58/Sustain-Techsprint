/**
 * UN Sustainable Development Goal (SDG) mapper for EcoAssist AI.
 *
 * Maps processed user queries and ranked recommendations to official UN SDGs
 * with color, icon, title, and relevance metadata formatted for `SDGCard.tsx`.
 *
 * @example
 * ```ts
 * // app/api/chat/route.ts
 * import { processQuery } from "@/lib/queryProcessor";
 * import { retrieveKnowledge } from "@/lib/knowledgeRetriever";
 * import { generateRecommendations } from "@/lib/recommendationEngine";
 * import { mapToSDGs } from "@/lib/sdgMapper";
 *
 * const processed = processQuery("How can I reduce plastic waste?");
 * const retrieved = retrieveKnowledge(processed, { limit: 4 });
 * const result = generateRecommendations(processed, retrieved);
 * const sdgs = mapToSDGs(processed, result.recommendations);
 * ```
 */

import { getKnowledgeBase } from "./knowledgeRetriever";
import type { ProcessedQuery, SustainabilityCategory } from "./queryProcessor";
import type { Recommendation } from "./recommendationEngine";

/** Static metadata describing a UN Sustainable Development Goal. */
export interface SDGMetadata {
  /** Official UN SDG number (1–17). */
  number: number;
  /** Full official UN goal title. */
  title: string;
  /** Concise label suitable for compact badges/cards. */
  shortTitle: string;
  /** One-sentence overview of the goal. */
  description: string;
  /** Official UN SDG hex color code. */
  color: string;
  /** Visual emoji icon for lightweight rendering. */
  icon: string;
  /** Official UN reference URL. */
  url: string;
}

/** A UN SDG enriched with query-specific relevance and rationale. */
export interface MappedSDG extends SDGMetadata {
  /** Normalized relevance score between 0 and 100. */
  relevanceScore: number;
  /** Deduplicated reasons explaining why this SDG is relevant. */
  reasons: string[];
  /** Titles of recommendations that contributed to this SDG. */
  matchedTopics: string[];
}

/** Options controlling how SDGs are filtered and capped. */
export interface SDGMapOptions {
  /** Maximum number of SDGs to return. Defaults to `4`. */
  limit?: number;
}

/** Official metadata catalog for all 17 UN SDGs. */
export const UN_SDGS: Record<number, SDGMetadata> = {
  1: {
    number: 1,
    title: "No Poverty",
    shortTitle: "No Poverty",
    description: "End poverty in all its forms everywhere.",
    color: "#E5243B",
    icon: "🏠",
    url: "https://sdgs.un.org/goals/goal1",
  },
  2: {
    number: 2,
    title: "Zero Hunger",
    shortTitle: "Zero Hunger",
    description: "End hunger, achieve food security, and promote sustainable agriculture.",
    color: "#DDA63A",
    icon: "🌾",
    url: "https://sdgs.un.org/goals/goal2",
  },
  3: {
    number: 3,
    title: "Good Health and Well-Being",
    shortTitle: "Good Health",
    description: "Ensure healthy lives and promote well-being for all at all ages.",
    color: "#4C9F38",
    icon: "💚",
    url: "https://sdgs.un.org/goals/goal3",
  },
  4: {
    number: 4,
    title: "Quality Education",
    shortTitle: "Quality Education",
    description: "Ensure inclusive and equitable quality education for all.",
    color: "#C5192D",
    icon: "📚",
    url: "https://sdgs.un.org/goals/goal4",
  },
  5: {
    number: 5,
    title: "Gender Equality",
    shortTitle: "Gender Equality",
    description: "Achieve gender equality and empower all women and girls.",
    color: "#FF3A21",
    icon: "⚖️",
    url: "https://sdgs.un.org/goals/goal5",
  },
  6: {
    number: 6,
    title: "Clean Water and Sanitation",
    shortTitle: "Clean Water",
    description: "Ensure availability and sustainable management of water and sanitation.",
    color: "#26BDE2",
    icon: "💧",
    url: "https://sdgs.un.org/goals/goal6",
  },
  7: {
    number: 7,
    title: "Affordable and Clean Energy",
    shortTitle: "Clean Energy",
    description: "Ensure access to affordable, reliable, sustainable, and modern energy.",
    color: "#FCC30B",
    icon: "⚡",
    url: "https://sdgs.un.org/goals/goal7",
  },
  8: {
    number: 8,
    title: "Decent Work and Economic Growth",
    shortTitle: "Decent Work",
    description: "Promote sustained, inclusive, and sustainable economic growth.",
    color: "#A21942",
    icon: "📈",
    url: "https://sdgs.un.org/goals/goal8",
  },
  9: {
    number: 9,
    title: "Industry, Innovation and Infrastructure",
    shortTitle: "Innovation",
    description: "Build resilient infrastructure and foster sustainable innovation.",
    color: "#FD6925",
    icon: "🏗️",
    url: "https://sdgs.un.org/goals/goal9",
  },
  10: {
    number: 10,
    title: "Reduced Inequalities",
    shortTitle: "Reduced Inequalities",
    description: "Reduce inequality within and among countries.",
    color: "#DD1367",
    icon: "🤝",
    url: "https://sdgs.un.org/goals/goal10",
  },
  11: {
    number: 11,
    title: "Sustainable Cities and Communities",
    shortTitle: "Sustainable Cities",
    description: "Make cities and human settlements inclusive, safe, resilient, and sustainable.",
    color: "#FD9D24",
    icon: "🏙️",
    url: "https://sdgs.un.org/goals/goal11",
  },
  12: {
    number: 12,
    title: "Responsible Consumption and Production",
    shortTitle: "Responsible Consumption",
    description: "Ensure sustainable consumption and production patterns.",
    color: "#BF8B2E",
    icon: "♻️",
    url: "https://sdgs.un.org/goals/goal12",
  },
  13: {
    number: 13,
    title: "Climate Action",
    shortTitle: "Climate Action",
    description: "Take urgent action to combat climate change and its impacts.",
    color: "#3F7E44",
    icon: "🌍",
    url: "https://sdgs.un.org/goals/goal13",
  },
  14: {
    number: 14,
    title: "Life Below Water",
    shortTitle: "Life Below Water",
    description: "Conserve and sustainably use the oceans, seas, and marine resources.",
    color: "#0A97D9",
    icon: "🌊",
    url: "https://sdgs.un.org/goals/goal14",
  },
  15: {
    number: 15,
    title: "Life on Land",
    shortTitle: "Life on Land",
    description: "Protect, restore, and promote sustainable use of terrestrial ecosystems.",
    color: "#56C02B",
    icon: "🌿",
    url: "https://sdgs.un.org/goals/goal15",
  },
  16: {
    number: 16,
    title: "Peace, Justice and Strong Institutions",
    shortTitle: "Peace & Justice",
    description: "Promote peaceful and inclusive societies with accountable institutions.",
    color: "#00689D",
    icon: "🕊️",
    url: "https://sdgs.un.org/goals/goal16",
  },
  17: {
    number: 17,
    title: "Partnerships for the Goals",
    shortTitle: "Partnerships",
    description: "Strengthen global and local partnerships for sustainable development.",
    color: "#19486A",
    icon: "🌐",
    url: "https://sdgs.un.org/goals/goal17",
  },
};

const CATEGORY_DEFAULT_SDGS: Record<SustainabilityCategory, number[]> = {
  energy: [7, 13],
  waste: [12, 14],
  water: [6, 14],
  transport: [11, 13],
  food: [2, 12, 13],
  consumption: [12, 8],
  biodiversity: [15, 11],
  community: [11, 13, 17],
};

/**
 * Looks up static metadata for a single UN SDG by number.
 *
 * @param goalNumber Official SDG number (1–17).
 * @returns {@link SDGMetadata} if valid, otherwise `undefined`.
 */
export function getSDGByNumber(goalNumber: number): SDGMetadata | undefined {
  return UN_SDGS[goalNumber];
}

/**
 * Maps a processed query and ranked recommendations to relevant UN SDGs.
 *
 * Aggregates entry-level SDG links, weights them by recommendation relevance
 * and impact, and adds light boosts from detected query categories.
 *
 * @param processedQuery Output from `processQuery`.
 * @param recommendations Ranked recommendations from `generateRecommendations`.
 * @param options Optional cap on returned SDGs (defaults to `4`).
 * @returns Sorted array of {@link MappedSDG} items ready for `SDGCard.tsx`.
 */
export function mapToSDGs(
  processedQuery: ProcessedQuery,
  recommendations: Recommendation[],
  options: SDGMapOptions = {}
): MappedSDG[] {
  const { limit = 4 } = options;
  const kb = getKnowledgeBase();
  const entryReasonMap = new Map<string, Map<number, string>>();

  for (const entry of kb.entries) {
    const reasonsBySdg = new Map<number, string>();
    for (const sdg of entry.sdgs) {
      reasonsBySdg.set(sdg.number, sdg.reason);
    }
    entryReasonMap.set(entry.id, reasonsBySdg);
  }

  interface Accumulator {
    score: number;
    reasons: Set<string>;
    topics: Set<string>;
  }

  const accumulators = new Map<number, Accumulator>();

  const ensureAccumulator = (goalNumber: number): Accumulator => {
    let acc = accumulators.get(goalNumber);
    if (!acc) {
      acc = { score: 0, reasons: new Set<string>(), topics: new Set<string>() };
      accumulators.set(goalNumber, acc);
    }
    return acc;
  };

  // 1. Aggregate SDG signals from retrieved recommendations
  for (const rec of recommendations) {
    const weight = Math.max(10, rec.relevanceScore * 0.7 + rec.impactScore * 3);
    const entryReasons = entryReasonMap.get(rec.id);

    for (const sdgNumber of rec.sdgNumbers) {
      if (!UN_SDGS[sdgNumber]) continue;
      const acc = ensureAccumulator(sdgNumber);
      acc.score += weight;
      acc.topics.add(rec.topic);

      const specificReason = entryReasons?.get(sdgNumber);
      if (specificReason) {
        acc.reasons.add(specificReason);
      } else {
        acc.reasons.add(`Directly supported by "${rec.topic}".`);
      }
    }
  }

  // 2. Add subtle boosts from detected query categories (and handle empty results)
  for (const category of processedQuery.detectedCategories) {
    const defaultGoals = CATEGORY_DEFAULT_SDGS[category] ?? [];
    for (const sdgNumber of defaultGoals) {
      if (!UN_SDGS[sdgNumber]) continue;
      const acc = ensureAccumulator(sdgNumber);
      acc.score += recommendations.length === 0 ? 40 : 12;
      if (acc.reasons.size === 0) {
        acc.reasons.add(`Aligned with the ${category} sustainability domain.`);
      }
    }
  }

  if (accumulators.size === 0) {
    return [];
  }

  const maxRawScore = Math.max(...Array.from(accumulators.values()).map((a) => a.score));

  const mapped: MappedSDG[] = [];
  for (const [goalNumber, acc] of accumulators.entries()) {
    const meta = UN_SDGS[goalNumber];
    if (!meta) continue;

    const relevanceScore =
      maxRawScore > 0 ? Math.min(100, Math.round((acc.score / maxRawScore) * 100)) : 0;

    mapped.push({
      ...meta,
      relevanceScore,
      reasons: Array.from(acc.reasons),
      matchedTopics: Array.from(acc.topics),
    });
  }

  mapped.sort((a, b) => {
    if (b.relevanceScore !== a.relevanceScore) return b.relevanceScore - a.relevanceScore;
    if (b.matchedTopics.length !== a.matchedTopics.length) {
      return b.matchedTopics.length - a.matchedTopics.length;
    }
    return a.number - b.number;
  });

  return mapped.slice(0, Math.max(0, limit));
}

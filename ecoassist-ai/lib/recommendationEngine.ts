/**
 * Recommendation engine for EcoAssist AI.
 *
 * Transforms retrieved sustainability knowledge entries into ranked,
 * actionable recommendations with clear explanations and priority ratings.
 *
 * @example
 * ```ts
 * // app/api/chat/route.ts
 * import { processQuery } from "@/lib/queryProcessor";
 * import { retrieveKnowledge } from "@/lib/knowledgeRetriever";
 * import { generateRecommendations } from "@/lib/recommendationEngine";
 *
 * const processed = processQuery("Best ways to cut my electricity bill");
 * const retrieved = retrieveKnowledge(processed, { limit: 4 });
 * const result = generateRecommendations(processed, retrieved);
 * ```
 */

import type { ProcessedQuery, SustainabilityCategory } from "./queryProcessor";
import {
  getKnowledgeBase,
  type DifficultyLevel,
  type EcoAction,
  type ImpactLevel,
  type RetrievedEntry,
} from "./knowledgeRetriever";

/** A single ranked, actionable sustainability recommendation. */
export interface Recommendation {
  /** Stable identifier matching the source knowledge entry. */
  id: string;
  /** Topic title for display. */
  topic: string;
  /** Primary sustainability category. */
  category: SustainabilityCategory;
  /** Concise overview of the topic. */
  summary: string;
  /** Plain-language explanation of why this recommendation fits the query. */
  explanation: string;
  /** Suggested priority combining relevance and environmental impact. */
  priority: ImpactLevel;
  /** Relevance score (0–100) from retrieval. */
  relevanceScore: number;
  /** Environmental impact score (1–10) from the knowledge base. */
  impactScore: number;
  /** Overall implementation difficulty. */
  difficulty: DifficultyLevel;
  /** Optional annual CO2 reduction potential (kg/year). */
  estimatedCo2SavingKgPerYear?: number;
  /** Ordered practical actions (easier/faster wins first). */
  actions: EcoAction[];
  /** UN SDG numbers linked to this recommendation. */
  sdgNumbers: number[];
}

/** Complete output payload produced by {@link generateRecommendations}. */
export interface RecommendationResult {
  /** Original user query string. */
  query: string;
  /** Ranked recommendations ready for chat responses and UI cards. */
  recommendations: Recommendation[];
  /** Total number of recommendations included. */
  totalMatched: number;
  /** True when general starter recommendations were returned due to no strong match. */
  usedFallback: boolean;
  /** Short conversational summary suitable for `ChatMessage.tsx`. */
  summaryMessage: string;
}

const DIFFICULTY_RANK: Record<DifficultyLevel, number> = {
  easy: 1,
  medium: 2,
  hard: 3,
};

const TIMEFRAME_RANK: Record<EcoAction["timeframe"], number> = {
  immediate: 1,
  short_term: 2,
  long_term: 3,
};

function computePriority(relevanceScore: number, impactScore: number): ImpactLevel {
  const combined = relevanceScore * 0.6 + impactScore * 10 * 0.4;
  if (combined >= 70) return "high";
  if (combined >= 45) return "medium";
  return "low";
}

function buildExplanation(retrieved: RetrievedEntry): string {
  const { entry, matchReasons } = retrieved;
  const baseReason =
    matchReasons.length > 0
      ? matchReasons.join("; ")
      : `Related to ${entry.category} sustainability`;

  const co2Note =
    typeof entry.metrics.co2PotentialKgPerYear === "number"
      ? ` It can save roughly ${entry.metrics.co2PotentialKgPerYear} kg of CO2 per year.`
      : "";

  const difficultyNote = ` Overall effort is ${entry.metrics.difficulty}, with an impact score of ${entry.metrics.impactScore}/10.`;

  return `Recommended because: ${baseReason}.${difficultyNote}${co2Note}`;
}

function sortActionsForQuickWins(actions: EcoAction[]): EcoAction[] {
  return [...actions].sort((a, b) => {
    const timeDiff = TIMEFRAME_RANK[a.timeframe] - TIMEFRAME_RANK[b.timeframe];
    if (timeDiff !== 0) return timeDiff;
    return DIFFICULTY_RANK[a.difficulty] - DIFFICULTY_RANK[b.difficulty];
  });
}

function buildFallbackRecommendations(limit = 3): Recommendation[] {
  const { entries } = getKnowledgeBase();
  const candidates = [...entries].sort((a, b) => {
    const diffA = DIFFICULTY_RANK[a.metrics.difficulty];
    const diffB = DIFFICULTY_RANK[b.metrics.difficulty];
    if (diffA !== diffB) return diffA - diffB;
    if (b.metrics.impactScore !== a.metrics.impactScore) {
      return b.metrics.impactScore - a.metrics.impactScore;
    }
    return a.id.localeCompare(b.id);
  });

  return candidates.slice(0, limit).map((entry) => ({
    id: entry.id,
    topic: entry.topic,
    category: entry.category,
    summary: entry.summary,
    explanation:
      `Suggested starter action (no exact match found for your query). ` +
      `Overall effort is ${entry.metrics.difficulty}, with an impact score of ${entry.metrics.impactScore}/10` +
      (typeof entry.metrics.co2PotentialKgPerYear === "number"
        ? ` and roughly ${entry.metrics.co2PotentialKgPerYear} kg CO2/year savings.`
        : "."),
    priority: "medium",
    relevanceScore: 25,
    impactScore: entry.metrics.impactScore,
    difficulty: entry.metrics.difficulty,
    estimatedCo2SavingKgPerYear: entry.metrics.co2PotentialKgPerYear,
    actions: sortActionsForQuickWins(entry.actions),
    sdgNumbers: entry.sdgs.map((sdg) => sdg.number),
  }));
}

function buildSummaryMessage(
  processedQuery: ProcessedQuery,
  recommendations: Recommendation[],
  usedFallback: boolean
): string {
  if (usedFallback) {
    return (
      "I couldn't find an exact match for that query, so here are " +
      `${recommendations.length} high-impact starter sustainability recommendations. ` +
      "You can also ask about energy saving, waste reduction, water conservation, " +
      "transport, food, circular economy, green tech, biodiversity, or community action."
    );
  }

  const topTopic = recommendations[0].topic;
  const count = recommendations.length;
  const categoryText =
    processedQuery.detectedCategories.length > 0
      ? ` focused on ${processedQuery.detectedCategories.join(", ")}`
      : "";

  const totalCo2 = recommendations.reduce(
    (sum, rec) => sum + (rec.estimatedCo2SavingKgPerYear ?? 0),
    0
  );

  const co2Sentence =
    totalCo2 > 0
      ? ` Together, these actions represent up to ~${totalCo2} kg CO2/year in savings.`
      : "";

  return (
    `Here ${count === 1 ? "is" : "are"} ${count} actionable sustainability ` +
    `${count === 1 ? "recommendation" : "recommendations"}${categoryText}, ` +
    `starting with "${topTopic}".${co2Sentence}`
  );
}

/**
 * Converts retrieved knowledge entries into ranked, explained recommendations.
 * Falls back to curated easy, high-impact starter recommendations when no
 * strong match is retrieved.
 *
 * @param processedQuery Output from `processQuery`.
 * @param retrieved Ranked entries returned by `retrieveKnowledge`.
 * @returns Structured {@link RecommendationResult} ready for API responses.
 */
export function generateRecommendations(
  processedQuery: ProcessedQuery,
  retrieved: RetrievedEntry[]
): RecommendationResult {
  const usedFallback = retrieved.length === 0;

  if (usedFallback) {
    const fallbackRecommendations = buildFallbackRecommendations(3);
    return {
      query: processedQuery.rawQuery,
      recommendations: fallbackRecommendations,
      totalMatched: 0,
      usedFallback: true,
      summaryMessage: buildSummaryMessage(processedQuery, fallbackRecommendations, true),
    };
  }

  const recommendations: Recommendation[] = retrieved.map((item) => {
    const { entry, score } = item;
    return {
      id: entry.id,
      topic: entry.topic,
      category: entry.category,
      summary: entry.summary,
      explanation: buildExplanation(item),
      priority: computePriority(score, entry.metrics.impactScore),
      relevanceScore: score,
      impactScore: entry.metrics.impactScore,
      difficulty: entry.metrics.difficulty,
      estimatedCo2SavingKgPerYear: entry.metrics.co2PotentialKgPerYear,
      actions: sortActionsForQuickWins(entry.actions),
      sdgNumbers: entry.sdgs.map((sdg) => sdg.number),
    };
  });

  // Sort by combined priority score (relevance + impact), then id for determinism
  recommendations.sort((a, b) => {
    const scoreA = a.relevanceScore * 0.65 + a.impactScore * 10 * 0.35;
    const scoreB = b.relevanceScore * 0.65 + b.impactScore * 10 * 0.35;
    if (scoreB !== scoreA) return scoreB - scoreA;
    return a.id.localeCompare(b.id);
  });

  return {
    query: processedQuery.rawQuery,
    recommendations,
    totalMatched: recommendations.length,
    usedFallback: false,
    summaryMessage: buildSummaryMessage(processedQuery, recommendations, false),
  };
}

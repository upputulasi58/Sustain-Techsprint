/**
 * Knowledge retrieval layer for EcoAssist AI.
 *
 * Queries `data/sustainability.json` using a {@link ProcessedQuery} and returns
 * deterministically scored and ranked sustainability entries.
 *
 * @example
 * ```ts
 * // app/api/chat/route.ts
 * import { processQuery } from "@/lib/queryProcessor";
 * import { retrieveKnowledge } from "@/lib/knowledgeRetriever";
 *
 * const processed = processQuery("How do I reduce plastic waste at home?");
 * const entries = retrieveKnowledge(processed, { limit: 4 });
 * ```
 */

import rawKnowledgeBase from "../data/sustainability.json";
import type { ProcessedQuery, SustainabilityCategory } from "./queryProcessor";

export type { SustainabilityCategory };

/** Effort required to adopt an eco-recommendation or action. */
export type DifficultyLevel = "easy" | "medium" | "hard";

/** Relative impact or priority level. */
export type ImpactLevel = "low" | "medium" | "high";

/** Expected time horizon to implement an action. */
export type ActionTimeframe = "immediate" | "short_term" | "long_term";

/** A concrete, actionable step within a sustainability topic. */
export interface EcoAction {
  /** Short action title. */
  title: string;
  /** Clear instruction describing what to do. */
  description: string;
  /** Effort level required. */
  difficulty: DifficultyLevel;
  /** Human-readable expected impact summary. */
  estimatedImpact: string;
  /** Optional estimated annual CO2 savings in kilograms. */
  estimatedCo2SavingKgPerYear?: number;
  /** Expected implementation timeframe. */
  timeframe: ActionTimeframe;
}

/** Quantitative and qualitative metrics summarizing an entry's impact. */
export interface SustainabilityMetrics {
  /** Impact score from 1 (low) to 10 (highest). */
  impactScore: number;
  /** Relative cost-saving potential. */
  costSavingLevel: ImpactLevel;
  /** Overall difficulty of the topic. */
  difficulty: DifficultyLevel;
  /** Optional combined annual CO2 reduction potential (kg/year). */
  co2PotentialKgPerYear?: number;
}

/** Link from a knowledge entry to a UN Sustainable Development Goal. */
export interface EntrySdgLink {
  /** Official UN SDG number (1–17). */
  number: number;
  /** Specific reason this entry advances the goal. */
  reason: string;
}

/** A single topic entry inside `data/sustainability.json`. */
export interface SustainabilityEntry {
  /** Unique stable identifier (kebab-case). */
  id: string;
  /** Display title of the sustainability topic. */
  topic: string;
  /** Primary sustainability category. */
  category: SustainabilityCategory;
  /** Concise overview of why the topic matters. */
  summary: string;
  /** Search keywords and phrases associated with this entry. */
  keywords: string[];
  /** Intent tags mapped from `queryProcessor`. */
  intents: string[];
  /** Recommended practical actions. */
  actions: EcoAction[];
  /** Impact and difficulty metrics. */
  metrics: SustainabilityMetrics;
  /** Mapped UN SDG references. */
  sdgs: EntrySdgLink[];
}

/** Top-level schema of `data/sustainability.json`. */
export interface SustainabilityKnowledgeBase {
  /** Semantic version of the dataset. */
  version: string;
  /** ISO date string of the last dataset update. */
  lastUpdated: string;
  /** All sustainability entries in the knowledge base. */
  entries: SustainabilityEntry[];
}

/** Optional controls for filtering and limiting retrieved entries. */
export interface RetrievalOptions {
  /** Maximum number of entries to return. Defaults to `5`. */
  limit?: number;
  /** Minimum normalized relevance score (0–100) to include. Defaults to `1`. */
  minScore?: number;
  /** Restrict retrieval to specific categories. */
  categories?: SustainabilityCategory[];
}

/** A knowledge entry paired with its relevance score and match details. */
export interface RetrievedEntry {
  /** Matched sustainability knowledge base entry. */
  entry: SustainabilityEntry;
  /** Normalized relevance score between 0 and 100. */
  score: number;
  /** Entry keywords that matched the user's query. */
  matchedKeywords: string[];
  /** Entry intents that matched the user's query. */
  matchedIntents: string[];
  /** Human-readable reasons explaining why this entry matched. */
  matchReasons: string[];
}

const knowledgeBase = rawKnowledgeBase as SustainabilityKnowledgeBase;

const SCORE_WEIGHTS = {
  exactKeyword: 18,
  phraseKeyword: 24,
  partialKeyword: 8,
  intentMatch: 14,
  categoryMatch: 12,
  topicToken: 9,
  summaryToken: 3,
} as const;

/**
 * Returns the loaded sustainability knowledge base.
 *
 * @returns Typed {@link SustainabilityKnowledgeBase} from `data/sustainability.json`.
 */
export function getKnowledgeBase(): SustainabilityKnowledgeBase {
  return knowledgeBase;
}

/**
 * Scores and retrieves the most relevant sustainability entries for a query.
 *
 * Combines keyword hits, intent alignment, category detection, and topic/summary
 * token overlap into a deterministic 0–100 relevance score.
 *
 * @param processedQuery Output from `processQuery`.
 * @param options Optional limit, minimum score threshold, and category filter.
 * @returns Ranked array of {@link RetrievedEntry} objects, highest score first.
 */
export function retrieveKnowledge(
  processedQuery: ProcessedQuery,
  options: RetrievalOptions = {}
): RetrievedEntry[] {
  const { limit = 5, minScore = 1, categories } = options;

  const allowedCategories =
    categories && categories.length > 0 ? new Set<SustainabilityCategory>(categories) : null;
  const queryTokenSet = new Set<string>(processedQuery.filteredTokens);
  const queryIntentSet = new Set<string>(processedQuery.detectedIntents);
  const queryCategorySet = new Set<SustainabilityCategory>(processedQuery.detectedCategories);
  const normalizedQuery = processedQuery.normalizedQuery;

  const scored: Array<RetrievedEntry & { rawScore: number }> = [];

  for (const entry of knowledgeBase.entries) {
    if (allowedCategories && !allowedCategories.has(entry.category)) {
      continue;
    }

    let rawScore = 0;
    const matchedKeywords: string[] = [];
    const matchedIntents: string[] = [];
    const matchReasons: string[] = [];

    // 1. Keyword matching (phrase, exact token, or lightweight prefix/stem match)
    for (const rawKw of entry.keywords) {
      const kw = rawKw.toLowerCase();
      if (kw.includes(" ")) {
        if (normalizedQuery.includes(kw)) {
          rawScore += SCORE_WEIGHTS.phraseKeyword;
          matchedKeywords.push(rawKw);
        }
      } else if (queryTokenSet.has(kw)) {
        rawScore += SCORE_WEIGHTS.exactKeyword;
        matchedKeywords.push(rawKw);
      } else if (
        kw.length >= 4 &&
        processedQuery.filteredTokens.some(
          (tok) => tok.length >= 4 && (tok.startsWith(kw) || kw.startsWith(tok))
        )
      ) {
        rawScore += SCORE_WEIGHTS.partialKeyword;
        matchedKeywords.push(rawKw);
      }
    }

    if (matchedKeywords.length > 0) {
      matchReasons.push(`Matched keywords: ${matchedKeywords.slice(0, 4).join(", ")}`);
    }

    // 2. Intent matching
    for (const intent of entry.intents) {
      if (queryIntentSet.has(intent)) {
        rawScore += SCORE_WEIGHTS.intentMatch;
        matchedIntents.push(intent);
      }
    }

    if (matchedIntents.length > 0) {
      const readableIntents = matchedIntents
        .slice(0, 3)
        .map((intent) => intent.replace(/_/g, " "));
      matchReasons.push(`Aligned with intent: ${readableIntents.join(", ")}`);
    }

    // 3. Category alignment
    if (queryCategorySet.has(entry.category)) {
      rawScore += SCORE_WEIGHTS.categoryMatch;
      matchReasons.push(`Relevant to the ${entry.category} category`);
    }

    // 4. Topic and summary token overlap
    const topicLower = entry.topic.toLowerCase();
    const summaryLower = entry.summary.toLowerCase();
    let topicHits = 0;
    let summaryHits = 0;

    for (const token of queryTokenSet) {
      if (topicLower.includes(token)) {
        topicHits += 1;
      } else if (summaryLower.includes(token)) {
        summaryHits += 1;
      }
    }

    rawScore += topicHits * SCORE_WEIGHTS.topicToken;
    rawScore += Math.min(summaryHits, 4) * SCORE_WEIGHTS.summaryToken;

    if (rawScore <= 0) {
      continue;
    }

    // Normalize against a practical ceiling so single strong matches read naturally.
    const normalizedScore = Math.min(100, Math.round((rawScore / 75) * 100));

    if (normalizedScore < minScore) {
      continue;
    }

    scored.push({
      entry,
      score: normalizedScore,
      rawScore,
      matchedKeywords,
      matchedIntents,
      matchReasons,
    });
  }

  // Deterministic ranking: relevance score -> raw score -> impact score -> id
  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (b.rawScore !== a.rawScore) return b.rawScore - a.rawScore;
    if (b.entry.metrics.impactScore !== a.entry.metrics.impactScore) {
      return b.entry.metrics.impactScore - a.entry.metrics.impactScore;
    }
    return a.entry.id.localeCompare(b.entry.id);
  });

  return scored.slice(0, Math.max(0, limit)).map(({ rawScore: _rawScore, ...rest }) => rest);
}

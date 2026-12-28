import { NextRequest, NextResponse } from "next/server";
import { processQuery } from "@/lib/queryProcessor";
import { findRelevantKnowledge } from "@/lib/knowledgeRetriever";
import { getMappedSDGs } from "@/lib/sdgMapper";
import { generateRecommendations } from "@/lib/recommendationEngine";

interface ChatHistoryItem {
  role: "user" | "assistant";
  content: string;
}

interface ChatRequestBody {
  message?: unknown;
  selectedCategory?: unknown;
  history?: unknown;
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json().catch(() => null)) as ChatRequestBody | null;

    const rawMessage = body?.message;
    if (typeof rawMessage !== "string" || rawMessage.trim().length === 0) {
      return NextResponse.json(
        { error: "Message content is required." },
        { status: 400 }
      );
    }

    const message = rawMessage.trim();
    const selectedCategory =
      typeof body?.selectedCategory === "string"
        ? body.selectedCategory.trim()
        : undefined;
    const _history: ChatHistoryItem[] = Array.isArray(body?.history)
      ? (body.history as ChatHistoryItem[])
      : [];
    void _history;

    const processedQuery = processQuery(message);
    const matchedKnowledge = findRelevantKnowledge(processedQuery, selectedCategory);
    const mappedSDGs = getMappedSDGs(selectedCategory, processedQuery);
    const recommendations = generateRecommendations(matchedKnowledge, message);

    const primaryEntry = matchedKnowledge[0];
    const reply = primaryEntry
      ? `${primaryEntry.topic}: ${primaryEntry.content}.`
      : "Here are practical sustainability insights tailored to your question, aligned with the UN Sustainable Development Goals.";

    return NextResponse.json(
      {
        reply,
        mappedSDGs,
        recommendations,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error in POST /api/chat:", error);
    return NextResponse.json(
      {
        error: "An unexpected error occurred while processing your sustainability query. Please try again.",
      },
      { status: 500 }
    );
  }
}

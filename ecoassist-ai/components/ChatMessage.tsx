import SDGCard, { type SDGCardProps } from "./SDGCard";

export interface ChatMessageProps {
  role: "user" | "assistant";
  content: string;
  mappedSDGs?: SDGCardProps[];
  recommendations?: string[];
}

export default function ChatMessage({
  role,
  content,
  mappedSDGs,
  recommendations,
}: ChatMessageProps) {
  const isUser = role === "user";

  return (
    <div className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
      <div
        className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm shadow-sm ${
          isUser
            ? "bg-emerald-700 text-white"
            : "border border-emerald-100 bg-white text-slate-800"
        }`}
      >
        <p className="leading-relaxed">{content}</p>

        {mappedSDGs && mappedSDGs.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {mappedSDGs.map((sdg) => (
              <SDGCard key={sdg.id} id={sdg.id} title={sdg.title} color={sdg.color} />
            ))}
          </div>
        )}

        {recommendations && recommendations.length > 0 && (
          <div className="mt-3 border-t border-emerald-100 pt-2">
            <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-emerald-800">
              Recommended Actions
            </p>
            <ul className="list-disc space-y-1 pl-4 text-xs text-slate-700">
              {recommendations.map((rec, index) => (
                <li key={index}>{rec}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}

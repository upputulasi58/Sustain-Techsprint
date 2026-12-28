import ChatInterface from "@/components/ChatInterface";
import ErrorBoundary from "@/components/ErrorBoundary";

const SDG_BADGES = [
  { id: 6, label: "Clean Water", color: "#26BDE2" },
  { id: 7, label: "Clean Energy", color: "#FCC30B" },
  { id: 12, label: "Responsible Consumption", color: "#BF8B2E" },
  { id: 13, label: "Climate Action", color: "#3F7E44" },
];

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-4xl flex-col px-4 py-8">
      <header className="mb-6 rounded-2xl border border-emerald-200 bg-white p-6 text-center shadow-sm">
        <div className="mb-3 flex flex-wrap justify-center gap-2">
          {SDG_BADGES.map((badge) => (
            <span
              key={badge.id}
              className="rounded-full px-3 py-0.5 text-[11px] font-semibold text-white"
              style={{ backgroundColor: badge.color }}
            >
              SDG {badge.id}: {badge.label}
            </span>
          ))}
        </div>
        <h1 className="text-3xl font-bold tracking-tight text-emerald-900">
          EcoAssist AI
        </h1>
        <p className="mt-2 text-sm text-emerald-800/80">
          Sustainable Techsprint assistant for actionable advice across Water, Electricity, Waste, Recycling, and Climate.
        </p>
      </header>

      <div className="flex flex-1 flex-col">
        <ErrorBoundary>
          <ChatInterface />
        </ErrorBoundary>
      </div>

      <footer className="mt-8 border-t border-emerald-200 pt-4 text-center text-xs text-slate-600">
        <p>Built by the Sustain-Techsprint Team · Powered by Next.js 14 &amp; UN SDG Framework</p>
        <p className="mt-1">
          Open source on{" "}
          <a
            href="https://github.com/upputulasi58/Sustain-Techsprint"
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-emerald-700 underline hover:text-emerald-900"
          >
            GitHub
          </a>
        </p>
      </footer>
    </main>
  );
}

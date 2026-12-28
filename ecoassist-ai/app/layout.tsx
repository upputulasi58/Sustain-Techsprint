import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "EcoAssist AI - Sustainable Techsprint",
  description:
    "AI-powered sustainability advisor mapping everyday Water, Electricity, Waste, Recycling, and Climate actions to the UN Sustainable Development Goals (SDGs).",
  keywords: [
    "EcoAssist AI",
    "Sustainable Techsprint",
    "UN SDG",
    "sustainability",
    "climate action",
    "clean energy",
    "water conservation",
    "recycling",
  ],
  authors: [{ name: "Sustain-Techsprint Team" }],
  openGraph: {
    title: "EcoAssist AI - Sustainable Techsprint",
    description:
      "Get actionable sustainability recommendations aligned with UN SDGs 6, 7, 12, and 13.",
    type: "website",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}

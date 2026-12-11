import type { Metadata } from "next";
import { MarksApp } from "@/components/marks/marks-app";
import { councils } from "@/content/councils";

export const metadata: Metadata = {
  title: "Directors",
  description: "Marking for council directors and the secretariat.",
  robots: { index: false, follow: false },
};

export default function DirectorsPage() {
  return <MarksApp councils={councils.map(({ slug, abbr, color, logo }) => ({ slug, abbr, color, logo }))} />;
}

import type { Metadata } from "next";
import { JurisDashboard } from "@/components/juris/dashboard";

export const metadata: Metadata = {
  title: "JURIS dashboard",
  description: "Liability cash and the Corporate Morale Index for JURIS. Chairs only.",
  robots: { index: false, follow: false },
};

export default function JurisPage() {
  return <JurisDashboard />;
}

import type { Metadata } from "next";
import "@/components/site/site.css";
import "./studio.css";

export const metadata: Metadata = {
  title: { default: "StacksGPT Studio", template: "%s · StacksGPT Studio" },
  robots: { index: false, follow: false },
};

export default function StudioLayout({ children }: { children: React.ReactNode }) {
  return <div className="st">{children}</div>;
}

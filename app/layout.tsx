import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "VerdictGraph | Context War",
  description: "Minimal, evidence-first campus placement eligibility verification.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

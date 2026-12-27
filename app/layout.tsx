import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "OMNI Terminal | Cached Market Intelligence",
  description: "Market snapshots, forecasts, sentiment and risk analysis. Quotes may be delayed.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="en"><body className="font-sans antialiased">{children}</body></html>;
}

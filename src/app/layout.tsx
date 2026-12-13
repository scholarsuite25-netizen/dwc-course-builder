import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "DWC Course Builder",
  description: "Turn a course idea into a complete, accurate and teachable course.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full bg-slate-50 text-slate-900">{children}</body>
    </html>
  );
}

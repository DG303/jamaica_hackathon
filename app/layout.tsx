import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "DBJ Deployment Map",
  description: "Prototype — synthetic + live demo data",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // suppressHydrationWarning covers only this tag: browser extensions (e.g. UI.Vision/Kantu) add attributes to <html>.
    <html lang="en" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}

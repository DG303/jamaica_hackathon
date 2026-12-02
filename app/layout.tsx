import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "DBJ Deployment Map",
  description: "Prototype — synthetic + live demo data",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

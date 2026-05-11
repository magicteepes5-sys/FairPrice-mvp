import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "FairPrice Marrakech",
  description: "Taxi fair price checker",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Coach — Your Supportive AI Companion",
  description:
    "A calm, supportive AI mental coach for stress, motivation, habits, and confidence.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}

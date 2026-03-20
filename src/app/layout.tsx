import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Is Your Car a Lemon? Free Lemon Law Analysis | LemonCheck",
  description:
    "Free instant lemon law analysis for all 50 states. Find out in 60 seconds if your defective vehicle qualifies. Get your complete claim package for $14.99.",
  keywords:
    "lemon law, lemon law claim, defective car, vehicle warranty, car refund, lemon law analysis, state lemon law",
  openGraph: {
    title: "Is Your Car a Lemon? Free Lemon Law Analysis",
    description:
      "Free instant analysis against your state's lemon law. No lawyers needed. Find out in 60 seconds.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full`}
    >
      <body className="min-h-full flex flex-col antialiased">{children}</body>
    </html>
  );
}

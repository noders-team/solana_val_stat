import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Providers from "./providers";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://solstat.noders.services"),
  title: "Solana Validator Statistic — NODERS",
  description:
    "Real-time Solana validator monitoring dashboard by NODERS. Track performance, TVC%, skip rates, APY, stake distribution and more across Mainnet and Testnet.",
  icons: {
    icon: "/noders-logo.png",
    apple: "/noders-logo.png",
  },
  openGraph: {
    title: "Solana Validator Statistic — NODERS",
    description:
      "Real-time Solana validator monitoring: TVC%, skip rates, APY, stake distribution. Built by NODERS.",
    images: [{ url: "/noders-logo.png", width: 512, height: 512, alt: "NODERS" }],
    siteName: "NODERS Solana Validator Dashboard",
    type: "website",
  },
  twitter: {
    card: "summary",
    title: "Solana Validator Statistic — NODERS",
    description:
      "Real-time Solana validator monitoring: TVC%, skip rates, APY, stake distribution.",
    images: ["/noders-logo.png"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-[#0d1117] min-h-screen relative`}
      >
        <div className="orb orb-green" />
        <div className="orb orb-purple" />
        <div className="orb orb-cyan" />
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}

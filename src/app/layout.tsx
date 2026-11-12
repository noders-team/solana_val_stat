import type { Metadata } from "next";
import { Inter, JetBrains_Mono, Space_Grotesk } from "next/font/google";
import "./globals.css";
import Providers from "./providers";
import SiteShell from "@/components/SiteShell";

// The kit fonts: Inter (body) and Space Grotesk (headlines) of the Solana theme, and JetBrains Mono (code-text, font-mono).
const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const spaceGrotesk = Space_Grotesk({ subsets: ["latin"], variable: "--font-space-grotesk" });
const jetbrainsMono = JetBrains_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-jetbrains-mono" });

export const metadata: Metadata = {
  metadataBase: new URL("https://solstat.noders.services"),
  title: "Solana Validator Statistic — NODERS",
  description:
    "Real-time Solana validator monitoring dashboard by NODERS. Track vote performance, skip rates, APY, stake distribution and more across Mainnet and Testnet.",
  icons: {
    icon: "/noders-logo.png",
    apple: "/noders-logo.png",
  },
  openGraph: {
    title: "Solana Validator Statistic — NODERS",
    description:
      "Real-time Solana validator monitoring: vote performance, skip rates, APY, stake distribution. Built by NODERS.",
    images: [{ url: "/noders-logo.png", width: 512, height: 512, alt: "NODERS" }],
    siteName: "NODERS Solana Validator Dashboard",
    type: "website",
  },
  twitter: {
    card: "summary",
    title: "Solana Validator Statistic — NODERS",
    description:
      "Real-time Solana validator monitoring: vote performance, skip rates, APY, stake distribution.",
    images: ["/noders-logo.png"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-network="solana" className={`${inter.variable} ${spaceGrotesk.variable} ${jetbrainsMono.variable}`}>
      <body className="min-h-screen bg-background font-body text-foreground antialiased">
        <Providers>
          <SiteShell>{children}</SiteShell>
        </Providers>
      </body>
    </html>
  );
}

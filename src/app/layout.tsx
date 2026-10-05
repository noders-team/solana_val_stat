import type { Metadata } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import "./globals.css";
import Providers from "./providers";
import AppHeader from "@/components/AppHeader";
import AppFooter from "@/components/AppFooter";
import RouteFrame from "@/components/RouteFrame";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const spaceGrotesk = Space_Grotesk({ subsets: ["latin"], variable: "--font-space-grotesk" });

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
    <html lang="en" data-network="solana" className={`${inter.variable} ${spaceGrotesk.variable}`}>
      <body className="min-h-screen bg-background font-body text-foreground antialiased">
        <Providers>
          <AppHeader />
          <RouteFrame>{children}</RouteFrame>
          <AppFooter />
        </Providers>
      </body>
    </html>
  );
}

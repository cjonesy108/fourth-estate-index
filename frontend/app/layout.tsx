import type { Metadata } from "next";
import { EB_Garamond, Open_Sans } from "next/font/google";
import "./globals.css";
import SiteHeader from "./components/SiteHeader";
import { FAVICON_SRC } from "./components/brandAssets";

const garamond = EB_Garamond({
  subsets: ["latin"],
  variable: "--font-garamond",
  display: "swap",
});

const openSans = Open_Sans({
  subsets: ["latin"],
  variable: "--font-open",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Fourth Estate Index",
  description:
    "An open, source-linked score for journalists against the SPJ Code of Ethics, plus transparent ownership and funding maps.",
  icons: { icon: FAVICON_SRC },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${garamond.variable} ${openSans.variable}`}>
      <body className="min-h-screen" style={{ fontFamily: "var(--font-sans)" }}>
        <SiteHeader />
        {children}
      </body>
    </html>
  );
}

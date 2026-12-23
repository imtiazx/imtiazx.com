import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import type { ReactNode } from "react";
import { Closing } from "@/components/Closing";
import { Cosmos } from "@/components/Cosmos";
import { GlideArrival } from "@/components/GlideLink";
import { Nav } from "@/components/Nav";
import { Physics } from "@/components/Physics";
import { TabTitle } from "@/components/TabTitle";
import { channels, site } from "@/content/site";
import "./globals.css";

const mona = localFont({
  src: "../public/fonts/mona-sans-latin.woff2",
  weight: "200 900",
  declarations: [{ prop: "font-stretch", value: "75% 125%" }],
  variable: "--font",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: site.title, template: "%s | imtiazx" },
  description: site.description,
  alternates: { canonical: "./" },
  openGraph: { type: "website", siteName: "imtiazx", url: site.url, title: site.shared, description: site.description },
  twitter: { card: "summary_large_image", creator: "@Web3Gen0" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffeee1" },
    { media: "(prefers-color-scheme: dark)", color: "#070405" },
  ],
};

const person = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: site.fullName,
  alternateName: ["Imtiaz", "ImtiazX"],
  url: site.url,
  jobTitle: site.role,
  worksFor: { "@type": "Organization", name: site.employer },
  sameAs: channels.map((c) => c.url),
};

// Runs before first paint so a saved theme never flashes.
const themeScript = `try{var t=localStorage.getItem("theme");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch(e){}`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={mona.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(person) }} />
      </head>
      <body>
        <a className="skip" href="#main">
          Skip to content
        </a>
        <Cosmos />
        <Nav />
        {children}
        <Closing />
        <Physics />
        <TabTitle />
        <GlideArrival />
      </body>
    </html>
  );
}

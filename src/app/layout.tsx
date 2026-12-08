import type { Metadata } from "next";
import { Nunito } from "next/font/google";
import "./globals.css";
import PostHogProvider from "@/components/PostHogProvider";
import CookieConsentBanner from "@/components/CookieConsentBanner";
import { INSTALL_CAPTURE } from "@/lib/install-capture";

const nunito = Nunito({
  subsets: ["latin"],
  variable: "--font-nunito",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Empowr ECCP",
  metadataBase: new URL("https://eccp.empowrcic.org"),
  manifest: "/manifest.webmanifest",
  // "./" resolves to each page's own URL (ARS R4).
  alternates: { canonical: "./" },
  icons: { icon: "/eccp-app-icon.svg", apple: "/apple-touch-icon.png" },
  appleWebApp: { capable: true, title: "Empowr ECCP", statusBarStyle: "default" },
  description: "Empowr's pathway from member to certified coach.",
};

// Organization description: first sentence of the CNS Base Narrative
// (company/identity/overview.md). Social profiles: company/operations/links.md.
const JSON_LD = [
  {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "Empowr CIC",
    url: "https://empowrcic.org",
    description:
      "Empowr CIC is a movement working towards becoming a nationally recognised Health Activities Provider promoting lifelong wellbeing through experiential learning.",
    sameAs: [
      "https://www.linkedin.com/company/empowr-cic",
      "https://www.instagram.com/empowr.cic",
      "https://www.facebook.com/empowr.cic",
    ],
  },
  {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "Empowr ECCP",
    url: "https://eccp.empowrcic.org",
    description: "Empowr's pathway from member to certified coach.",
  },
];

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={nunito.variable}>
      <head>
        {/* Install prompt + service worker on every visit (lib/install-capture.ts). */}
        <script dangerouslySetInnerHTML={{ __html: INSTALL_CAPTURE }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD) }} />
      </head>
      <body className="font-sans antialiased">
        <PostHogProvider>
          {children}
          <CookieConsentBanner />
        </PostHogProvider>
      </body>
    </html>
  );
}

import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { Providers } from "@/components/site/providers";
import { Header } from "@/components/site/header";
import { Footer } from "@/components/site/footer";
import { PageTransition } from "@/components/site/page-transition";
import { Preloader } from "@/components/site/preloader";
import { ScrollEffects } from "@/components/site/scroll-effects";

const varela = localFont({
  src: "./fonts/varela-round-latin-400-normal.woff2",
  weight: "400",
  style: "normal",
  display: "swap",
  variable: "--font-varela",
  fallback: ["ui-rounded", "system-ui", "sans-serif"],
});

export const metadata: Metadata = {
  title: {
    default: "Mailsy — Personal outreach, sent for you",
    template: "%s · Mailsy",
  },
  description:
    "Mailsy turns your lead list into personalised email campaigns and sends them through your n8n workflow. 100 emails free every day.",
  keywords: [
    "email outreach",
    "n8n",
    "mail merge",
    "cold email",
    "Google Sheets",
    "CSV import",
  ],
  openGraph: {
    title: "Mailsy — Personal outreach, sent for you",
    description:
      "Import a sheet, write once, and let your n8n workflow send every personalised email.",
    type: "website",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${varela.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col overflow-x-clip">
        <Providers>
          <Preloader />
          <Header />
          <main className="flex-1 pt-[4.75rem]">
            <PageTransition>{children}</PageTransition>
          </main>
          <Footer />
          <ScrollEffects />
        </Providers>
      </body>
    </html>
  );
}

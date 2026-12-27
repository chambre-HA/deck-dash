import type { Metadata, Viewport } from "next";
import { Bangers, Barlow, Barlow_Condensed } from "next/font/google";
import "./globals.css";

const body = Barlow({
  variable: "--font-body",
  weight: ["400", "500", "600", "700"],
  subsets: ["latin", "latin-ext"],
});

const heading = Barlow_Condensed({
  variable: "--font-heading",
  weight: ["700", "800"],
  style: ["normal", "italic"],
  subsets: ["latin", "latin-ext"],
});

// Comic stickers only
const comic = Bangers({ variable: "--font-comic", weight: "400", subsets: ["latin"] });

export const viewport: Viewport = { themeColor: "#2b5fc7" };

export const metadata: Metadata = {
  metadataBase: new URL("https://deck-dash.vibeuncle.com"),
  title: "Deck Dash: the fast picture quiz",
  description: "See the picture, press the answer. Quick picture quizzes with a new ten-card dash every day.",
  applicationName: "Deck Dash",
  appleWebApp: {
    capable: true,
    title: "Deck Dash",
    statusBarStyle: "default",
  },
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/favicon-96x96.png", sizes: "96x96", type: "image/png" },
    ],
    apple: [
      { url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
  manifest: "/site.webmanifest",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${body.variable} ${heading.variable} ${comic.variable}`}>
      <head>
        <link rel="icon" type="image/png" href="/favicon-96x96.png" sizes="96x96" />
        <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
        <link rel="shortcut icon" href="/favicon.ico" />
        <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />
        <meta name="apple-mobile-web-app-title" content="Deck Dash" />
        <link rel="manifest" href="/site.webmanifest" />
      </head>
      <body className="antialiased">
        {children}
      </body>
    </html>
  );
}

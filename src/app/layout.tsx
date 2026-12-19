import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/lib/utility/provider/theme-provider";
import { Toaster } from "sonner";
import localFont from "next/font/local";
import type { Metadata } from "next";
import { PALETTE_INIT_SCRIPT } from "@/lib/theme/palette";

const SITE_DESCRIPTION =
  "Maven AI simplifies product research with AI-powered recommendations, comparisons, and insights for electronic products.";
const SOCIAL_DESCRIPTION =
  "Discover how Maven AI can help you make smarter electronic product choices with ease.";
const SOCIAL_IMAGE =
  "https://res.cloudinary.com/dberoyocy/image/upload/v1745408208/light-desktop-insight-2_we92om.png";

/**
 * Site-wide metadata. Pages set a plain title that the template suffixes;
 * `metadataBase` resolves relative Open Graph URLs against the deployment's
 * own domain.
 */
export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"
  ),
  title: {
    default: "Maven AI - Your AI Assistant for Smart Electronic Product Choices",
    template: "%s | Maven AI",
  },
  description: SITE_DESCRIPTION,
  keywords: [
    "AI product assistant",
    "electronic product research",
    "product comparison AI",
    "Maven AI",
    "electronics",
    "gadgets",
  ],
  authors: [{ name: "Rizky Agung Prasetyo" }],
  openGraph: {
    title: "Maven AI - AI-Powered Product Research",
    description: SOCIAL_DESCRIPTION,
    url: "/",
    siteName: "Maven AI",
    images: [
      {
        url: SOCIAL_IMAGE,
        width: 1200,
        height: 630,
        alt: "Maven AI Product Research Preview",
      },
    ],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Maven AI - AI-Powered Product Research",
    description: SOCIAL_DESCRIPTION,
    creator: "@codebyrzky",
    images: [SOCIAL_IMAGE],
  },
};

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const array = localFont({
  src: "./fonts/Array-Regular.woff2",
  variable: "--font-array",
  display: "swap",
});

const khand = localFont({
  src: "./fonts/Khand-Variable.woff2",
  variable: "--font-khand",
  display: "swap",
});

const satoshi = localFont({
  src: "./fonts/Satoshi-Variable.woff2",
  variable: "--font-satoshi",
  display: "swap",
});

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: PALETTE_INIT_SCRIPT }} />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} ${array.variable} ${khand.variable} ${satoshi.variable} font-(family-name:--font-satoshi) antialiased`}
      >
        <ThemeProvider attribute="class" defaultTheme="light" enableSystem>
          <Toaster />
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}

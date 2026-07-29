import type { Metadata } from "next";
import "./globals.css";
import { AppwritePing } from "@/components/AppwritePing";
import { AuthProvider } from "@/lib/auth-context";
import { ThemeProvider, themeInitScript } from "@/lib/theme";

export const metadata: Metadata = {
  title: "Sonara — Text to Speech, beautifully",
  description:
    "Sonara turns text into natural, expressive speech. Studio-grade voices for narration, assistants, and storytelling.",
  icons: {
    icon: [{ url: "/sonara-icon.png", type: "image/png", sizes: "1254x1254" }],
    shortcut: [{ url: "/sonara-icon.png", type: "image/png", sizes: "1254x1254" }],
    apple: [{ url: "/sonara-icon.png", type: "image/png", sizes: "1254x1254" }],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Set the theme before paint to avoid a light flash. */}
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        {/*
          Type system (ElevenLabs product UI — clean grotesque sans):
          - Inter Tight — display headings (semibold, tight tracking)
          - Inter — body, nav, buttons, inputs (300/400/500/600)
          - JetBrains Mono — technical micro-copy / metadata (--font-mono)
          Font-family variables live in globals.css @theme; do not re-declare them here.
        */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600&family=Inter+Tight:wght@500;600;700&family=JetBrains+Mono:wght@400;500&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <ThemeProvider>
          <AuthProvider>
            <AppwritePing />
            {children}
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}

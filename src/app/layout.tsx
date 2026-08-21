import type { Metadata } from "next";
import "./globals.css";
import { ThemeProvider, themeInitScript } from "@/context/ThemeContext";
import { FloatingAlerts } from "@/components/ui/FloatingAlerts";

import Script from "next/script";

export const metadata: Metadata = {
  title: "DHTX - Vision AI Application",

};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-bs-theme="dark" data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body>
        <ThemeProvider>
          <FloatingAlerts />
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}

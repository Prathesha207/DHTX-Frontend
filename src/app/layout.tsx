import type { Metadata } from "next";
import "./globals.css";
import { ThemeProvider, themeInitScript } from "@/context/ThemeContext";
import { FloatingAlerts } from "@/components/ui/FloatingAlerts";

export const metadata: Metadata = {
  title: "DHTX - Vision AI Application",

};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-bs-theme="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} suppressHydrationWarning />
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

import type { Metadata } from "next";
import "./globals.css";
import { ThemeProvider, themeInitScript } from "@/context/ThemeContext";

export const metadata: Metadata = {
  title: "Tabler - Premium and Open Source dashboard template",
  description: "Premium and Open Source dashboard template with responsive and high quality UI.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-bs-theme="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body>
        <ThemeProvider>
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}

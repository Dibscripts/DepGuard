
import type { Metadata } from "next";
import { Suspense } from "react";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/providers/theme-provider";
import { ClerkProvider } from "@clerk/nextjs";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "DepGuard — Dependency Security Auditor",
    template: "%s | DepGuard",
  },
  description:
    "Analyze software dependencies, identify known vulnerabilities, inspect open-source licenses, and monitor outdated packages with DepGuard.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en" suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `try { if (localStorage.getItem("theme") === "system") localStorage.setItem("theme", "light"); } catch {}`,
          }}
        />
      </head>
      <body className="min-h-full flex flex-col">
  <ClerkProvider>
  <ThemeProvider>
    <Suspense fallback={<div className="min-h-screen bg-background" aria-busy="true" />}>
      {children}
    </Suspense>
  </ThemeProvider>
  </ClerkProvider>
</body>
    </html>
  );
}

import type { Metadata } from "next";
import { Geist, Geist_Mono, Inter } from "next/font/google";
import "./globals.css";
import { cn } from "@/lib/utils";
import { Suspense } from "react";
import { Toaster } from "@/components/ui/sonner";
import { AuthNotice } from "@/features/auth/components/auth-notice";

const inter = Inter({subsets:['latin'],variable:'--font-sans'});

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const title = "hummunication";
const description = "커뮤팀 자동화 도구 — 강단 라인업 · 주보 · 카드뉴스 제작";

export const metadata: Metadata = {
  title,
  description,
  applicationName: title,
  openGraph: { title, description, siteName: title, locale: "ko_KR", type: "website" },
  twitter: { card: "summary_large_image", title, description },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ko"
      className={cn("h-full", "antialiased", geistSans.variable, geistMono.variable, "font-sans", inter.variable)}
    >
      <body className="min-h-full flex flex-col">{children}<Suspense fallback={null}><AuthNotice /></Suspense><Toaster /></body>
    </html>
  );
}

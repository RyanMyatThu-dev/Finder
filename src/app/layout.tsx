import type { Metadata } from "next";
import { Inter, Outfit } from "next/font/google";
import "./globals.css";

const sansFont = Inter({
  variable: "--font-sans",
  subsets: ["latin"],
});

const headingFont = Outfit({
  variable: "--font-heading",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Finder - Myanmar Exam Results",
  description: "Search and filter Myanmar Grade 12 matriculation exam results instantly by name or seat number.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${sansFont.variable} ${headingFont.variable} dark h-full antialiased`}
    >
      <body className="min-h-full bg-[#0B0F19] text-slate-100 flex flex-col font-sans">
        {children}
      </body>
    </html>
  );
}

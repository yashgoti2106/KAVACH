import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-sans" });

export const viewport: Viewport = {
  themeColor: "#000000",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export const metadata: Metadata = {
  title: "KAVACH | Gig Worker Protection",
  description: "AI-Powered Income Insurance for Gig Workers",
  manifest: "/manifest.json",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} antialiased dark`}>
      <body className="min-h-screen bg-black text-slate-50 flex justify-center">
        {/* Mobile App Container */}
        <div className="w-full max-w-[430px] min-h-screen bg-[#0a0a0a] relative overflow-hidden shadow-2xl shadow-primary-900/20 flex flex-col">
          {children}
        </div>
      </body>
    </html>
  );
}

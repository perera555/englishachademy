import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Footer } from "@/components/footer";
import { AutoRefresh } from "@/components/auto-refresh";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "English Master Academy", template: "%s · English Master Academy" },
  description: "From zero English to confident communication and IELTS/PTE readiness – with Sinhala explanations.",
  applicationName: "English Master Academy",
  appleWebApp: { capable: true, title: "EMA English", statusBarStyle: "default" },
  icons: { icon: "/icon.svg", apple: "/app-icon-192.png" },
};

export const viewport = { themeColor: "#1e3a8a" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <div className="flex flex-1 flex-col">{children}</div>
        <Footer />
        <AutoRefresh />
      </body>
    </html>
  );
}

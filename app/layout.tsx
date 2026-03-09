import type { Metadata, Viewport } from "next";
import { Analytics } from "@vercel/analytics/next";
import MobileNav from "@/components/layout/MobileNav";
import { ToastProvider } from "@/components/ui/Toast";
import "./globals.css";

export const metadata: Metadata = {
  title: "Warehouse Collection",
  description: "Warehouse data collection system",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="bg-gray-50 text-gray-900 antialiased">
        <ToastProvider>
          <div className="min-h-screen pb-20">{children}</div>
          <MobileNav />
        </ToastProvider>
        <Analytics />
      </body>
    </html>
  );
}

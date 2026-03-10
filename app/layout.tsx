import type { Metadata, Viewport } from "next";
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
  viewportFit: "cover",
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
          <div className="min-h-screen pb-[calc(5rem+env(safe-area-inset-bottom,0px))]">{children}</div>
          <MobileNav />
        </ToastProvider>
      </body>
    </html>
  );
}

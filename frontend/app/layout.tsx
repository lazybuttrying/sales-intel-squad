import type { Metadata, Viewport } from "next";
import { ClerkProvider } from "@clerk/nextjs";

import { Footer } from "@/components/Footer";
import { Nav } from "@/components/Nav";

import "./globals.css";

export const metadata: Metadata = {
  title: "Sales Intel Squad",
  description:
    "Paste a lead link. Get a personalized cold email plus follow-ups in 30 seconds.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#ffffff",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <ClerkProvider>
      <html lang="en">
        <body>
          <a href="#main" className="skip-link">
            Skip to main content
          </a>
          <Nav />
          <div id="main">{children}</div>
          <Footer />
        </body>
      </html>
    </ClerkProvider>
  );
}

import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Providers } from "@/context/provider";
import NavBar from "@/components/navigation/NavBar";
import { SideNavProvider } from "@/context/SideNavContext";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// Render every page per request so Next.js can stamp the CSP nonce from
// middleware.ts onto its scripts. A page prerendered at build time would carry
// no nonce, and the browser would refuse to run it.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Fortress-Key",
  description: "Secure your digital life with Fortress-Key",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-white text-gray-900 tracking-tight`}
      >
        <div className="min-h-screen w-full bg-gray-100 dark:bg-gray-900 text-black">
          <SideNavProvider>
            <Providers>
              <NavBar />
              <div className="max-w-7xl mx-auto text-blue-700 ">
                {children}
              </div>
            </Providers>
          </SideNavProvider>
        </div>
      </body>
    </html>
  );
}

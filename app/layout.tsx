import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";

const sohne = localFont({
  src: "./fonts/sohne-buch.woff2",
  weight: "400",
  display: "swap",
  variable: "--font-sohne",
});

export const metadata: Metadata = {
  title: "Technology Reality Check | Juicebox",
  description: "Compare your thoughts on technology with current industry opinions.",
};

export const viewport: Viewport = {
  colorScheme: "dark",
  themeColor: "#101113",
  interactiveWidget: "resizes-content",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en" className={sohne.variable}><body>{children}</body></html>;
}

import { Geist_Mono, Poppins } from "next/font/google";
import "./globals.css";

const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata = {
  title: "CerTimi — Local Certificate Studio",
  description:
    "Open-source, browser-only certificate editor and bulk PDF/PNG generator.",
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      className={`${poppins.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className={`${poppins.className} font-sans min-h-full bg-[#0A0A0A] text-[#FAFAFA] flex flex-col`}>
        {children}
      </body>
    </html>
  );
}

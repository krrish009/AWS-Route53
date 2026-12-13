import type { Metadata } from "next";
import type { ReactNode } from "react";
import "@cloudscape-design/global-styles/index.css";
import "./globals.css";
import AuthProvider from "../components/auth/AuthProvider";

export const metadata: Metadata = {
  title: "Route 53 Console Demo",
  description: "Unofficial educational DNS management console",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="en"><body><AuthProvider>{children}</AuthProvider></body></html>;
}

"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import AppLayout from "@cloudscape-design/components/app-layout";
import TopNavbar from "./TopNavbar";
import Sidebar from "./Sidebar";
import Breadcrumbs from "./Breadcrumbs";
import ConsoleShortcuts from "./ConsoleShortcuts";

export default function ConsoleLayout({ children }: { children: ReactNode }) {
  const path = usePathname();
  const contentType = path === "/dashboard" ? "dashboard" : path.endsWith("/create") || path.endsWith("/create-record") || path.endsWith("/edit") ? "form" : "table";
  return (
    <>
      <ConsoleShortcuts />
      <TopNavbar />
      <AppLayout
        headerSelector="#console-header"
        footerSelector="#console-footer"
        navigation={<Sidebar />}
        breadcrumbs={<Breadcrumbs />}
        content={children}
        contentType={contentType}
        toolsHide
        ariaLabels={{ navigation: "Route 53 navigation", navigationToggle: "Open navigation", navigationClose: "Close navigation" }}
      />
      <footer id="console-footer">
        <span>Unofficial educational clone · DNS operations are simulated</span>
        <a href="https://docs.aws.amazon.com/Route53/latest/DeveloperGuide/Welcome.html" target="_blank" rel="noreferrer">Route 53 documentation</a>
      </footer>
    </>
  );
}

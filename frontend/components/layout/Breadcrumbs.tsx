"use client";

import { usePathname, useRouter } from "next/navigation";
import BreadcrumbGroup from "@cloudscape-design/components/breadcrumb-group";
import { pageTitle } from "../../config/navigation";

export default function Breadcrumbs() {
  const path = usePathname();
  const router = useRouter();
  return (
    <BreadcrumbGroup
      items={path.startsWith("/hosted-zones/") ? [{ text: "Route 53", href: "/dashboard" }, { text: "Hosted zones", href: "/hosted-zones" }, ...(path === "/hosted-zones/create" ? [{ text: "Create hosted zone", href: path }] : [{ text: "example.com", href: "/hosted-zones/preview" }, ...(path.endsWith("/create-record") ? [{ text: "Create record", href: path }] : [])])] : [{ text: "Route 53", href: "/dashboard" }, { text: pageTitle(path), href: path }]}
      ariaLabel="Breadcrumbs"
      onFollow={event => { event.preventDefault(); router.push(event.detail.href); }}
    />
  );
}

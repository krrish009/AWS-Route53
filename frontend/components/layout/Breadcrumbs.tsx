"use client";

import { usePathname, useRouter } from "next/navigation";
import BreadcrumbGroup from "@cloudscape-design/components/breadcrumb-group";
import { pageTitle } from "../../config/navigation";

export default function Breadcrumbs() {
  const path = usePathname();
  const router = useRouter();
  return (
    <BreadcrumbGroup
      items={[{ text: "Route 53", href: "/dashboard" }, { text: pageTitle(path), href: path }]}
      ariaLabel="Breadcrumbs"
      onFollow={event => { event.preventDefault(); router.push(event.detail.href); }}
    />
  );
}

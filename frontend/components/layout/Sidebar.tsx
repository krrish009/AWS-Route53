"use client";

import { usePathname, useRouter } from "next/navigation";
import SideNavigation from "@cloudscape-design/components/side-navigation";

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const activeHref = pathname.startsWith("/hosted-zones/") ? "/hosted-zones" : pathname === "/" ? "/dashboard" : pathname;
  return (
    <SideNavigation
      header={{ href: "/dashboard", text: "Route 53" }}
      activeHref={activeHref}
      onFollow={event => {
        if (!event.detail.external) {
          event.preventDefault();
          router.push(event.detail.href);
        }
      }}
      items={[
        { type: "link", text: "Dashboard", href: "/dashboard" },
        { type: "link", text: "Hosted zones", href: "/hosted-zones" },
        { type: "link", text: "Health checks", href: "/health-checks" },
        { type: "divider" },
        { type: "section", text: "Traffic flow", items: [
          { type: "link", text: "Traffic policies", href: "/traffic-policies" },
          { type: "link", text: "Policy records", href: "/policy-records" },
        ] },
        { type: "section", text: "Domains", items: [{ type: "link", text: "Registered domains", href: "/registered-domains" }, { type: "link", text: "Requests", href: "/domain-requests" }] },
        { type: "section", text: "Resolver", items: [
          { type: "link", text: "Resolver overview", href: "/resolver" },
          { type: "link", text: "VPCs", href: "/resolver/vpcs" },
          { type: "link", text: "Inbound endpoints", href: "/resolver/inbound" },
          { type: "link", text: "Outbound endpoints", href: "/resolver/outbound" },
          { type: "link", text: "Rules", href: "/resolver/rules" },
          { type: "link", text: "Query logging", href: "/resolver/query-logging" },
        ] },
        { type: "link", text: "Profiles", href: "/profiles" },
      ]}
    />
  );
}

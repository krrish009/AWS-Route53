"use client";

import { usePathname, useRouter } from "next/navigation";
import SideNavigation from "@cloudscape-design/components/side-navigation";

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const activeHref = pathname === "/" ? "/dashboard" : "/" + pathname.split("/")[1];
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
        { type: "section", text: "Resolver", items: [
          { type: "link", text: "Resolver overview", href: "/resolver" },
        ] },
        { type: "link", text: "Profiles", href: "/profiles" },
      ]}
    />
  );
}

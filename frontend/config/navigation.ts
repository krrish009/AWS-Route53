export const routes = [
  { text: "Dashboard", href: "/dashboard" },
  { text: "Hosted zones", href: "/hosted-zones" },
  { text: "Health checks", href: "/health-checks" },
  { text: "Traffic policies", href: "/traffic-policies" },
  { text: "Policy records", href: "/policy-records" },
  { text: "Resolver", href: "/resolver" },
  { text: "Profiles", href: "/profiles" },
  { text: "Registered domains", href: "/registered-domains" },
  { text: "Requests", href: "/domain-requests" },
  { text: "VPCs", href: "/resolver/vpcs" },
  { text: "Inbound endpoints", href: "/resolver/inbound" },
  { text: "Outbound endpoints", href: "/resolver/outbound" },
  { text: "Rules", href: "/resolver/rules" },
  { text: "Query logging", href: "/resolver/query-logging" },
] as const;

export function pageTitle(pathname: string): string {
  return [...routes].sort((a,b)=>b.href.length-a.href.length).find(route => pathname === route.href || pathname.startsWith(route.href + "/"))?.text ?? "Route 53";
}

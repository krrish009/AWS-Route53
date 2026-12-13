export const routes = [
  { text: "Dashboard", href: "/dashboard" },
  { text: "Hosted zones", href: "/hosted-zones" },
  { text: "Health checks", href: "/health-checks" },
  { text: "Traffic policies", href: "/traffic-policies" },
  { text: "Policy records", href: "/policy-records" },
  { text: "Resolver", href: "/resolver" },
  { text: "Profiles", href: "/profiles" },
] as const;

export function pageTitle(pathname: string): string {
  return routes.find(route => pathname === route.href || pathname.startsWith(route.href + "/"))?.text ?? "Route 53";
}

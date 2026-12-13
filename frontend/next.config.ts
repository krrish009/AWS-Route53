import type { NextConfig } from "next";
const origin = (process.env.API_ORIGIN ?? "http://127.0.0.1:8000").replace(/\/$/, "");
const config: NextConfig = { ...(process.env.NEXT_STANDALONE === "1" ? { output: "standalone" as const } : {}), async rewrites() { return [{ source: "/api/:path*", destination: origin + "/api/:path*" }]; } };
export default config;

"use client";

import dynamic from "next/dynamic";

// Session verification already gates rendering in AuthProvider. Load the
// view and its styles when the client actually mounts it.
const DashboardView = dynamic(() => import("./DashboardView"), { ssr: false });

export default function Page() {
  return <DashboardView />;
}

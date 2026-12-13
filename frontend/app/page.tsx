"use client";
import { useState } from "react";
import Box from "@cloudscape-design/components/box";
import Button from "@cloudscape-design/components/button";
import Container from "@cloudscape-design/components/container";
import Header from "@cloudscape-design/components/header";
import SpaceBetween from "@cloudscape-design/components/space-between";
import StatusIndicator from "@cloudscape-design/components/status-indicator";

export default function Home() {
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  async function checkApi() {
    setStatus("loading");
    try {
      const response = await fetch("/api/health", { cache: "no-store" });
      if (!response.ok) throw new Error("Health request failed");
      const data = await response.json();
      setStatus(data.status === "ok" ? "success" : "error");
    } catch {
      setStatus("error");
    }
  }
  return <Box padding="l"><SpaceBetween size="l">
    <Header variant="h1" description="Unofficial educational project — no real AWS services.">Route 53</Header>
    <Container header={<Header variant="h2">Development foundation</Header>}>
      <SpaceBetween size="m">
        <Box>Console navigation and DNS workflows are planned for later milestones.</Box>
        <Button onClick={checkApi} loading={status === "loading"}>Check API connection</Button>
        {status === "success" && <StatusIndicator type="success">Backend reachable</StatusIndicator>}
        {status === "error" && <StatusIndicator type="error">Backend unavailable. Check the API server.</StatusIndicator>}
      </SpaceBetween>
    </Container>
  </SpaceBetween></Box>;
}

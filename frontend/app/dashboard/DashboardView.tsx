"use client";

import { useState } from "react";
import Box from "@cloudscape-design/components/box";
import Button from "@cloudscape-design/components/button";
import Container from "@cloudscape-design/components/container";
import ContentLayout from "@cloudscape-design/components/content-layout";
import Header from "@cloudscape-design/components/header";
import Link from "@cloudscape-design/components/link";
import SpaceBetween from "@cloudscape-design/components/space-between";
import StatusIndicator from "@cloudscape-design/components/status-indicator";

export default function Dashboard() {
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");

  async function checkApi() {
    setStatus("loading");
    try {
      const response = await fetch("/api/health", { cache: "no-store" });
      if (!response.ok) throw new Error("Health request failed");
      const data = await response.json();
      setStatus(data.status === "ok" ? "success" : "error");
    } catch { setStatus("error"); }
  }

  return (
    <ContentLayout header={<Header variant="h1" description="Domain Name System (DNS) management">Route 53</Header>}>
      <div className="dashboard-columns">
        <SpaceBetween size="l">
          <Container header={<Header variant="h2">DNS management</Header>}>
            <SpaceBetween size="m">
              <Box>Manage DNS records for your domains using hosted zones.</Box>
              <Link href="/hosted-zones">Hosted zones</Link>
              <span className="console-primary"><Button variant="primary" href="/hosted-zones/create">Create hosted zone</Button></span>
            </SpaceBetween>
          </Container>
          <Container header={<Header variant="h2">Domains</Header>}><SpaceBetween size="s"><Link href="/registered-domains">Registered domains</Link><Link href="/domain-requests">Requests</Link></SpaceBetween></Container>
          <Container header={<Header variant="h2">Traffic management</Header>}>
            <SpaceBetween size="m">
              <Link href="/health-checks">Health checks</Link>
              <Link href="/traffic-policies">Traffic policies</Link>
              <Link href="/policy-records">Policy records</Link>
            </SpaceBetween>
          </Container>
          <Container header={<Header variant="h2">Route 53 Resolver</Header>}>
            <SpaceBetween size="m"><Link href="/resolver">Resolver</Link><Link href="/profiles">Profiles</Link></SpaceBetween>
          </Container>
        </SpaceBetween>
        <SpaceBetween size="l">
          <Container header={<Header variant="h2">Resources</Header>}>
            <SpaceBetween size="m">
              <Link external href="https://docs.aws.amazon.com/Route53/latest/DeveloperGuide/Welcome.html">Developer guide</Link>
              <Box color="text-body-secondary">This project does not connect to AWS.</Box>
            </SpaceBetween>
          </Container>
          <Container header={<Header variant="h2">Demo environment</Header>}>
            <SpaceBetween size="m">
              <Button onClick={checkApi} loading={status === "loading"}>Check API connection</Button>
              {status === "success" && <StatusIndicator type="success">Backend reachable</StatusIndicator>}
              {status === "error" && <StatusIndicator type="error">Backend unavailable</StatusIndicator>}
            </SpaceBetween>
          </Container>
        </SpaceBetween>
      </div>
    </ContentLayout>
  );
}

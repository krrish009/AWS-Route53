"use client";

import { useState } from "react";
import Alert from "@cloudscape-design/components/alert";
import Button from "@cloudscape-design/components/button";
import Checkbox from "@cloudscape-design/components/checkbox";
import Container from "@cloudscape-design/components/container";
import FormField from "@cloudscape-design/components/form-field";
import Header from "@cloudscape-design/components/header";
import Input from "@cloudscape-design/components/input";
import SpaceBetween from "@cloudscape-design/components/space-between";
import { useAuth } from "../../components/auth/AuthProvider";

export default function LoginPage() {
  const { signIn } = useAuth();
  const [remember, setRemember] = useState(false);
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit() {
    setBusy(true);
    setError("");
    try { await signIn(remember); }
    catch (err) { setError(err instanceof Error ? err.message : "Could not sign in"); }
    finally { setBusy(false); }
  }

  return <main className="demo-login">
    <div className="demo-login-inner">
      <SpaceBetween size="l">
        <div className="demo-login-brand"><h1>Route 53</h1><p>Unofficial educational console</p></div>
        <Alert type="info" header="Demo only">Use the pre-filled public demo identity. This application does not accept real AWS credentials. All demo visitors share the same workspace.</Alert>
        <Container header={<Header variant="h2">Sign in to the demo</Header>}>
          <form onSubmit={event => { event.preventDefault(); if (!busy) void submit(); }}>
            <SpaceBetween size="l">
              {error && <Alert type="error">{error}</Alert>}
              <FormField label="Demo account ID"><Input name="demo-account-id" value="123456789012" readOnly ariaLabel="Demo account ID"/></FormField>
              <FormField label="Demo user name"><Input name="demo-username" value="demo-user" readOnly ariaLabel="Demo user name"/></FormField>
              <FormField label="Public demo password"><Input name="demo-password" value="Route53Demo@123" readOnly type={visible ? "text" : "password"} ariaLabel="Public demo password"/></FormField>
              <Checkbox checked={visible} onChange={({ detail }) => setVisible(detail.checked)}>Show demo password</Checkbox>
              <Checkbox checked={remember} onChange={({ detail }) => setRemember(detail.checked)}>Keep me signed in for 7 days</Checkbox>
              <span className="console-primary"><Button variant="primary" formAction="submit" loading={busy}>Sign in to demo</Button></span>
            </SpaceBetween>
          </form>
        </Container>
        <p className="demo-login-note">No AWS account, billing or real DNS services are connected.</p>
      </SpaceBetween>
    </div>
  </main>;
}

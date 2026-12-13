"use client";
import { useState } from "react";
import Alert from "@cloudscape-design/components/alert";
import Button from "@cloudscape-design/components/button";
import Container from "@cloudscape-design/components/container";
import ContentLayout from "@cloudscape-design/components/content-layout";
import FormField from "@cloudscape-design/components/form-field";
import Header from "@cloudscape-design/components/header";
import Input from "@cloudscape-design/components/input";
import RadioGroup from "@cloudscape-design/components/radio-group";
import SpaceBetween from "@cloudscape-design/components/space-between";
import Textarea from "@cloudscape-design/components/textarea";
export default function CreateZone() {
  const [domain,setDomain]=useState(""),[description,setDescription]=useState(""),[type,setType]=useState("public");
  return <ContentLayout header={<Header variant="h1">Create hosted zone</Header>}>
    <SpaceBetween size="l">
      <Alert type="info">Form preview. Saving is not enabled yet.</Alert>
      <Container header={<Header variant="h2">Hosted zone configuration</Header>}>
        <SpaceBetween size="l">
          <FormField label="Domain name" description="Enter the domain name you want to manage."><Input value={domain} placeholder="example.com" onChange={({detail})=>setDomain(detail.value)}/></FormField>
          <FormField label="Description — optional"><Textarea value={description} onChange={({detail})=>setDescription(detail.value)}/></FormField>
          <FormField label="Type"><RadioGroup value={type} onChange={({detail})=>setType(detail.value)} items={[{value:"public",label:"Public hosted zone",description:"Routes traffic on the internet."},{value:"private",label:"Private hosted zone",description:"Routes traffic within associated VPCs."}]}/></FormField>
        </SpaceBetween>
      </Container>
      <SpaceBetween direction="horizontal" size="xs"><Button href="/hosted-zones">Cancel</Button><Button variant="primary" disabled>Create hosted zone</Button></SpaceBetween>
    </SpaceBetween>
  </ContentLayout>;
}

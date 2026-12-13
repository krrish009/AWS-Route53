"use client";
import { useState } from "react";
import Alert from "@cloudscape-design/components/alert";
import Button from "@cloudscape-design/components/button";
import Container from "@cloudscape-design/components/container";
import ContentLayout from "@cloudscape-design/components/content-layout";
import FormField from "@cloudscape-design/components/form-field";
import Header from "@cloudscape-design/components/header";
import Input from "@cloudscape-design/components/input";
import Select from "@cloudscape-design/components/select";
import SpaceBetween from "@cloudscape-design/components/space-between";
import Textarea from "@cloudscape-design/components/textarea";
const types=["A","AAAA","CNAME","TXT","MX","NS","PTR","SRV","CAA"].map(value=>({label:value,value}));
export default function CreateRecord() {
  const [name,setName]=useState(""),[value,setValue]=useState(""),[ttl,setTtl]=useState("300"),[type,setType]=useState(types[0]);
  return <ContentLayout header={<Header variant="h1">Create record</Header>}>
    <SpaceBetween size="l"><Alert type="info">Quick create preview. Saving is not enabled yet.</Alert>
      <Container header={<Header variant="h2">Quick create record</Header>}><SpaceBetween size="l">
        <FormField label="Record name" description="Leave blank for the zone apex."><Input value={name} placeholder="www" onChange={({detail})=>setName(detail.value)}/></FormField>
        <FormField label="Record type"><Select selectedOption={type} options={types} onChange={({detail})=>setType(types.find(t=>t.value===detail.selectedOption.value)??types[0])}/></FormField>
        <FormField label="Value" description="Enter one value per line."><Textarea value={value} onChange={({detail})=>setValue(detail.value)}/></FormField>
        <FormField label="TTL (seconds)"><Input type="number" value={ttl} onChange={({detail})=>setTtl(detail.value)}/></FormField>
        <FormField label="Routing policy"><Input value="Simple routing" readOnly/></FormField>
      </SpaceBetween></Container>
      <SpaceBetween direction="horizontal" size="xs"><Button href="/hosted-zones/preview">Cancel</Button><Button variant="primary" disabled>Create records</Button></SpaceBetween>
    </SpaceBetween>
  </ContentLayout>;
}

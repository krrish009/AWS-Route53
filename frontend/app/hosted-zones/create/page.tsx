"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Alert from "@cloudscape-design/components/alert";
import Box from "@cloudscape-design/components/box";
import Button from "@cloudscape-design/components/button";
import Container from "@cloudscape-design/components/container";
import ContentLayout from "@cloudscape-design/components/content-layout";
import FormField from "@cloudscape-design/components/form-field";
import Header from "@cloudscape-design/components/header";
import Input from "@cloudscape-design/components/input";
import RadioGroup from "@cloudscape-design/components/radio-group";
import SpaceBetween from "@cloudscape-design/components/space-between";
import Textarea from "@cloudscape-design/components/textarea";
import { createZone, setZoneNotice, zoneHref, type ZoneType } from "../../../lib/zones";

export default function CreateZone() {
  const router=useRouter();
  const [domain,setDomain]=useState(""),[description,setDescription]=useState(""),[type,setType]=useState<ZoneType>("public");
  const [busy,setBusy]=useState(false),[error,setError]=useState(""),[attempted,setAttempted]=useState(false);
  const domainError=!domain.trim()?"Enter a domain name":domain.trim().length>254?"Domain name is too long":"";
  const descriptionError=description.length>256?"Description must be 256 characters or fewer":"";
  async function submit(){
    if(busy)return;
    setAttempted(true);setError("");
    if(domainError||descriptionError)return;
    setBusy(true);
    try{
      const zone=await createZone({domain_name:domain.trim(),description,zone_type:type});
      setZoneNotice("Successfully created hosted zone "+zone.domain_name);
      router.push(zoneHref(zone.id));
    }catch(err){setError(err instanceof Error?err.message:"Could not create hosted zone");}
    finally{setBusy(false);}
  }
  return <ContentLayout header={<Header variant="h1">Create hosted zone</Header>}>
    <form onSubmit={event=>{event.preventDefault();void submit();}}>
      <SpaceBetween size="l">
        {error&&<Alert type="error" header="Could not create hosted zone">{error}</Alert>}
        <Container header={<Header variant="h2">Hosted zone configuration</Header>}>
          <SpaceBetween size="l">
            <FormField label="Domain name" description="Enter the domain name you want to manage." errorText={attempted?domainError:undefined}>
              <Input name="domain-name" value={domain} placeholder="example.com" disabled={busy} onChange={({detail})=>setDomain(detail.value)}/>
            </FormField>
            <FormField label="Description — optional" constraintText="Maximum 256 characters." errorText={descriptionError||undefined}>
              <Textarea name="zone-description" value={description} disabled={busy} onChange={({detail})=>setDescription(detail.value)}/>
            </FormField>
            <FormField label="Type"><RadioGroup value={type} onChange={({detail})=>setType(detail.value as ZoneType)} items={[
              {value:"public",label:"Public hosted zone",description:"Routes traffic on the internet."},
              {value:"private",label:"Private hosted zone",description:"Routes traffic within associated VPCs."},
            ]}/></FormField>
            {type==="private"&&<Alert type="info">VPC associations are simulated in this demo. No AWS resources are created.</Alert>}
          </SpaceBetween>
        </Container>
        <Box float="right"><SpaceBetween direction="horizontal" size="xs">
          <Button href="/hosted-zones" disabled={busy}>Cancel</Button>
          <span className="console-primary"><Button variant="primary" formAction="submit" loading={busy}>Create hosted zone</Button></span>
        </SpaceBetween></Box>
      </SpaceBetween>
    </form>
  </ContentLayout>;
}

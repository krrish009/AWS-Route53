"use client";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Alert from "@cloudscape-design/components/alert";
import Box from "@cloudscape-design/components/box";
import Button from "@cloudscape-design/components/button";
import ColumnLayout from "@cloudscape-design/components/column-layout";
import ExpandableSection from "@cloudscape-design/components/expandable-section";
import Flashbar from "@cloudscape-design/components/flashbar";
import Header from "@cloudscape-design/components/header";
import SpaceBetween from "@cloudscape-design/components/space-between";
import Spinner from "@cloudscape-design/components/spinner";
import Tabs from "@cloudscape-design/components/tabs";
import ZoneDialog from "../../../components/zones/ZoneDialog";
import RecordTable from "../../../components/records/RecordTable";
import { getZone, setZoneNotice, takeZoneNotice, zoneTypeLabel, type Zone } from "../../../lib/zones";

export default function ZoneDetails(){
  const {id}=useParams<{id:string}>();
  const router=useRouter();
  const [zone,setZone]=useState<Zone|null>(null),[loading,setLoading]=useState(true),[error,setError]=useState("");
  const [notice,setNotice]=useState(""),[revision,setRevision]=useState(0),[dialog,setDialog]=useState<"edit"|"delete"|null>(null);
  useEffect(()=>{const message=takeZoneNotice();if(message)setNotice(message);},[]);
  useEffect(()=>{
    const controller=new AbortController();setLoading(true);setError("");setZone(null);
    getZone(id,controller.signal).then(z=>{if(!controller.signal.aborted)setZone(z);})
      .catch(err=>{if(!controller.signal.aborted)setError(err instanceof Error?err.message:"Could not load hosted zone");})
      .finally(()=>{if(!controller.signal.aborted)setLoading(false);});
    return ()=>controller.abort();
  },[id,revision]);
  async function refreshCount(){
    try{
      const updated=await getZone(id);
      setZone(current=>current?.id===updated.id?{...current,record_count:updated.record_count}:current);
    }catch{/* The next refresh will retry. */}
  }
  if(loading)return <Box padding="l" textAlign="center"><Spinner/> Loading hosted zone…</Box>;
  if(error||!zone)return <Alert type="error" header="Hosted zone unavailable" action={<Button onClick={()=>setRevision(n=>n+1)}>Retry</Button>}>{error||"Hosted zone not found"} <Button variant="link" href="/hosted-zones">Return to hosted zones</Button></Alert>;
  return <SpaceBetween size="m">
    {notice&&<Flashbar items={[{type:"success",content:notice,dismissible:true,onDismiss:()=>setNotice("")}]}/>}
    <Header variant="h1" actions={<SpaceBetween direction="horizontal" size="xs">
      <Button onClick={()=>setDialog("delete")}>Delete hosted zone</Button><Button onClick={()=>setDialog("edit")}>Edit hosted zone</Button>
    </SpaceBetween>}>{zone.domain_name}</Header>
    <ExpandableSection variant="container" headerText="Hosted zone details" defaultExpanded>
      <ColumnLayout columns={3} variant="text-grid">
        {[["Hosted zone ID",zone.id],["Type",zoneTypeLabel(zone.zone_type)+" hosted zone"],["Record count",String(zone.record_count)],["Domain name",zone.domain_name],["Description",zone.description||"—"],["Created by","Route 53"]].map(([label,value])=>
          <SpaceBetween size="xs" key={label}><Box variant="awsui-key-label">{label}</Box><Box>{value}</Box></SpaceBetween>)}
      </ColumnLayout>
    </ExpandableSection>
    <Tabs tabs={[
      {id:"records",label:"Records ("+zone.record_count+")",content:<RecordTable key={zone.id} zone={zone} onChanged={()=>void refreshCount()}/>},
      {id:"dnssec",label:"DNSSEC signing",content:<Box padding="m">Coming soon</Box>},
      {id:"tags",label:"Hosted zone tags",content:<Box padding="m">Coming soon</Box>}
    ]}/>
    {dialog&&<ZoneDialog key={zone.id+dialog} zone={zone} action={dialog} onClose={()=>setDialog(null)}
      onSaved={updated=>{setZone(updated);setDialog(null);setNotice("Updated hosted zone "+updated.domain_name);}}
      onDeleted={()=>{setDialog(null);setZoneNotice("Deleted hosted zone "+zone.domain_name);router.push("/hosted-zones");}}/>}
  </SpaceBetween>;
}

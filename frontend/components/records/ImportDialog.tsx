"use client";
import { useState } from "react";
import Alert from "@cloudscape-design/components/alert";
import Box from "@cloudscape-design/components/box";
import Button from "@cloudscape-design/components/button";
import FormField from "@cloudscape-design/components/form-field";
import Modal from "@cloudscape-design/components/modal";
import SpaceBetween from "@cloudscape-design/components/space-between";
import Textarea from "@cloudscape-design/components/textarea";
import { importZone } from "../../lib/records";

export default function ImportDialog({zoneId,domain,onClose,onImported}:{zoneId:string;domain:string;onClose:()=>void;onImported:(message:string)=>void}){
  const [text,setText]=useState(""),[error,setError]=useState(""),[busy,setBusy]=useState(false);
  async function read(file?:File){
    if(!file)return;
    setError("");
    if(file.size>262144){setError("File must be 256 KiB or smaller");return;}
    try{setText(await file.text());}catch{setError("Could not read file");}
  }
  async function submit(){
    if(busy||!text.trim())return;
    setBusy(true);setError("");
    try{const result=await importZone(zoneId,text);onImported("Imported "+result.created+" record sets; skipped "+result.skipped_defaults+" default sets.");}
    catch(err){setError(err instanceof Error?err.message:"Import failed");}
    finally{setBusy(false);}
  }
  return <Modal visible size="large" header="Import BIND zone file" onDismiss={()=>{if(!busy)onClose();}}
    footer={<Box float="right"><SpaceBetween direction="horizontal" size="xs"><Button disabled={busy} onClick={onClose}>Cancel</Button><Button variant="primary" loading={busy} disabled={!text.trim()||text.length>262144} onClick={()=>void submit()}>Import records</Button></SpaceBetween></Box>}>
    <SpaceBetween size="m">
      <Alert type="info">Import creates new records in {domain}. Existing default NS/SOA records are skipped. Conflicts reject the entire batch. Only the nine supported record types are imported; use $TTL and fully qualified targets.</Alert>
      {error&&<Alert type="error">{error}</Alert>}
      <FormField controlId="bind-zone-file" label="Upload zone file"><input id="bind-zone-file" name="bind-zone-file" aria-label="Upload BIND zone file" type="file" accept=".zone,.txt,.bind,text/plain" disabled={busy} onChange={e=>void read(e.target.files?.[0])}/></FormField>
      <FormField label="Zone file contents" constraintText="Maximum 256 KiB and 500 record sets."><Textarea name="bind-zone-contents" value={text} rows={10} disabled={busy} placeholder={"$TTL 300\nwww IN A 192.0.2.1"} onChange={({detail})=>setText(detail.value)}/></FormField>
    </SpaceBetween>
  </Modal>;
}

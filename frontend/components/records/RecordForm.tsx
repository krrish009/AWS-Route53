"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Alert from "@cloudscape-design/components/alert";
import Box from "@cloudscape-design/components/box";
import Button from "@cloudscape-design/components/button";
import Container from "@cloudscape-design/components/container";
import ContentLayout from "@cloudscape-design/components/content-layout";
import FormField from "@cloudscape-design/components/form-field";
import Header from "@cloudscape-design/components/header";
import Input from "@cloudscape-design/components/input";
import Select from "@cloudscape-design/components/select";
import SpaceBetween from "@cloudscape-design/components/space-between";
import Spinner from "@cloudscape-design/components/spinner";
import Textarea from "@cloudscape-design/components/textarea";
import { createRecord, getRecord, recordExamples, recordTypes, updateRecord, type DnsRecord, type RecordType } from "../../lib/records";
import { getZone, setZoneNotice, zoneHref, type Zone } from "../../lib/zones";

const options=recordTypes.map(t=>({value:t,label:t+" – "+recordExamples[t].label}));
const ttlOptions=[60,300,900,3600,86400];
function Editor({zone,record}:{zone:Zone;record?:DnsRecord}){
  const router=useRouter();
  const [name,setName]=useState(record?.name??"");
  const [type,setType]=useState<RecordType>(record&&record.record_type!=="SOA"?record.record_type:"A");
  const [values,setValues]=useState(record?.values.join("\n")??"");
  const [ttl,setTtl]=useState(String(record?.ttl??300));
  const [busy,setBusy]=useState(false),[error,setError]=useState(""),[attempted,setAttempted]=useState(false);
  const lines=values.split(/\r?\n/).map(v=>v.trim()).filter(Boolean);
  const nameError=name.trim().length>254?"Record name is too long":"";
  const valueError=!lines.length?"Enter at least one value":lines.length>100?"Enter at most 100 values":lines.some(v=>v.length>4096)?"Each value must be at most 4096 characters":type==="CNAME"&&lines.length!==1?"CNAME requires exactly one value":"";
  const ttlError=!/^\d+$/.test(ttl)||!Number.isSafeInteger(Number(ttl))||Number(ttl)>2147483647?"Enter an integer from 0 to 2147483647":"";
  const editing=Boolean(record);
  async function submit(){
    if(busy)return;
    setAttempted(true);setError("");
    if(nameError||valueError||ttlError)return;
    setBusy(true);
    try{
      const body={name:name.trim(),record_type:type,values:lines,ttl:Number(ttl)};
      const saved=record?await updateRecord(zone.id,record.id,body):await createRecord(zone.id,body);
      setZoneNotice((editing?"Updated ":"Created ")+saved.record_type+" record "+saved.name);
      router.push(zoneHref(zone.id));
    }catch(err){setError(err instanceof Error?err.message:"Could not save record");}
    finally{setBusy(false);}
  }
  return <ContentLayout header={<Header variant="h1" description={"Hosted zone: "+zone.domain_name}>{editing?"Edit record":"Create record"}</Header>}>
    <form onSubmit={event=>{event.preventDefault();void submit();}}>
      <SpaceBetween size="l">
        {error&&<Alert type="error" header="Could not save record">{error}</Alert>}
        <Container header={<Header variant="h2">Record configuration</Header>}>
          <SpaceBetween size="l">
            <FormField label="Record name" description={"Leave blank or enter @ for "+zone.domain_name+". Enter a relative name or a name inside this zone."} errorText={attempted?nameError:undefined}>
              <Input name="record-name" value={name} placeholder="www" disabled={busy} onChange={({detail})=>setName(detail.value)}/>
            </FormField>
            <FormField label="Record type">
              <Select options={options} selectedOption={options.find(o=>o.value===type)??options[0]} disabled={busy} onChange={({detail})=>setType(detail.selectedOption.value as RecordType)}/>
            </FormField>
            <FormField label="Value" description={recordExamples[type].hint} constraintText="Enter one value per line. DNS values are validated by the backend." errorText={attempted?valueError:undefined}>
              <Textarea name="record-values" value={values} placeholder={recordExamples[type].example} rows={5} disabled={busy} onChange={({detail})=>setValues(detail.value)}/>
            </FormField>
            <FormField controlId="record-ttl" label="TTL (seconds)" description="Time to live for DNS responses." errorText={attempted?ttlError:undefined}>
              <SpaceBetween size="xs"><Input name="record-ttl" controlId="record-ttl" value={ttl} type="number" disabled={busy} onChange={({detail})=>setTtl(detail.value)}/>
                <SpaceBetween direction="horizontal" size="xs">{ttlOptions.map(n=><Button key={n} disabled={busy} onClick={()=>setTtl(String(n))}>{n}s</Button>)}</SpaceBetween>
              </SpaceBetween>
            </FormField>
            <ColumnPolicy/>
          </SpaceBetween>
        </Container>
        <Box float="right"><SpaceBetween direction="horizontal" size="xs">
          <Button href={zoneHref(zone.id)} disabled={busy}>Cancel</Button>
          <span className="console-primary"><Button variant="primary" formAction="submit" loading={busy}>{editing?"Save changes":"Create record"}</Button></span>
        </SpaceBetween></Box>
      </SpaceBetween>
    </form>
  </ContentLayout>;
}
function ColumnPolicy(){return <SpaceBetween size="s"><FormField label="Routing policy"><Box>Simple routing</Box></FormField><FormField label="Alias"><Box>No — alias targets are not available in this demo.</Box></FormField></SpaceBetween>;}

export default function RecordForm({zoneId,recordId}:{zoneId:string;recordId?:string}){
  const [data,setData]=useState<{zone:Zone;record?:DnsRecord}|null>(null);
  const [loading,setLoading]=useState(true),[error,setError]=useState(""),[revision,setRevision]=useState(0);
  useEffect(()=>{
    const controller=new AbortController();setLoading(true);setError("");setData(null);
    Promise.all([getZone(zoneId,controller.signal),recordId?getRecord(zoneId,recordId,controller.signal):Promise.resolve(undefined)])
      .then(([zone,record])=>{if(!controller.signal.aborted)setData({zone,record});})
      .catch(err=>{if(!controller.signal.aborted)setError(err instanceof Error?err.message:"Could not load record");})
      .finally(()=>{if(!controller.signal.aborted)setLoading(false);});
    return ()=>controller.abort();
  },[zoneId,recordId,revision]);
  if(loading)return <Box textAlign="center" padding="l"><Spinner/> Loading configuration…</Box>;
  if(error||!data)return <Alert type="error" action={<Button onClick={()=>setRevision(n=>n+1)}>Retry</Button>}>{error||"Configuration unavailable"} <Button variant="link" href={zoneHref(zoneId)}>Back to hosted zone</Button></Alert>;
  if(data.record?.protected||data.record?.record_type==="SOA")return <Alert type="warning">Default apex records cannot be edited. <Button variant="link" href={zoneHref(zoneId)}>Back to hosted zone</Button></Alert>;
  return <Editor key={zoneId+":"+(recordId??"new")} zone={data.zone} record={data.record}/>;
}

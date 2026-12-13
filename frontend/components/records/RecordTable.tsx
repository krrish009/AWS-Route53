"use client";
import { useEffect, useState } from "react";
import Alert from "@cloudscape-design/components/alert";
import Box from "@cloudscape-design/components/box";
import Button from "@cloudscape-design/components/button";
import ColumnLayout from "@cloudscape-design/components/column-layout";
import ExpandableSection from "@cloudscape-design/components/expandable-section";
import Flashbar from "@cloudscape-design/components/flashbar";
import Header from "@cloudscape-design/components/header";
import Modal from "@cloudscape-design/components/modal";
import Pagination from "@cloudscape-design/components/pagination";
import Select from "@cloudscape-design/components/select";
import SpaceBetween from "@cloudscape-design/components/space-between";
import Table from "@cloudscape-design/components/table";
import TextFilter from "@cloudscape-design/components/text-filter";
import type { TableProps } from "@cloudscape-design/components/table";
import { createRecordHref, deleteRecord, editRecordHref, listRecords, recordTypes, type DnsRecord, type RecordSort } from "../../lib/records";
import type { Zone } from "../../lib/zones";

const columns: TableProps.ColumnDefinition<DnsRecord>[] = [
  {id:"name",header:"Record name",sortingField:"name",cell:r=>r.name},
  {id:"record_type",header:"Type",sortingField:"record_type",cell:r=>r.record_type},
  {id:"policy",header:"Routing policy",cell:()=>"Simple"},
  {id:"alias",header:"Alias",cell:()=>"No"},
  {id:"values",header:"Value/Route traffic to",cell:r=><div className="dns-values">{r.values.map((v,i)=><div key={i}>{v}</div>)}</div>},
  {id:"ttl",header:"TTL (seconds)",sortingField:"ttl",cell:r=>r.ttl},
];
const types=[{label:"All types",value:""},...[...recordTypes,"SOA"].map(t=>({label:t,value:t}))];
const sizes=[10,20,50,100].map(n=>({label:n+" per page",value:String(n)}));

export default function RecordTable({zone,onChanged}:{zone:Zone;onChanged:()=>void}){
  const [query,setQuery]=useState(""),[type,setType]=useState(""),[page,setPage]=useState(1),[pageSize,setPageSize]=useState(20);
  const [sort,setSort]=useState<RecordSort>("name"),[descending,setDescending]=useState(false);
  const [items,setItems]=useState<DnsRecord[]>([]),[total,setTotal]=useState(0),[selected,setSelected]=useState<DnsRecord[]>([]);
  const [loading,setLoading]=useState(true),[error,setError]=useState(""),[notice,setNotice]=useState("");
  const [revision,setRevision]=useState(0),[confirm,setConfirm]=useState<DnsRecord|null>(null),[busy,setBusy]=useState(false),[deleteError,setDeleteError]=useState("");
  useEffect(()=>{
    const controller=new AbortController();
    setLoading(true);setError("");setSelected([]);
    const timer=setTimeout(()=>{
      listRecords(zone.id,{search:query,type,page,pageSize,sort,descending},controller.signal).then(result=>{
        if(controller.signal.aborted)return;
        const last=Math.max(1,Math.ceil(result.total/pageSize));
        if(page>last){setPage(last);return;}
        setItems(result.items);setTotal(result.total);
      }).catch(err=>{if(!controller.signal.aborted){setItems([]);setTotal(0);setError(err instanceof Error?err.message:"Could not load records");}})
      .finally(()=>{if(!controller.signal.aborted)setLoading(false);});
    },180);
    return ()=>{clearTimeout(timer);controller.abort();};
  },[zone.id,query,type,page,pageSize,sort,descending,revision]);

  const record=selected[0];
  function refresh(){setRevision(n=>n+1);onChanged();}
  async function remove(){
    if(!confirm||busy)return;
    setBusy(true);setDeleteError("");
    try{await deleteRecord(zone.id,confirm.id);setNotice("Deleted "+confirm.record_type+" record "+confirm.name);setConfirm(null);setSelected([]);refresh();}
    catch(err){setDeleteError(err instanceof Error?err.message:"Could not delete record");}
    finally{setBusy(false);}
  }

  return <SpaceBetween size="m">
    {notice&&<Flashbar items={[{type:"success",content:notice,dismissible:true,onDismiss:()=>setNotice("")}]}/>}
    {error&&<Alert type="error" action={<Button onClick={refresh}>Retry</Button>}>{error}</Alert>}
    <Table<DnsRecord> items={items} loading={loading} loadingText="Loading records" trackBy="id" selectionType="single"
      selectedItems={selected} onSelectionChange={({detail})=>setSelected(detail.selectedItems)}
      ariaLabels={{selectionGroupLabel:"DNS records",itemSelectionLabel:(_,item)=>"Select "+item.name+" "+item.record_type}}
      header={<Header variant="h2" counter={"("+total+")"} actions={<SpaceBetween direction="horizontal" size="xs">
        <Button iconName="refresh" ariaLabel="Refresh DNS records" onClick={refresh}/>
        <Button href={record?editRecordHref(zone.id,record.id):undefined} disabled={!record||record.protected||loading}>Edit record</Button>
        <Button disabled={!record||record.protected||loading} onClick={()=>{setDeleteError("");setConfirm(record);}}>Delete record</Button>
        <Button disabled>Import zone file</Button>
        <span className="console-primary"><Button variant="primary" href={createRecordHref(zone.id)}>Create record</Button></span>
      </SpaceBetween>}>Records</Header>}
      filter={<SpaceBetween direction="horizontal" size="xs">
        <TextFilter filteringText={query} filteringPlaceholder="Filter records by property or value" filteringAriaLabel="Filter records" onChange={({detail})=>{setQuery(detail.filteringText);setPage(1);}}/>
        <Select ariaLabel="Record type" options={types} selectedOption={types.find(t=>t.value===type)??types[0]} onChange={({detail})=>{setType(detail.selectedOption.value??"");setPage(1);}}/>
      </SpaceBetween>}
      preferences={<Select ariaLabel="Records per page" options={sizes} selectedOption={sizes.find(s=>s.value===String(pageSize))??sizes[1]} onChange={({detail})=>{setPageSize(Number(detail.selectedOption.value??20));setPage(1);}}/>}
      pagination={<Pagination currentPageIndex={page} pagesCount={Math.max(page,Math.ceil(total/pageSize),1)} onChange={({detail})=>setPage(detail.currentPageIndex)}/>}
      columnDefinitions={columns} sortingColumn={columns.find(c=>c.sortingField===sort)} sortingDescending={descending}
      onSortingChange={({detail})=>{if(detail.sortingColumn.sortingField){setSort(detail.sortingColumn.sortingField as RecordSort);setDescending(detail.isDescending??false);setPage(1);}}}
      empty={<Box textAlign="center" padding="l"><SpaceBetween size="s"><Box variant="strong">{query||type?"No matching records":"No records"}</Box>{query||type?<Button onClick={()=>{setQuery("");setType("");setPage(1);}}>Clear filters</Button>:<Button href={createRecordHref(zone.id)}>Create record</Button>}</SpaceBetween></Box>}
    />
    {record&&!loading&&<ExpandableSection variant="container" headerText="Record details" defaultExpanded>
      <SpaceBetween size="m">
        {record.protected&&<Alert type="info">This default apex record is protected from changes.</Alert>}
        <ColumnLayout columns={3} variant="text-grid">
          {[["Record name",record.name],["Record type",record.record_type],["Routing policy","Simple"],["Alias","No"],["TTL (seconds)",String(record.ttl)],["Record ID",record.id]].map(([label,value])=>
            <SpaceBetween key={label} size="xs"><Box variant="awsui-key-label">{label}</Box><Box>{value}</Box></SpaceBetween>)}
        </ColumnLayout>
        <Box variant="awsui-key-label">Value/Route traffic to</Box><div className="dns-values">{record.values.map((v,i)=><div key={i}>{v}</div>)}</div>
        <Button href={editRecordHref(zone.id,record.id)} disabled={record.protected}>Edit record</Button>
      </SpaceBetween>
    </ExpandableSection>}
    {confirm&&<Modal visible header="Delete record" onDismiss={()=>{if(!busy)setConfirm(null);}}
      footer={<Box float="right"><SpaceBetween direction="horizontal" size="xs"><Button disabled={busy} onClick={()=>setConfirm(null)}>Cancel</Button><Button variant="primary" loading={busy} onClick={()=>void remove()}>Delete record</Button></SpaceBetween></Box>}>
      <SpaceBetween size="m">
        {deleteError&&<Alert type="error">{deleteError}</Alert>}
        <Alert type="warning">This operation permanently deletes the selected record from this demo hosted zone.</Alert>
        <Box><strong>{confirm.name}</strong> ({confirm.record_type})</Box>
      </SpaceBetween>
    </Modal>}
  </SpaceBetween>;
}

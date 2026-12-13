"use client";
import { useEffect, useState } from "react";
import Alert from "@cloudscape-design/components/alert";
import Box from "@cloudscape-design/components/box";
import Button from "@cloudscape-design/components/button";
import Flashbar from "@cloudscape-design/components/flashbar";
import Header from "@cloudscape-design/components/header";
import Link from "@cloudscape-design/components/link";
import Pagination from "@cloudscape-design/components/pagination";
import Select from "@cloudscape-design/components/select";
import SpaceBetween from "@cloudscape-design/components/space-between";
import Table from "@cloudscape-design/components/table";
import TextFilter from "@cloudscape-design/components/text-filter";
import type { TableProps } from "@cloudscape-design/components/table";
import ZoneDialog from "../../components/zones/ZoneDialog";
import { listZones, takeZoneNotice, zoneHref, zoneTypeLabel, type Zone, type ZoneSort } from "../../lib/zones";

const columns: TableProps.ColumnDefinition<Zone>[] = [
  { id:"domain_name", header:"Domain name", sortingField:"domain_name", cell:z=><Link href={zoneHref(z.id)}>{z.domain_name}</Link> },
  { id:"zone_type", header:"Type", sortingField:"zone_type", cell:z=>zoneTypeLabel(z.zone_type) },
  { id:"created_by", header:"Created by", cell:()=>"Route 53" },
  { id:"record_count", header:"Record count", sortingField:"record_count", cell:z=>z.record_count },
  { id:"description", header:"Description", sortingField:"description", cell:z=>z.description || "—" },
  { id:"id", header:"Hosted zone ID", sortingField:"id", cell:z=>z.id },
];
const types = [{label:"All types",value:""},{label:"Public",value:"public"},{label:"Private",value:"private"}];
const sizes = [10,20,50,100].map(n=>({label:n+" per page",value:String(n)}));
export default function HostedZones() {
  const [query,setQuery]=useState(""),[type,setType]=useState(""),[page,setPage]=useState(1),[pageSize,setPageSize]=useState(20);
  const [sort,setSort]=useState<ZoneSort>("domain_name"),[descending,setDescending]=useState(false);
  const [items,setItems]=useState<Zone[]>([]),[total,setTotal]=useState(0),[selected,setSelected]=useState<Zone[]>([]);
  const [loading,setLoading]=useState(true),[error,setError]=useState(""),[notice,setNotice]=useState("");
  const [revision,setRevision]=useState(0),[dialog,setDialog]=useState<"edit"|"delete"|null>(null);
  useEffect(()=>{const message=takeZoneNotice();if(message)setNotice(message);},[]);
  useEffect(()=>{
    const controller=new AbortController();
    setLoading(true);setError("");setSelected([]);
    const timer=setTimeout(()=>{
      listZones({search:query,type,page,pageSize,sort,descending},controller.signal).then(result=>{
        if(controller.signal.aborted)return;
        const last=Math.max(1,Math.ceil(result.total/pageSize));
        if(page>last){setPage(last);return;}
        setItems(result.items);setTotal(result.total);
      }).catch(err=>{if(!controller.signal.aborted){setItems([]);setTotal(0);setError(err instanceof Error?err.message:"Could not load hosted zones");}})
      .finally(()=>{if(!controller.signal.aborted)setLoading(false);});
    },180);
    return ()=>{clearTimeout(timer);controller.abort();};
  },[query,type,page,pageSize,sort,descending,revision]);
  const zone=selected[0];
  function refresh(message: string){setDialog(null);setSelected([]);setNotice(message);setRevision(n=>n+1);}
  return <SpaceBetween size="m">
    {notice&&<Flashbar items={[{type:"success",content:notice,dismissible:true,onDismiss:()=>setNotice("")}]}/>}
    {error&&<Alert type="error" action={<Button onClick={()=>setRevision(n=>n+1)}>Retry</Button>}>{error}</Alert>}
    <Table<Zone> items={items} loading={loading} loadingText="Loading hosted zones" trackBy="id" selectionType="single"
      selectedItems={selected} onSelectionChange={({detail})=>setSelected(detail.selectedItems)}
      ariaLabels={{selectionGroupLabel:"Hosted zones",itemSelectionLabel:(_,item)=>"Select "+item.domain_name}}
      header={<Header variant="h1" counter={"("+total+")"} actions={<div className="console-action-row">
        <Button iconName="refresh" ariaLabel="Refresh hosted zones" onClick={()=>setRevision(n=>n+1)}/>
        <Button href={zone?zoneHref(zone.id):undefined} disabled={!zone||loading}>View details</Button>
        <Button disabled={!zone||loading} onClick={()=>setDialog("edit")}>Edit</Button>
        <Button disabled={!zone||loading} onClick={()=>setDialog("delete")}>Delete</Button>
        <span className="console-primary"><Button variant="primary" href="/hosted-zones/create">Create hosted zone</Button></span>
      </div>}>Hosted zones</Header>}
      filter={<SpaceBetween direction="horizontal" size="xs">
        <TextFilter controlId="hosted-zone-search" filteringText={query} filteringPlaceholder="Find hosted zones" filteringAriaLabel="Filter hosted zones" onChange={({detail})=>{setQuery(detail.filteringText.slice(0,254));setPage(1);}}/>
        <Select ariaLabel="Hosted zone type" selectedOption={types.find(t=>t.value===type)??types[0]} options={types} onChange={({detail})=>{setType(detail.selectedOption.value??"");setPage(1);}}/>
      </SpaceBetween>}
      pagination={<Pagination currentPageIndex={page} pagesCount={Math.max(page,Math.ceil(total/pageSize),1)} onChange={({detail})=>setPage(detail.currentPageIndex)}/>}
      preferences={<Select ariaLabel="Page size" selectedOption={sizes.find(s=>s.value===String(pageSize))??sizes[1]} options={sizes} onChange={({detail})=>{setPageSize(Number(detail.selectedOption.value??20));setPage(1);}}/>}
      columnDefinitions={columns} sortingColumn={columns.find(c=>c.sortingField===sort)} sortingDescending={descending}
      onSortingChange={({detail})=>{if(detail.sortingColumn.sortingField){setSort(detail.sortingColumn.sortingField as ZoneSort);setDescending(detail.isDescending??false);setPage(1);}}}
      empty={<Box textAlign="center" padding="l"><SpaceBetween size="s">
        <Box variant="strong">{query||type?"No matching hosted zones":"No hosted zones"}</Box>
        {query||type?<Button onClick={()=>{setQuery("");setType("");setPage(1);}}>Clear filters</Button>:<Button href="/hosted-zones/create">Create hosted zone</Button>}
      </SpaceBetween></Box>}/>
    {dialog&&zone&&<ZoneDialog key={zone.id+dialog} zone={zone} action={dialog} onClose={()=>setDialog(null)} onSaved={z=>refresh("Updated hosted zone "+z.domain_name)} onDeleted={()=>{setPage(1);refresh("Deleted hosted zone "+zone.domain_name);}}/>}
  </SpaceBetween>;
}

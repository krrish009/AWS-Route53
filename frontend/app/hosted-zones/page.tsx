"use client";
import { useState } from "react";
import Alert from "@cloudscape-design/components/alert";
import Box from "@cloudscape-design/components/box";
import Button from "@cloudscape-design/components/button";
import Header from "@cloudscape-design/components/header";
import Link from "@cloudscape-design/components/link";
import Pagination from "@cloudscape-design/components/pagination";
import SpaceBetween from "@cloudscape-design/components/space-between";
import Table from "@cloudscape-design/components/table";
import TextFilter from "@cloudscape-design/components/text-filter";
type Zone={id:string;name:string;type:string;createdBy:string;count:number;description:string};
const sample:Zone={id:"DEMO-ZONE",name:"example.com",type:"Public",createdBy:"Route 53",count:2,description:"Illustrative hosted zone"};
export default function HostedZones() {
  const [query,setQuery]=useState("");
  const [selected,setSelected]=useState<Zone[]>([]);
  const items=[sample].filter(z=>Object.values(z).join(" ").toLowerCase().includes(query.toLowerCase()));
  return <SpaceBetween size="m">
    <Alert type="info">Preview data only. Resource changes will be enabled after API integration.</Alert>
    <Table<Zone> items={items} trackBy="id" selectionType="single" selectedItems={selected} onSelectionChange={({detail})=>setSelected(detail.selectedItems)}
      ariaLabels={{selectionGroupLabel:"Hosted zones",itemSelectionLabel:(_,item)=>"Select "+item.name}}
      header={<Header variant="h1" counter="(1)" actions={<SpaceBetween direction="horizontal" size="xs">
        <Button href="/hosted-zones/preview" disabled={!selected.length}>View details</Button><Button disabled>Edit</Button><Button disabled>Delete</Button>
        <span className="console-primary"><Button variant="primary" href="/hosted-zones/create">Create hosted zone</Button></span>
      </SpaceBetween>}>Hosted zones</Header>}
      filter={<TextFilter filteringText={query} filteringPlaceholder="Find hosted zones" filteringAriaLabel="Filter hosted zones" onChange={({detail})=>{setQuery(detail.filteringText);setSelected([]);}} />}
      pagination={<Pagination currentPageIndex={1} pagesCount={1}/>}
      columnDefinitions={[
        {id:"name",header:"Domain name",cell:z=><Link href="/hosted-zones/preview">{z.name}</Link>},
        {id:"type",header:"Type",cell:z=>z.type},{id:"createdBy",header:"Created by",cell:z=>z.createdBy},
        {id:"count",header:"Record count",cell:z=>z.count},{id:"description",header:"Description",cell:z=>z.description},{id:"id",header:"Hosted zone ID",cell:z=>z.id}]}
      empty={<Box textAlign="center" padding="l"><SpaceBetween size="s"><Box variant="strong">No matching hosted zones</Box><Button onClick={()=>setQuery("")}>Clear filter</Button></SpaceBetween></Box>}
    />
  </SpaceBetween>;
}

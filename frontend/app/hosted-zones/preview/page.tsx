"use client";
import { useState } from "react";
import Alert from "@cloudscape-design/components/alert";
import Box from "@cloudscape-design/components/box";
import Button from "@cloudscape-design/components/button";
import ColumnLayout from "@cloudscape-design/components/column-layout";
import ExpandableSection from "@cloudscape-design/components/expandable-section";
import Header from "@cloudscape-design/components/header";
import Pagination from "@cloudscape-design/components/pagination";
import SpaceBetween from "@cloudscape-design/components/space-between";
import Table from "@cloudscape-design/components/table";
import Tabs from "@cloudscape-design/components/tabs";
import TextFilter from "@cloudscape-design/components/text-filter";
type Row={id:string;name:string;type:string;value:string;ttl:number};
const records:Row[]=[{id:"ns",name:"example.com",type:"NS",value:"ns1.example.net.",ttl:172800},{id:"soa",name:"example.com",type:"SOA",value:"ns1.example.net. hostmaster.example.com. 1 7200 900 1209600 86400",ttl:900}];
export default function Preview() {
  const [query,setQuery]=useState(""),[selected,setSelected]=useState<Row[]>([]);
  const items=records.filter(r=>Object.values(r).join(" ").toLowerCase().includes(query.toLowerCase()));
  return <SpaceBetween size="m">
    <Header variant="h1" actions={<SpaceBetween direction="horizontal" size="xs"><Button disabled>Delete hosted zone</Button><Button disabled>Edit hosted zone</Button></SpaceBetween>}>example.com</Header>
    <Alert type="info">Illustrative DNS records only. No changes are persisted.</Alert>
    <ExpandableSection variant="container" headerText="Hosted zone details" defaultExpanded>
      <ColumnLayout columns={3} variant="text-grid">
        { [["Hosted zone ID","DEMO-ZONE"],["Type","Public hosted zone"],["Record count","2"]].map(([label,value])=><SpaceBetween key={label} size="xs"><Box variant="awsui-key-label">{label}</Box><Box>{value}</Box></SpaceBetween>) }
      </ColumnLayout>
    </ExpandableSection>
    <Tabs tabs={[{id:"records",label:"Records (2)",content:<SpaceBetween size="m"><Table<Row> items={items} trackBy="id" selectionType="multi" selectedItems={selected} onSelectionChange={({detail})=>setSelected(detail.selectedItems)}
      ariaLabels={{selectionGroupLabel:"Records",itemSelectionLabel:(_,item)=>"Select "+item.name+" "+item.type}}
      header={<Header variant="h2" counter="(2)" actions={<SpaceBetween direction="horizontal" size="xs"><Button disabled>Delete record</Button><Button disabled>Import zone file</Button><span className="console-primary"><Button variant="primary" href="/hosted-zones/preview/create-record">Create record</Button></span></SpaceBetween>}>Records</Header>}
      filter={<TextFilter filteringText={query} filteringPlaceholder="Filter records by property or value" filteringAriaLabel="Filter records" onChange={({detail})=>{setQuery(detail.filteringText);setSelected([]);}}/>}
      pagination={<Pagination currentPageIndex={1} pagesCount={1}/>}
      columnDefinitions={[{id:"name",header:"Record name",cell:r=>r.name},{id:"type",header:"Type",cell:r=>r.type},{id:"policy",header:"Routing policy",cell:()=>"Simple"},{id:"alias",header:"Alias",cell:()=>"No"},{id:"value",header:"Value/Route traffic to",cell:r=>r.value},{id:"ttl",header:"TTL (seconds)",cell:r=>r.ttl}]}
      empty={<Box textAlign="center">No matching records</Box>}/>
      {selected.length===1&&<ExpandableSection variant="container" headerText="Record details" defaultExpanded><SpaceBetween size="s"><Box variant="awsui-key-label">{selected[0].name} ({selected[0].type})</Box><Box>{selected[0].value}</Box><Button disabled>Edit record</Button></SpaceBetween></ExpandableSection>}
      </SpaceBetween>},{id:"dnssec",label:"DNSSEC signing",content:<Box padding="m">Coming soon</Box>},{id:"tags",label:"Hosted zone tags",content:<Box padding="m">Coming soon</Box>}]}/>
  </SpaceBetween>;
}

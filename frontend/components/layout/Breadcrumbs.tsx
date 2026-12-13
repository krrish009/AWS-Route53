"use client";
import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import BreadcrumbGroup from "@cloudscape-design/components/breadcrumb-group";
import { pageTitle } from "../../config/navigation";
import { getZone, zoneHref } from "../../lib/zones";

export default function Breadcrumbs(){
  const path=usePathname(),router=useRouter();
  const segments=path.split("/").filter(Boolean);
  const id=segments[0]==="hosted-zones"&&segments[1]!=="create"?segments[1]:undefined;
  const [resolved,setResolved]=useState<{id:string;name:string}|null>(null);
  useEffect(()=>{
    if(!id)return;
    const controller=new AbortController();
    getZone(id,controller.signal).then(zone=>{if(!controller.signal.aborted)setResolved({id,name:zone.domain_name});}).catch(()=>{});
    return ()=>controller.abort();
  },[id]);
  const items=[{text:"Route 53",href:"/dashboard"}];
  if(segments[0]==="hosted-zones"){
    items.push({text:"Hosted zones",href:"/hosted-zones"});
    if(segments[1]==="create")items.push({text:"Create hosted zone",href:path});
    else if(id){
      items.push({text:resolved?.id===id?resolved.name:"Hosted zone details",href:zoneHref(id)});
      if(segments[2]==="create-record")items.push({text:"Create record",href:path});
      else if(segments[2]==="records"&&segments[4]==="edit")items.push({text:"Edit record",href:path});
    }
  }else items.push({text:pageTitle(path),href:path});
  return <BreadcrumbGroup items={items} ariaLabel="Breadcrumbs" onFollow={event=>{event.preventDefault();router.push(event.detail.href);}}/>;
}

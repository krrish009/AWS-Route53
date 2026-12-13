import { api } from "./api";
import { zoneHref, zonePath } from "./zones";

export const recordTypes = ["A", "AAAA", "CNAME", "TXT", "MX", "NS", "PTR", "SRV", "CAA"] as const;
export type RecordType = typeof recordTypes[number];
export type DnsRecord = {
  id: string; zone_id: string; name: string; record_type: RecordType | "SOA";
  values: string[]; ttl: number; protected: boolean; created_at: string; updated_at: string;
};
export type RecordInput = { name: string; record_type: RecordType; values: string[]; ttl: number };
export type RecordPage = { items: DnsRecord[]; total: number; page: number; page_size: number };
export type RecordSort = "name" | "record_type" | "ttl" | "created_at";
export const recordsPath = (zoneId: string) => zonePath(zoneId) + "/records";
export const createRecordHref = (zoneId: string) => zoneHref(zoneId) + "/create-record";
export const editRecordHref = (zoneId: string, recordId: string) => zoneHref(zoneId) + "/records/" + encodeURIComponent(recordId) + "/edit";

export function listRecords(zoneId: string, params: { search: string; type: string; page: number; pageSize: number; sort: RecordSort; descending: boolean }, signal?: AbortSignal) {
  const query = new URLSearchParams({ search: params.search, page: String(params.page), page_size: String(params.pageSize), sort_by: params.sort, sort_order: params.descending ? "desc" : "asc" });
  if (params.type) query.set("record_type", params.type);
  return api<RecordPage>(recordsPath(zoneId) + "?" + query, { signal });
}
const recordPath = (zoneId: string, id: string) => recordsPath(zoneId) + "/" + encodeURIComponent(id);
export const getRecord = (zoneId: string, id: string, signal?: AbortSignal) => api<DnsRecord>(recordPath(zoneId,id), { signal });
export const createRecord = (zoneId: string, body: RecordInput) => api<DnsRecord>(recordsPath(zoneId), { method: "POST", body: JSON.stringify(body) });
export const updateRecord = (zoneId: string, id: string, body: RecordInput) => api<DnsRecord>(recordPath(zoneId,id), { method: "PATCH", body: JSON.stringify(body) });
export const deleteRecord = (zoneId: string, id: string) => api<void>(recordPath(zoneId,id), { method: "DELETE" });
export const recordExamples: Record<RecordType, { label: string; example: string; hint: string }> = {
  A: { label:"IPv4 address", example:"192.0.2.1", hint:"Enter an IPv4 address per line." },
  AAAA: { label:"IPv6 address", example:"2001:db8::1", hint:"Enter an IPv6 address per line." },
  CNAME: { label:"Canonical name", example:"target.example.net.", hint:"Enter one DNS target. CNAME is not allowed at the zone apex." },
  TXT: { label:"Text", example:'"verification=demo"', hint:"Use quoted DNS text or simple unquoted text." },
  MX: { label:"Mail exchange", example:"10 mail.example.net.", hint:"Enter priority followed by mail server." },
  NS: { label:"Name server", example:"ns1.example.net.", hint:"Enter a name server. The default apex NS record is protected." },
  PTR: { label:"Pointer", example:"host.example.net.", hint:"Enter a fully qualified DNS target." },
  SRV: { label:"Service locator", example:"0 5 443 service.example.net.", hint:"Enter priority, weight, port and target. Use a name such as _sip._tcp." },
  CAA: { label:"Certification authority authorization", example:'0 issue "letsencrypt.org"', hint:"Enter flags, property tag and quoted value." },
};

const toolsPath=(zoneId:string)=>zonePath(zoneId)+"/record-tools";
export const importZone=(zoneId:string,text:string)=>api<{created:number;skipped_defaults:number}>(toolsPath(zoneId)+"/import",{method:"POST",body:JSON.stringify({text})});
export const bulkDeleteRecords=(zoneId:string,ids:string[])=>api<{deleted:number}>(toolsPath(zoneId)+"/bulk-delete",{method:"POST",body:JSON.stringify({ids})});
export const exportZone=(zoneId:string,format:"json"|"bind")=>api<{filename:string;content:string}>(toolsPath(zoneId)+"/export?format="+format);
export function downloadExport(filename:string,content:string,format:"json"|"bind"){
  const url=URL.createObjectURL(new Blob([content],{type:format==="json"?"application/json":"text/plain"}));
  const anchor=document.createElement("a");anchor.href=url;anchor.download=filename;document.body.appendChild(anchor);anchor.click();anchor.remove();
  window.setTimeout(()=>URL.revokeObjectURL(url),1000);
}

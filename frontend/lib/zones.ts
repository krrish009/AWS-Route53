import { api } from "./api";

export type ZoneType = "public" | "private";
export type Zone = {
  id: string; domain_name: string; zone_type: ZoneType; description: string;
  record_count: number; created_at: string; updated_at: string;
};
export type ZonePage = { items: Zone[]; total: number; page: number; page_size: number };
export type ZoneSort = "domain_name" | "zone_type" | "created_at" | "record_count" | "description" | "id";
export const zonePath = (id: string) => "/zones/" + encodeURIComponent(id);
export const zoneHref = (id: string) => "/hosted-zones/" + encodeURIComponent(id);
export function listZones(params: { search: string; type: string; page: number; pageSize: number; sort: ZoneSort; descending: boolean }, signal?: AbortSignal) {
  const query = new URLSearchParams({ search: params.search, page: String(params.page), page_size: String(params.pageSize), sort_by: params.sort, sort_order: params.descending ? "desc" : "asc" });
  if (params.type) query.set("zone_type", params.type);
  return api<ZonePage>("/zones?" + query, { signal });
}
export const getZone = (id: string, signal?: AbortSignal) => api<Zone>(zonePath(id), { signal });
export const createZone = (body: { domain_name: string; zone_type: ZoneType; description: string }) => api<Zone>("/zones", { method: "POST", body: JSON.stringify(body) });
export const updateZone = (id: string, description: string) => api<Zone>(zonePath(id), { method: "PATCH", body: JSON.stringify({ description }) });
export const deleteZone = (id: string) => api<void>(zonePath(id), { method: "DELETE" });
export const zoneTypeLabel = (type: ZoneType) => type === "public" ? "Public" : "Private";

export function setZoneNotice(message: string) {
  try { sessionStorage.setItem("route53-zone-notice", message); } catch { /* Storage can be unavailable. */ }
}
export function takeZoneNotice(): string {
  try { const message = sessionStorage.getItem("route53-zone-notice") ?? ""; sessionStorage.removeItem("route53-zone-notice"); return message; } catch { return ""; }
}

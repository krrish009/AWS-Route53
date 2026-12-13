import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

const base = (process.env.SMOKE_ORIGIN ?? "http://localhost:3000").replace(/\/$/, "");
let cookie = "";
let zoneId;
const domain = "smoke-" + randomUUID().slice(0, 12) + ".example.com";

async function request(path, status, method = "GET", body) {
  const headers = {};
  if (cookie) headers.cookie = cookie;
  if (body !== undefined) headers["content-type"] = "application/json";
  const response = await fetch(base + "/api" + path, {
    method, headers, body: body === undefined ? undefined : JSON.stringify(body),
    redirect: "manual", signal: AbortSignal.timeout(15000),
  });
  const text = await response.text();
  assert.equal(response.status, status, method + " " + path + ": " + text);
  const setCookie = response.headers.get("set-cookie");
  if (setCookie) cookie = setCookie.split(";")[0];
  return text ? JSON.parse(text) : undefined;
}

try {
  assert.equal((await request("/health", 200)).status, "ok");
  await request("/zones", 401);
  const user = await request("/auth/login", 200, "POST", {
    account_id: "123456789012", username: "demo-user", password: "Route53Demo@123",
  });
  assert.ok(cookie.startsWith("route53_demo_session="));
  assert.equal((await request("/auth/me", 200)).id, user.id);
  const zone = await request("/zones", 201, "POST", { domain_name: domain, zone_type: "public" });
  zoneId = zone.id;
  const path = "/zones/" + zoneId;
  assert.equal(zone.record_count, 2);
  assert.equal((await request("/zones?search=" + domain, 200)).total, 1);
  assert.equal((await request(path, 200, "PATCH", { description: "Smoke test" })).description, "Smoke test");
  const record = await request(path + "/records", 201, "POST", {
    name: "www", record_type: "A", values: ["192.0.2.1"], ttl: 300,
  });
  assert.equal((await request(path + "/records/" + record.id, 200, "PATCH", { ttl: 60 })).ttl, 60);
  assert.equal((await request(path + "/record-tools/import", 201, "POST", {
    text: "$TTL 300\n@ IN TXT \"smoke-test\"\n",
  })).created, 1);
  const data = await request(path + "/record-tools/export?format=json", 200);
  assert.equal(JSON.parse(data.content).records.length, 4);
  const bind = await request(path + "/record-tools/export?format=bind", 200);
  assert.ok(bind.content.includes(domain));
  await request(path, 409, "DELETE");
  const list = await request(path + "/records", 200);
  const ids = list.items.filter(item => !item.protected).map(item => item.id);
  assert.equal((await request(path + "/record-tools/bulk-delete", 200, "POST", { ids })).deleted, 2);
  await request(path, 204, "DELETE");
  zoneId = undefined;
  await request("/auth/logout", 204, "POST");
  await request("/auth/me", 401);
  console.log("PASS: proxy, authentication, zone CRUD, record CRUD, import, export, bulk delete and logout");
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  if (zoneId) {
    try {
      const path = "/zones/" + zoneId;
      const list = await request(path + "/records", 200);
      const ids = list.items.filter(item => !item.protected).map(item => item.id);
      if (ids.length) await request(path + "/record-tools/bulk-delete", 200, "POST", { ids });
      await request(path, 204, "DELETE");
    } catch (error) { console.error("Smoke test cleanup failed for zone " + zoneId, error); }
  }
  if (cookie && cookie !== "route53_demo_session=") {
    try { await request("/auth/logout", 204, "POST"); } catch {}
  }
}

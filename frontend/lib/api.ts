export class ApiError extends Error {
  constructor(public readonly status: number, message: string) {
    super(message);
    this.name = "ApiError";
  }
}

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body) headers.set("Content-Type", "application/json");
  const response = await fetch("/api" + path, { ...init, headers, cache: "no-store", credentials: "same-origin" });
  if (!response.ok) {
    const data = await response.json().catch(() => null);
    const detail = data?.detail;
    const message = typeof detail === "string" ? detail : Array.isArray(detail)
      ? detail.map((item: { loc?: (string | number)[]; msg?: string }) => [item.loc?.filter(part=>part!=="body").join("."), item.msg].filter(Boolean).join(": ")).join("; ")
      : "Request failed (" + response.status + ")";
    if (response.status === 401 && path !== "/auth/login" && path.split("?")[0] !== "/auth/me" && typeof window !== "undefined") window.dispatchEvent(new Event("route53-session-expired"));
    throw new ApiError(response.status, message);
  }
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

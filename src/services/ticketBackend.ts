import type { Ticket } from "@/types/civic";
const url = import.meta.env.VITE_SUPABASE_URL?.replace(/\/$/, "");
const key = import.meta.env.VITE_SUPABASE_ANON_KEY;
export const explicitDemo = new URLSearchParams(window.location.search).get("demo") === "1";
export const databaseEnabled = !explicitDemo && Boolean(url || key);
let tickets: Ticket[] = [];
let revision = 0;
export const getRemoteTickets = () => tickets;
export function setRemoteTickets(next: Ticket[]) {
  if (JSON.stringify(next) === JSON.stringify(tickets)) return;
  tickets = next;
  revision++;
  window.dispatchEvent(new Event("tickets-updated"));
}
export async function databaseRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  if (!url || !key) throw new Error("Both Supabase environment variables are required.");
  const response = await fetch(url + "/rest/v1/" + path, {
    ...options, signal: options.signal ?? AbortSignal.timeout(20000),
    headers: { apikey: key, "Content-Type": "application/json", ...options.headers },
    cache: "no-store",
  });
  if (!response.ok) {
    const detail = await response.json().catch(() => ({}));
    throw new Error(detail.message || "Database request failed (" + response.status + ").");
  }
  return response.json() as Promise<T>;
}
export async function refreshRemoteTickets() {
  if (!databaseEnabled) return;
  const startedAt = revision;
  const all: Ticket[] = [];
  for (let offset = 0; ; offset += 500) {
    const page = await databaseRequest<Ticket[]>(
      "tickets?select=*,history:ticket_history(ticket_id,old_status,new_status,changed_by,note,changed_at)&order=created_at.desc,ticket_id&offset=" + offset + "&limit=500");
    for (const ticket of page) {
      ticket.ticket_location = { type: "Point", coordinates: [ticket.lng, ticket.lat] };
      ticket.history.sort((a, b) => a.changed_at.localeCompare(b.changed_at));
    }
    all.push(...page);
    if (page.length < 500) break;
  }
  if (revision === startedAt) setRemoteTickets(all);
}

import Link from "next/link";
import { redirect } from "next/navigation";
import { createAuthClient } from "../../lib/auth";
import { formatDate, formatPhone } from "../../lib/format";
import { logout, markResolved, updateStatus } from "./actions";
import { connection } from "next/server";

const STATUSES = ["new", "contacted", "booked", "closed"];

export default async function DashboardPage() {
  await connection();
  const supabase = await createAuthClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth?.claims) redirect("/login"); // second check, in case the proxy is ever misconfigured

  // No business_id filters on purpose: RLS only returns this owner's rows.
  const [{ data: business }, { data: leads }, { data: followups }] = await Promise.all([
    supabase.from("businesses").select("name").maybeSingle(),
    supabase.from("leads")
      .select("id, name, phone, address, service, notes, status, created_at, conversation_id")
      .order("created_at", { ascending: false }),
    supabase.from("conversations")
      .select("id, followup_reason, created_at")
      .eq("needs_followup", true)
      .order("created_at", { ascending: false }),
  ]);

  return (
    <main className="mx-auto max-w-3xl space-y-8 p-4">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">{business?.name ?? "Dashboard"}</h1>
          <p className="text-sm text-gray-500">{leads?.length ?? 0} leads</p>
        </div>
        <form action={logout}>
          <button className="text-sm text-blue-600 underline">Log out</button>
        </form>
      </header>

      <section>
        <h2 className="mb-3 text-lg font-semibold">Leads</h2>
        {!leads?.length ? (
          <p className="text-gray-500">No leads yet.</p>
        ) : (
          <ul className="space-y-3">
            {leads.map((lead) => (
              <li key={lead.id} className="space-y-1 rounded-lg border p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-medium">{lead.name}</p>
                    <a href={`tel:${lead.phone}`} className="text-blue-600">{formatPhone(lead.phone)}</a>
                  </div>
                  <form action={updateStatus} className="flex gap-2">
                    <input type="hidden" name="id" value={lead.id} />
                    <select name="status" defaultValue={lead.status} aria-label={`Status for ${lead.name}`}
                      className="rounded border px-2 py-1 text-base">
                      {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                    <button className="rounded bg-blue-600 px-3 py-1 text-sm text-white">Save</button>
                  </form>
                </div>
                {lead.service && <p className="text-sm">Service: {lead.service}</p>}
                {lead.address && <p className="text-sm">Address: {lead.address}</p>}
                {lead.notes && <p className="text-sm text-gray-600">Notes: {lead.notes}</p>}
                <p className="text-xs text-gray-400">{formatDate(lead.created_at)}</p>
                {lead.conversation_id && (
                  <Link href={`/dashboard/conversations/${lead.conversation_id}`} className="text-sm text-blue-600">
                    View chat →
                  </Link>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h2 className="mb-3 text-lg font-semibold">Needs follow-up</h2>
        {!followups?.length ? (
          <p className="text-gray-500">Nothing flagged.</p>
        ) : (
          <ul className="space-y-2">
            {followups.map((c) => (
              <li key={c.id} className="space-y-2 rounded-lg border p-3">
                <p>{c.followup_reason}</p>
                <div className="flex items-center justify-between gap-3">
                  <Link href={`/dashboard/conversations/${c.id}`} className="text-sm text-blue-600">
                    View chat →
                  </Link>
                  <form action={markResolved}>
                    <input type="hidden" name="id" value={c.id} />
                    <button className="rounded border px-3 py-1 text-sm">Mark resolved</button>
                  </form>
                </div>
                <p className="text-xs text-gray-400">{formatDate(c.created_at)}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
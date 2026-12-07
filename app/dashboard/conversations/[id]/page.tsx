import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createAuthClient } from "../../../../lib/auth";
import { formatDate, formatPhone } from "../../../../lib/format";
import { markResolved } from "../../actions";
import { connection } from "next/server";

export default async function TranscriptPage({ params }: PageProps<"/dashboard/conversations/[id]">) {
  await connection();
  const { id } = await params;
  const supabase = await createAuthClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth?.claims) redirect("/login");

  // RLS returns nothing for another owner's conversation, so it 404s like a missing one
  const { data: convo } = await supabase
    .from("conversations")
    .select("id, created_at, needs_followup, followup_reason")
    .eq("id", id)
    .maybeSingle();
  if (!convo) notFound();

  const [{ data: messages }, { data: lead }] = await Promise.all([
    supabase.from("messages").select("id, role, content").eq("conversation_id", id).order("id"),
    supabase.from("leads").select("name, phone").eq("conversation_id", id).maybeSingle(),
  ]);

  return (
    <main className="mx-auto max-w-2xl space-y-6 p-4">
      <Link href="/dashboard" className="text-sm text-blue-600">← Back to dashboard</Link>

      <header className="space-y-1">
        <h1 className="text-xl font-semibold">
          {lead ? `Chat with ${lead.name}` : "Chat transcript"}
        </h1>
        {lead && <a href={`tel:${lead.phone}`} className="text-blue-600">{formatPhone(lead.phone)}</a>}
        <p className="text-xs text-gray-400">{formatDate(convo.created_at)}</p>
      </header>

      {convo.needs_followup && (
        <div className="flex items-center justify-between gap-3 rounded-lg border border-amber-300 bg-amber-50 p-3">
          <p className="text-sm">Needs follow-up: {convo.followup_reason}</p>
          <form action={markResolved}>
            <input type="hidden" name="id" value={convo.id} />
            <button className="rounded border bg-white px-3 py-1 text-sm">Mark resolved</button>
          </form>
        </div>
      )}

      <ul className="space-y-3">
        {(messages ?? []).map((m) => (
          <li key={m.id} className={m.role === "user" ? "flex justify-end" : "flex justify-start"}>
            <p className={`max-w-[80%] whitespace-pre-wrap rounded-2xl px-4 py-2 ${
              m.role === "user" ? "bg-blue-600 text-white" : "bg-gray-100 text-gray-900"
            }`}>
              {m.content}
            </p>
          </li>
        ))}
      </ul>
    </main>
  );
}
"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createAuthClient } from "../../lib/auth";

const STATUSES = new Set(["new", "contacted", "booked", "closed"]);

export async function updateStatus(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "");
  if (!STATUSES.has(status)) return;

  const supabase = await createAuthClient();
  // RLS decides whether this owner may touch this lead; the grant limits it to status.
  const { error } = await supabase.from("leads").update({ status }).eq("id", id);
  if (error) console.error("Lead status update failed", error.message);
  revalidatePath("/dashboard");
}

export async function logout() {
  const supabase = await createAuthClient();
  await supabase.auth.signOut();
  redirect("/login");
}

export async function markResolved(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const supabase = await createAuthClient();
  const { error } = await supabase.from("conversations").update({ needs_followup: false }).eq("id", id);
  if (error) console.error("Mark resolved failed", error.message);
  revalidatePath("/dashboard");
  revalidatePath(`/dashboard/conversations/${id}`);
}
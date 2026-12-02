import "server-only";
import { supabase } from "./supabase";

export type LeadInput = { name: string; phone: string; address?: string; service?: string; notes?: string };
type SavedLead = { id: string; name: string; phone: string; address: string | null; service: string | null; notes: string | null };
type SaveResult = { ok: true; created: boolean; lead: SavedLead } | { ok: false; error: string };

const COLUMNS = "id, name, phone, address, service, notes";

export async function saveLead(businessId: string, conversationId: string, input: LeadInput): Promise<SaveResult> {
  const name = input.name?.trim();
  const digits = (input.phone ?? "").replace(/\D/g, "");
  const phone = digits.length === 11 && digits.startsWith("1") ? digits.slice(1) : digits;
  const address = input.address?.trim() || null;
  const service = input.service?.trim() || null;
  const notes = input.notes?.trim() || null;

  // Already have a lead for this conversation? Add the new details to it instead of making a duplicate.
  const { data: existing } = await supabase
    .from("leads")
    .select(COLUMNS)
    .eq("conversation_id", conversationId)
    .maybeSingle();

  if (existing) {
    const { data, error } = await supabase
      .from("leads")
      .update({
        address: existing.address ?? address,
        service: existing.service ?? service,
        notes: [existing.notes, notes].filter(Boolean).join("; ") || null,
      })
      .eq("id", existing.id)
      .select(COLUMNS)
      .single();
    if (error || !data) {
      console.error("updateLead failed:", error);
      return { ok: false, error: "Could not update the lead due to a system error." };
    }
    return { ok: true, created: false, lead: data as SavedLead };
  }

  if (!name) return { ok: false, error: "Missing the customer's name. Ask for it before saving." };
  if (phone.length !== 10) {
    return { ok: false, error: "Phone number must be a 10-digit US number. Ask the customer to confirm it." };
  }

  const { data, error } = await supabase
    .from("leads")
    .insert({ business_id: businessId, conversation_id: conversationId, name, phone, address, service, notes })
    .select(COLUMNS)
    .single();
  if (error || !data) {
    console.error("saveLead failed:", error);
    return { ok: false, error: "Could not save the lead due to a system error." };
  }
  return { ok: true, created: true, lead: data as SavedLead };
}
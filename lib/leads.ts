import "server-only";
import { supabase } from "./supabase";
import { conversationHasLead } from "./conversations";

export type LeadInput = {
  name: string;
  phone: string;
  address?: string;
  service?: string;
  notes?: string;
};

type SavedLead = { id: string; name: string; phone: string; address: string | null; service: string | null; notes: string | null };
type SaveResult = { ok: true; lead: SavedLead } | { ok: false; error: string };

export async function saveLead(businessId: string, conversationId: string, input: LeadInput): Promise<SaveResult> {
  const name = input.name?.trim();
  const digits = (input.phone ?? "").replace(/\D/g, "");
  const phone = digits.length === 11 && digits.startsWith("1") ? digits.slice(1) : digits;

  if (!name) {
    return { ok: false, error: "Missing the customer's name. Ask for it before saving." };
  }
  if (phone.length !== 10) {
    return { ok: false, error: "Phone number must be a 10-digit US number. Ask the customer to confirm it." };
  }
  if (await conversationHasLead(conversationId)) {
    return {
      ok: false,
      error: "A lead was already saved for this conversation. Tell the customer the owner already has their details.",
    };
  }

  const { data, error } = await supabase
    .from("leads")
    .insert({
      business_id: businessId,
      conversation_id: conversationId,
      name,
      phone,
      address: input.address?.trim() || null,
      service: input.service?.trim() || null,
      notes: input.notes?.trim() || null,
    })
    .select("id, name, phone, address, service, notes")
    .single();

  if (error || !data) {
    console.error("saveLead failed:", error);
    return { ok: false, error: "Could not save the lead due to a system error." };
  }
  return { ok: true, lead: data as SavedLead };
}
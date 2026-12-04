import "server-only";
import { Resend } from "resend";
import { supabase } from "./supabase";

// Created on first use, so importing this file never crashes without a key
let resend: Resend | null = null;
function getResend(): Resend | null {
  if (!process.env.RESEND_API_KEY) return null;
  resend ??= new Resend(process.env.RESEND_API_KEY);
  return resend;
}

export async function getOwnerEmail(businessId: string): Promise<string | null> {
  const { data, error } = await supabase
    .from("businesses")
    .select("owner_email")
    .eq("id", businessId)
    .single();
  if (error) {
    console.error("getOwnerEmail failed:", error);
    return null;
  }
  return data?.owner_email ?? null;
}

function formatPhone(digits: string) {
  return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
}

export async function sendLeadAlert(
  to: string,
  businessName: string,
  lead: { name: string; phone: string; address: string | null; service: string | null; notes: string | null }
): Promise<boolean> {
  const client = getResend();
    if (!client) {
      console.error("RESEND_API_KEY not set; skipping lead alert");
      return false;
    }
  const { error } = await client.emails.send({
    from: "FrontDesk AI <onboarding@resend.dev>",
    to,
    subject: `New lead: ${lead.name}, ${lead.service ?? "service request"}`,
    text: [
      `New lead for ${businessName}`,
      "",
      `Name: ${lead.name}`,
      `Phone: ${formatPhone(lead.phone)}`,
      `Location: ${lead.address ?? "not given"}`,
      `Service: ${lead.service ?? "not given"}`,
      `Notes: ${lead.notes ?? "none"}`,
      "",
      "Sent by your FrontDesk AI assistant.",
    ].join("\n"),
  });

  if (error) {
    console.error("sendLeadAlert failed:", error);
    return false;
  }
  return true;
}
import "server-only";
import { Resend } from "resend";
import { supabase } from "./supabase";

const resend = new Resend(process.env.RESEND_API_KEY);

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
  const { error } = await resend.emails.send({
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
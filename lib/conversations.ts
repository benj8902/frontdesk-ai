import "server-only";
import { supabase } from "./supabase";

export type StoredMessage = { role: "user" | "assistant"; content: string };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Returns an existing conversation for this business, or starts a new one. */
export async function getOrCreateConversation(businessId: string, conversationId?: string): Promise<string> {
  if (conversationId && UUID.test(conversationId)) {
    const { data } = await supabase
      .from("conversations")
      .select("id")
      .eq("id", conversationId)
      .eq("business_id", businessId)
      .maybeSingle();
    if (data) return data.id;
  }

  const { data, error } = await supabase
    .from("conversations")
    .insert({ business_id: businessId })
    .select("id")
    .single();
  if (error || !data) throw new Error(`Could not create conversation: ${error?.message}`);
  return data.id;
}

export async function loadHistory(conversationId: string): Promise<StoredMessage[]> {
  const { data, error } = await supabase
    .from("messages")
    .select("role, content")
    .eq("conversation_id", conversationId)
    .order("id", { ascending: true });
  if (error) throw new Error(`Could not load history: ${error.message}`);
  return (data ?? []) as StoredMessage[];
}

/** Saves the customer's message and the reply together, only after a successful answer. */
export async function saveTurn(conversationId: string, userText: string, assistantText: string) {
  const { error } = await supabase.from("messages").insert([
    { conversation_id: conversationId, role: "user", content: userText },
    { conversation_id: conversationId, role: "assistant", content: assistantText },
  ]);
  if (error) console.error("saveTurn failed:", error);
}

export async function addUsage(conversationId: string, inputTokens: number, outputTokens: number) {
  const { error } = await supabase.rpc("add_conversation_usage", {
    conv_id: conversationId,
    in_tokens: inputTokens,
    out_tokens: outputTokens,
  });
  if (error) console.error("addUsage failed:", error);
}

export async function flagForFollowup(conversationId: string, reason: string) {
  const { error } = await supabase
    .from("conversations")
    .update({ needs_followup: true, followup_reason: reason.slice(0, 500) })
    .eq("id", conversationId);
  if (error) console.error("flagForFollowup failed:", error);
}

export async function conversationHasLead(conversationId: string): Promise<boolean> {
  const { count } = await supabase
    .from("leads")
    .select("id", { count: "exact", head: true })
    .eq("conversation_id", conversationId);
  return (count ?? 0) > 0;
}
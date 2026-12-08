import "server-only";
import { supabase } from "./supabase";

export type Business = {
  id: string;
  slug: string;
  name: string;
  phone: string | null;
  hours: string | null;
  service_area: string[];
  services: { name: string; price: string }[];
  not_offered: string[];
  policies: string[];
};

// owner_email is deliberately left out: nothing here should reach the model's prompt
const COLUMNS = "id, slug, name, phone, hours, service_area, services, not_offered, policies";
const SLUG_FORMAT = /^[a-z0-9-]{1,50}$/;

export async function getBusiness(id: string): Promise<Business> {
  const { data, error } = await supabase.from("businesses").select(COLUMNS).eq("id", id).single();

  if (error || !data) {
    throw new Error(`Business ${id} not found: ${error?.message}`);
  }
  return data as Business;
}

// Public lookup used by the widget and /api/chat. Returns null for unknown or malformed slugs.
export async function getBusinessBySlug(slug: string): Promise<Business | null> {
  if (!SLUG_FORMAT.test(slug)) return null;

  const { data, error } = await supabase.from("businesses").select(COLUMNS).eq("slug", slug).maybeSingle();
  if (error) throw new Error(`Business lookup failed for "${slug}": ${error.message}`);
  return data as Business | null;
}

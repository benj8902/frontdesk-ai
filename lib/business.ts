import "server-only";
import { supabase } from "./supabase";

export type Business = {
  id: string;
  name: string;
  phone: string | null;
  hours: string | null;
  service_area: string[];
  services: { name: string; price: string }[];
  not_offered: string[];
  policies: string[];
};

export async function getBusiness(id: string): Promise<Business> {
  const { data, error } = await supabase
    .from("businesses")
    .select("id, name, phone, hours, service_area, services, not_offered, policies")
    .eq("id", id)
    .single();

  if (error || !data) {
    throw new Error(`Business ${id} not found: ${error?.message}`);
  }
  return data as Business;
}
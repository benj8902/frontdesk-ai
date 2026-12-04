"use server";
import { redirect } from "next/navigation";
import { createAuthClient } from "../../lib/auth";

export async function login(_prev: string | null, formData: FormData): Promise<string | null> {
  const supabase = await createAuthClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: String(formData.get("email") ?? ""),
    password: String(formData.get("password") ?? ""),
  });
  if (error) return "Wrong email or password.";
  redirect("/dashboard");
}
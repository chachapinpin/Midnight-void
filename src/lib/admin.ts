import { supabase } from "./supabase";
export async function checkIsAdmin(email?: string | null) {
  if (!email) return false;
  const { data } = await supabase.from("admins").select("email").eq("email", email).maybeSingle();
  return !!data;
}

import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export async function checkIsAdmin(email?: string | null): Promise<boolean> {
  if (!email) return false;
  const { data } = await supabase
    .from("admins")
    .select("email")
    .eq("email", email)
    .maybeSingle();
  return !!data;
}

import { getSupabase, newLoginClient } from "./supabase.js";
import { HttpError } from "./http.js";

// Passwords sirf Supabase Auth ke paas hain. Hamare database mein us user ki id (authUserId) rehti hai.

// Sahi password par user ki id, warna null.
export async function checkPassword(email: string, password: string): Promise<string | null> {
  const supabase = newLoginClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    if (error.code === "invalid_credentials") return null;
    if (error.status === 429) throw new HttpError(429, "Too many tries. Wait a few minutes and try again.");
    throw error;
  }
  // Hum apna session banate hain, Supabase wala yahin khatam.
  await supabase.auth.signOut({ scope: "local" });
  return data.user.id;
}

export async function createAuthUser(email: string, password: string): Promise<string> {
  const { data, error } = await getSupabase().auth.admin.createUser({ email, password, email_confirm: true });
  if (error) {
    if (error.code === "email_exists") throw new HttpError(409, "This email already has a login. Use a different email.");
    throwIfWeak(error);
    throw error;
  }
  return data.user.id;
}

export async function setAuthPassword(authUserId: string, password: string): Promise<void> {
  const { error } = await getSupabase().auth.admin.updateUserById(authUserId, { password });
  if (error) {
    throwIfWeak(error);
    throw error;
  }
}

export async function deleteAuthUser(authUserId: string): Promise<void> {
  const { error } = await getSupabase().auth.admin.deleteUser(authUserId);
  if (error) throw error;
}

function throwIfWeak(error: { code?: string }) {
  if (error.code === "weak_password") throw new HttpError(400, "That password is too easy to guess. Try a longer one.");
}

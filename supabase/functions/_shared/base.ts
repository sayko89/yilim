declare const Deno: { env: { get(k: string): string | undefined }; serve(h: (r: Request) => Promise<Response>): void };

export const env = (k: string) => Deno.env.get(k) ?? "";
const key = (dict: string, old: string) => {
  try { return JSON.parse(env(dict)).default as string || env(old); } catch { return env(old); }
};
export const publicKey = () => key("SUPABASE_PUBLISHABLE_KEYS", "SUPABASE_ANON_KEY");
export const secretKey = () => key("SUPABASE_SECRET_KEYS", "SUPABASE_SERVICE_ROLE_KEY");

// Yeni gizli anahtarlar yalnızca apikey başlığıyla gider; eskiler JWT olduğu için Bearer da ister.
export const adminHeaders = (): Record<string, string> => {
  const k = secretKey();
  return { apikey: k, "content-type": "application/json", ...(k.startsWith("eyJ") ? { authorization: `Bearer ${k}` } : {}) };
};

// Her yerden çağrılabilir; kimlik çerezle değil, Authorization başlığıyla gelir.
const cors = () => ({
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "authorization, apikey, content-type, x-client-info",
  "access-control-allow-methods": "POST, OPTIONS",
});
export const reply = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", ...cors() } });

export type User = { id: string; token: string };
export function serve(handler: (req: Request, user: User) => Promise<Response>) {
  Deno.serve(async (req) => {
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors() });
    if (req.method !== "POST") return reply(405, { code: "method" });
    try {
      const token = (req.headers.get("authorization") ?? "").replace(/^Bearer /, "");
      if (!token) return reply(401, { code: "session_expired" });
      const r = await fetch(`${env("SUPABASE_URL")}/auth/v1/user`, { headers: { apikey: publicKey(), authorization: `Bearer ${token}` } });
      if (!r.ok) return reply(401, { code: "session_expired" });
      const { id } = await r.json();
      if (!id) return reply(401, { code: "session_expired" });
      return await handler(req, { id, token });
    } catch (e) {
      console.error("beklenmeyen hata", e instanceof Error ? e.message : "bilinmiyor"); // içerik loglanmaz
      return reply(500, { code: "upstream_error" });
    }
  });
}

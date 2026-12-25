// Hesabı kalıcı siler: önce fotoğraflar, sonra kullanıcı. Tablolardaki kayıtlar "on delete cascade" ile gider.
import { adminHeaders, env, reply, serve } from "../_shared/base.ts";

serve(async (req, user) => {
  const b = await req.json().catch(() => null);
  if (b?.confirm !== "SİL") return reply(400, { code: "invalid_request" });
  const url = env("SUPABASE_URL"), headers = adminHeaders();
  for (let i = 0; i < 20; i++) {
    const l = await fetch(`${url}/storage/v1/object/list/pano`, { method: "POST", headers, body: JSON.stringify({ prefix: user.id, limit: 100, offset: 0 }) });
    if (!l.ok) return reply(502, { code: "upstream_error" });
    const names = ((await l.json()) as { name: string }[]).map((f) => `${user.id}/${f.name}`);
    if (!names.length) {
      const d = await fetch(`${url}/auth/v1/admin/users/${user.id}`, { method: "DELETE", headers });
      return d.ok ? reply(200, { ok: true }) : reply(502, { code: "upstream_error" });
    }
    const x = await fetch(`${url}/storage/v1/object/pano`, { method: "DELETE", headers, body: JSON.stringify({ prefixes: names }) });
    if (!x.ok) return reply(502, { code: "upstream_error" });
  }
  return reply(502, { code: "upstream_error" });
});

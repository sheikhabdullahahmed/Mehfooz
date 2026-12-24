import { randomUUID } from "node:crypto";
import { createServer, type Server } from "node:http";

// Supabase Auth ke sirf wo endpoints jo hum use karte hain, memory mein. Tests asli project ko nahi chhoote.
export function startFakeSupabaseAuth(port: number): Promise<Server> {
  const users = new Map<string, { id: string; email: string; password: string }>();

  const server = createServer(async (req, res) => {
    let raw = "";
    for await (const chunk of req) raw += chunk;
    const body = raw ? JSON.parse(raw) : {};
    const url = new URL(req.url ?? "/", "http://localhost");
    const reply = (status: number, data: unknown) => {
      res.writeHead(status, { "content-type": "application/json" });
      res.end(JSON.stringify(data));
    };
    const publicUser = (u: { id: string; email: string }) => ({ id: u.id, email: u.email, aud: "authenticated" });

    if (url.pathname === "/auth/v1/token") {
      const user = users.get(body.email);
      if (!user || user.password !== body.password) {
        return reply(400, { error_code: "invalid_credentials", msg: "Invalid login credentials" });
      }
      const part = (o: object) => Buffer.from(JSON.stringify(o)).toString("base64url");
      const exp = Math.floor(Date.now() / 1000) + 3600;
      return reply(200, {
        access_token: `${part({ alg: "HS256" })}.${part({ sub: user.id, exp })}.x`,
        refresh_token: "x",
        token_type: "bearer",
        expires_in: 3600,
        expires_at: exp,
        user: publicUser(user),
      });
    }
    if (url.pathname === "/auth/v1/logout") return reply(200, {});
    if (url.pathname === "/auth/v1/admin/users" && req.method === "POST") {
      if (users.has(body.email)) return reply(422, { error_code: "email_exists", msg: "exists" });
      const user = { id: randomUUID(), email: body.email, password: body.password };
      users.set(user.email, user);
      return reply(200, publicUser(user));
    }
    const id = url.pathname.match(/^\/auth\/v1\/admin\/users\/(.+)$/)?.[1];
    const user = [...users.values()].find((u) => u.id === id);
    if (user && req.method === "PUT") {
      user.password = body.password;
      return reply(200, publicUser(user));
    }
    if (user && req.method === "DELETE") {
      users.delete(user.email);
      return reply(200, {});
    }
    reply(404, { error_code: "user_not_found", msg: "not found" });
  });
  return new Promise((resolve) => server.listen(port, "127.0.0.1", () => resolve(server)));
}

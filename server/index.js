import { createServer } from "node:http";
import { fromSupabaseUrl, withSupabase } from "@supabase/server";

const requiredEnvironment = [
  "SUPABASE_URL",
  "SUPABASE_PUBLISHABLE_KEY",
  "SUPABASE_SECRET_KEY",
  "SUPABASE_JWKS_URL",
];

const missingEnvironment = requiredEnvironment.filter(
  (name) => !process.env[name],
);

if (missingEnvironment.length > 0) {
  throw new Error(
    `Missing required environment variables: ${missingEnvironment.join(", ")}`,
  );
}

const authenticatedUser = withSupabase(
  { auth: "user", issuer: fromSupabaseUrl(process.env.SUPABASE_URL) },
  async (_request, context) => {
    const {
      data: { user },
      error,
    } = await context.supabase.auth.getUser();

    if (error) {
      console.error("Supabase user lookup failed:", error.message);
      return Response.json(
        { error: "Unable to verify the authenticated user." },
        { status: 502 },
      );
    }

    if (!user) {
      return Response.json({ error: "Unauthorized." }, { status: 401 });
    }

    return Response.json({
      user: {
        id: user.id,
        email: user.email ?? null,
      },
    });
  },
);

const server = createServer(async (incoming, outgoing) => {
  try {
    const url = new URL(
      incoming.url ?? "/",
      `http://${incoming.headers.host ?? "localhost"}`,
    );

    if (url.pathname !== "/api/me") {
      outgoing.writeHead(404).end();
      return;
    }

    if (incoming.method !== "GET" && incoming.method !== "OPTIONS") {
      outgoing.writeHead(405, { Allow: "GET, OPTIONS" }).end();
      return;
    }

    const headers = new Headers();
    for (const [name, value] of Object.entries(incoming.headers)) {
      if (typeof value === "string") {
        headers.set(name, value);
      } else if (Array.isArray(value)) {
        headers.set(name, value.join(", "));
      }
    }

    const request = new Request(url, {
      method: incoming.method,
      headers,
    });
    const response = await authenticatedUser(request);

    outgoing.writeHead(response.status, Object.fromEntries(response.headers));
    outgoing.end(Buffer.from(await response.arrayBuffer()));
  } catch (error) {
    console.error("Request handling failed:", error);
    if (!outgoing.headersSent) {
      outgoing.writeHead(500, { "Content-Type": "application/json" });
    }
    outgoing.end(JSON.stringify({ error: "Internal server error." }));
  }
});

const port = Number(process.env.PORT ?? 3000);
server.listen(port, "127.0.0.1", () => {
  console.log(`Supabase API listening on http://127.0.0.1:${port}`);
});

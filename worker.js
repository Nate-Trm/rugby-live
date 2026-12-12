
const ORIGIN = "https://nate-trm.github.io";
const API = "https://api.rugbyapi.com/v1";

export default {
  async fetch(request, env) {
    const headers = {
      "Access-Control-Allow-Origin": ORIGIN,
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Content-Type": "application/json",
      "Vary": "Origin"
    };

    const json = (data, status = 200) =>
      new Response(JSON.stringify(data), { status, headers });

    const origin = request.headers.get("Origin");
    if (origin && origin !== ORIGIN) {
      return json({ error: "Forbidden origin" }, 403);
    }

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers });
    }

    if (request.method !== "GET") {
      return json({ error: "Method not allowed" }, 405);
    }

    const url = new URL(request.url);
    const routes = {
      "/api/competitions": "/competitions",
      "/api/fixtures": "/fixtures",
      "/api/results": "/results"
    };

    let path = routes[url.pathname];
    if (url.pathname.startsWith("/api/matches/")) {
  const id = url.pathname.slice("/api/matches/".length);

  if (!/^mt_[A-Za-z0-9]+$/.test(id)) {
    return json({ error: "Invalid match id" }, 400);
  }

  path = `/matches/${id}`;
}

    if (url.pathname === "/api/standings") {
      const id = url.searchParams.get("seasonId");
      if (!id || !/^ss_[A-Za-z0-9]+$/.test(id)) {
        return json({ error: "Invalid seasonId" }, 400);
      }
      path = `/seasons/${id}/standings`;
    }

    if (url.pathname === "/api/health") {
      return json({ status: "ok", service: "RugbyLive" });
    }

    if (!path) return json({ error: "Not found" }, 404);

    try {
      const query = url.pathname.startsWith("/api/matches/")
  && url.searchParams.get("include") === "timeline"
  ? "?include=timeline"
  : "";

const response = await fetch(API + path + query, {
        headers: {
          "Authorization": `Bearer ${env.RUGBY_API_KEY}`,
          "Accept": "application/json"
        }
      });

      return new Response(await response.text(), {
        status: response.status,
        headers
      });
    } catch {
      return json({ error: "API unavailable" }, 502);
    }
  }
};

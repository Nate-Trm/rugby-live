const ORIGIN = "https://nate-trm.github.io";
const API = "https://api.rugbyapi.com/v1";

// Cache les réponses pour réduire fortement les appels au quota gratuit.
// Les réponses périmées sont conservées plusieurs jours comme secours.
const CACHE_TTL = {
  "/api/fixtures": 15 * 60,
  "/api/results": 60 * 60,
  "/api/competitions": 24 * 60 * 60,
  "/api/standings": 60 * 60,
  "/api/matches/": 6 * 60 * 60
};
const STALE_TTL = 7 * 24 * 60 * 60;

export default {
  async fetch(request, env) {
    const cors = {
      "Access-Control-Allow-Origin": ORIGIN,
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Vary": "Origin"
    };
    const json = (data, status = 200, extra = {}) =>
      new Response(JSON.stringify(data), {
        status,
        headers: { ...cors, "Content-Type": "application/json", ...extra }
      });

    const origin = request.headers.get("Origin");
    if (origin && origin !== ORIGIN) return json({ error: "Forbidden origin" }, 403);
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    if (request.method !== "GET") return json({ error: "Method not allowed" }, 405);

    const url = new URL(request.url);
    if (url.pathname === "/api/health") {
      return json({ status: "ok", service: "RugbyLive", cache: "enabled" });
    }

    const routes = {
      "/api/competitions": "/competitions",
      "/api/fixtures": "/fixtures",
      "/api/results": "/results"
    };
    let path = routes[url.pathname];
    if (url.pathname.startsWith("/api/matches/")) {
      const id = url.pathname.slice("/api/matches/".length);
      if (!/^mt_[A-Za-z0-9]+$/.test(id)) return json({ error: "Invalid match id" }, 400);
      path = `/matches/${id}`;
    }
    if (url.pathname === "/api/standings") {
      const id = url.searchParams.get("seasonId");
      if (!id || !/^ss_[A-Za-z0-9]+$/.test(id)) return json({ error: "Invalid seasonId" }, 400);
      path = `/seasons/${id}/standings`;
    }
    if (!path) return json({ error: "Not found" }, 404);

    const ttl = CACHE_TTL[url.pathname] ||
      (url.pathname.startsWith("/api/matches/") ? CACHE_TTL["/api/matches/"] : 0);
    if (!ttl) return json({ error: "Route cache not configured" }, 404);

    const cache = caches.default;
    const cacheKey = new Request(url.toString(), { method: "GET" });
    const staleUrl = new URL(url);
    staleUrl.searchParams.set("__rugby_stale", "1");
    const staleKey = new Request(staleUrl.toString(), { method: "GET" });

    const cached = await cache.match(cacheKey);
    if (cached) {
      const h = new Headers(cached.headers);
      h.set("Access-Control-Allow-Origin", ORIGIN);
      h.set("X-RugbyLive-Cache", "HIT");
      return new Response(cached.body, { status: cached.status, headers: h });
    }

    const query = url.pathname.startsWith("/api/matches/") &&
      url.searchParams.get("include") === "timeline" ? "?include=timeline" : "";

    try {
      const upstream = await fetch(API + path + query, {
        headers: {
          "Authorization": `Bearer ${env.RUGBY_API_KEY}`,
          "Accept": "application/json"
        }
      });
      const body = await upstream.text();
      if (!upstream.ok) {
        const stale = await cache.match(staleKey);
        if (stale) {
          const h = new Headers(stale.headers);
          h.set("Access-Control-Allow-Origin", ORIGIN);
          h.set("X-RugbyLive-Cache", "STALE");
          return new Response(stale.body, { status: 200, headers: h });
        }
        return new Response(body, {
          status: upstream.status,
          headers: { ...cors, "Content-Type": "application/json", "X-RugbyLive-Cache": "MISS" }
        });
      }

      const responseHeaders = {
        ...cors,
        "Content-Type": "application/json",
        "Cache-Control": `public, max-age=${ttl}`,
        "X-RugbyLive-Cache": "MISS"
      };
      const fresh = new Response(body, { status: 200, headers: responseHeaders });
      const stale = new Response(body, {
        status: 200,
        headers: { ...cors, "Content-Type": "application/json", "Cache-Control": `public, max-age=${STALE_TTL}` }
      });
      await Promise.all([
        cache.put(cacheKey, fresh.clone()),
        cache.put(staleKey, stale)
      ]);
      return fresh;
    } catch (error) {
      const stale = await cache.match(staleKey);
      if (stale) {
        const h = new Headers(stale.headers);
        h.set("Access-Control-Allow-Origin", ORIGIN);
        h.set("X-RugbyLive-Cache", "STALE");
        return new Response(stale.body, { status: 200, headers: h });
      }
      return json({ error: "API unavailable", detail: "No cached response is available yet." }, 502);
    }
  }
};

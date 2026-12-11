const TMDB_API_BASE = "https://api.themoviedb.org/3";
const TMDB_IMAGE_BASE = "https://image.tmdb.org/t/p";

function jsonResponse(body, status = 200, cacheSeconds = 300) {
    const cacheControl = cacheSeconds > 0
        ? `public, max-age=${Math.min(cacheSeconds, 60)}, s-maxage=${cacheSeconds}`
        : "no-store";
    return Response.json(body, {
        status,
        headers: {
            "Cache-Control": cacheControl,
            "Content-Security-Policy": "default-src 'none'; frame-ancestors 'none'",
            "Referrer-Policy": "no-referrer",
            "X-Content-Type-Options": "nosniff",
            "X-Frame-Options": "DENY"
        }
    });
}

async function requestTmdb(path, params, env) {
    const url = new URL(`${TMDB_API_BASE}${path}`);
    for (const [key, value] of Object.entries(params || {})) {
        if (value !== undefined && value !== null && value !== "") url.searchParams.set(key, String(value));
    }
    const headers = { Accept: "application/json" };
    if (!env.TMDB_API_READ_ACCESS_TOKEN) {
        return { notConfigured: true };
    }
    headers.Authorization = `Bearer ${env.TMDB_API_READ_ACCESS_TOKEN}`;

    const response = await fetch(url, { headers });
    if (!response.ok) throw new Error(`TMDb returned ${response.status}.`);
    return response.json();
}

function image(path, size) {
    return path ? `${TMDB_IMAGE_BASE}/${size}${path}` : null;
}

function movieResult(item, type) {
    const date = type === "tv" ? item.first_air_date : item.release_date;
    return {
        id: item.id,
        media_type: type,
        title: item.title || item.name || "Untitled",
        release_date: date || null,
        year: date ? Number(date.slice(0, 4)) || null : null,
        poster: image(item.poster_path, "w500"),
        backdrop: image(item.backdrop_path, "w780"),
        overview: item.overview || "",
        rating: Number(item.vote_average) || null
    };
}

export async function onRequestGet({ request, params, env }) {
    const action = params.action;
    const url = new URL(request.url);
    try {
        if (action === "search") {
            const query = (url.searchParams.get("query") || "").trim().slice(0, 100);
            const type = url.searchParams.get("type") === "tv" ? "tv" : "movie";
            if (!query) return jsonResponse({ error: "Enter a title to search." }, 400, 0);
            const data = await requestTmdb(`/search/${type}`, { query, include_adult: false, language: "en-US", page: 1 }, env);
            if (data.notConfigured) return jsonResponse({ error: "TMDB is not configured." }, 503, 0);
            const results = (data.results || []).slice(0, 10).map(item => movieResult(item, type));
            return jsonResponse({ results }, 200, 600);
        }

        if (action === "details") {
            const id = url.searchParams.get("id") || "";
            const type = url.searchParams.get("type") === "tv" ? "tv" : "movie";
            if (!/^\d{1,12}$/.test(id)) return jsonResponse({ error: "Invalid title ID." }, 400, 0);
            const data = await requestTmdb(`/${type}/${id}`, { language: "en-US" }, env);
            if (data.notConfigured) return jsonResponse({ error: "TMDB is not configured." }, 503, 0);
            const date = type === "tv" ? data.first_air_date : data.release_date;
            return jsonResponse({
                id: data.id,
                media_type: type,
                title: data.title || data.name || "Untitled",
                year: date ? Number(date.slice(0, 4)) || null : null,
                duration: type === "movie" ? data.runtime || null : null,
                poster: image(data.poster_path, "w500"),
                backdrop: image(data.backdrop_path, "w780"),
                overview: data.overview || ""
            }, 200, 3600);
        }

        if (action === "now-playing") {
            const data = await requestTmdb("/movie/now_playing", {
                language: "en-US", page: 1, region: "US"
            }, env);
            if (data.notConfigured) return jsonResponse({ error: "TMDB is not configured." }, 503, 0);
            const today = new Date().toISOString().slice(0, 10);
            const results = (data.results || [])
                .filter(item => !item.adult && item.poster_path && item.release_date && item.release_date <= today)
                .sort((left, right) => right.release_date.localeCompare(left.release_date))
                .slice(0, 16)
                .map(item => movieResult(item, "movie"));
            return jsonResponse({ results }, 200, 1800);
        }

        return jsonResponse({ error: "Unknown TMDB request." }, 404, 0);
    } catch {
        return jsonResponse({ error: "TMDB could not complete this request right now." }, 502, 0);
    }
}

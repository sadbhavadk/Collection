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
            const append = type === "tv"
                ? "credits,videos,content_ratings,keywords,external_ids"
                : "credits,videos,release_dates,keywords,external_ids";
            const data = await requestTmdb(`/${type}/${id}`, { language: "en-US", append_to_response: append }, env);
            if (data.notConfigured) return jsonResponse({ error: "TMDB is not configured." }, 503, 0);
            const date = type === "tv" ? data.first_air_date : data.release_date;
            const crew = data.credits?.crew || [];
            const videos = (data.videos?.results || [])
                .filter(video => video.site === "YouTube" && video.type === "Trailer" && video.key)
                .sort((left, right) => Number(right.official) - Number(left.official));
            const keywords = type === "tv" ? data.keywords?.results : data.keywords?.keywords;
            const usCertification = type === "tv"
                ? data.content_ratings?.results?.find(item => item.iso_3166_1 === "US")?.rating
                : data.release_dates?.results?.find(item => item.iso_3166_1 === "US")?.release_dates?.find(item => item.certification)?.certification;
            return jsonResponse({
                id: data.id,
                media_type: type,
                title: data.title || data.name || "Untitled",
                original_title: data.original_title || data.original_name || null,
                year: date ? Number(date.slice(0, 4)) || null : null,
                release_date: date || null,
                last_release_date: type === "tv" ? data.last_air_date || null : null,
                duration: type === "movie" ? data.runtime || null : null,
                episode_runtimes: type === "tv" ? (data.episode_run_time || []).slice(0, 5) : [],
                poster: image(data.poster_path, "w500"),
                backdrop: image(data.backdrop_path, "w780"),
                overview: data.overview || "",
                tagline: data.tagline || null,
                genres: (data.genres || []).map(item => item.name).filter(Boolean),
                rating: Number(data.vote_average) || null,
                vote_count: Number(data.vote_count) || 0,
                status: data.status || null,
                certification: usCertification || null,
                original_language: data.original_language || null,
                spoken_languages: (data.spoken_languages || []).map(item => item.english_name || item.name).filter(Boolean),
                production_companies: (data.production_companies || []).map(item => item.name).filter(Boolean).slice(0, 8),
                production_countries: (data.production_countries || []).map(item => item.name).filter(Boolean).slice(0, 8),
                budget: type === "movie" ? Number(data.budget) || null : null,
                revenue: type === "movie" ? Number(data.revenue) || null : null,
                popularity: Number(data.popularity) || null,
                directors: crew.filter(item => item.job === "Director").map(item => item.name).filter(Boolean).slice(0, 5),
                writers: crew.filter(item => ["Writer", "Screenplay", "Story"].includes(item.job)).map(item => item.name).filter(Boolean).slice(0, 8),
                creators: (data.created_by || []).map(item => item.name).filter(Boolean).slice(0, 8),
                cast: (data.credits?.cast || []).slice(0, 12).map(item => ({ name: item.name, character: item.character || null })).filter(item => item.name),
                networks: (data.networks || []).map(item => item.name).filter(Boolean).slice(0, 8),
                season_count: type === "tv" ? Number(data.number_of_seasons) || null : null,
                episode_count: type === "tv" ? Number(data.number_of_episodes) || null : null,
                seasons: type === "tv" ? (data.seasons || []).map(item => ({
                    season_number: Number(item.season_number),
                    name: item.name || `Season ${item.season_number}`,
                    air_date: item.air_date || null,
                    episode_count: Number(item.episode_count) || 0
                })) : [],
                keywords: (keywords || []).map(item => item.name).filter(Boolean).slice(0, 12),
                homepage: data.homepage || null,
                imdb_id: data.external_ids?.imdb_id || data.imdb_id || null,
                trailer: videos[0]?.key ? `https://www.youtube.com/watch?v=${encodeURIComponent(videos[0].key)}` : null
            }, 200, 3600);
        }

        if (action === "episodes") {
            const id = url.searchParams.get("id") || "";
            if (!/^\d{1,12}$/.test(id)) return jsonResponse({ error: "Invalid series ID." }, 400, 0);
            const series = await requestTmdb(`/tv/${id}`, { language: "en-US" }, env);
            if (series.notConfigured) return jsonResponse({ error: "TMDB is not configured." }, 503, 0);
            const today = new Date().toISOString().slice(0, 10);
            const seasons = (series.seasons || [])
                .filter(season => Number.isInteger(Number(season.season_number)) &&
                    Number(season.episode_count) > 0 &&
                    (!season.air_date || season.air_date <= today))
                .sort((left, right) => left.season_number - right.season_number);
            const episodesBySeason = [];
            for (let index = 0; index < seasons.length; index += 4) {
                const batch = seasons.slice(index, index + 4);
                const batchResults = await Promise.all(batch.map(async season => {
                    const data = await requestTmdb(`/tv/${id}/season/${season.season_number}`, { language: "en-US" }, env);
                    if (data.notConfigured) return null;
                    return {
                        season_number: Number(season.season_number),
                        name: data.name || season.name || `Season ${season.season_number}`,
                        episodes: (data.episodes || [])
                            .filter(episode => !episode.air_date || episode.air_date <= today)
                            .map(episode => ({
                                season_number: Number(season.season_number),
                                episode_number: Number(episode.episode_number),
                                title: episode.name || `Episode ${episode.episode_number}`,
                                air_date: episode.air_date || null,
                                overview: episode.overview || "",
                                runtime: Number(episode.runtime) || null
                            }))
                            .sort((left, right) => left.episode_number - right.episode_number)
                    };
                }));
                if (batchResults.some(result => result === null)) {
                    return jsonResponse({ error: "TMDB is not configured." }, 503, 0);
                }
                episodesBySeason.push(...batchResults);
            }
            return jsonResponse({ id: series.id, seasons: episodesBySeason }, 200, 1800);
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

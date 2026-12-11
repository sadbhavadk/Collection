
const SUPABASE_URL = "https://vcvaaeqbqttydublitkw.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_aKDwdeASsSEAQs46UWW5qw_oPqieA1x";

const supabaseClient = supabase.createClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY
);

// Get the page elements
const authView = document.getElementById("auth-view");
const appView = document.getElementById("app-view");

const loginForm = document.getElementById("login-form");
const signupForm = document.getElementById("signup-form");

const loginTab = document.getElementById("login-tab");
const signupTab = document.getElementById("signup-tab");

const authMessage = document.getElementById("auth-message");
const logoutButton = document.getElementById("logout-button");

// Import elements
const cinejoyFileInput = document.getElementById("cinejoy-file");
const chooseFileButton = document.getElementById("choose-file-button");
const importButton = document.getElementById("import-button");
const selectedFileName = document.getElementById("selected-file-name");
const importPreview = document.getElementById("import-preview");
const importMessage = document.getElementById("import-message");
const mediaGrid = document.getElementById("media-grid");
const collectionMessage = document.getElementById("collection-message");
const collectionCount = document.getElementById("collection-count");
const collectionSearch = document.getElementById("collection-search");
const typeFilter = document.getElementById("type-filter");
const statusFilter = document.getElementById("status-filter");
const collectionEmpty = document.getElementById("collection-empty");
const mediaDialog = document.getElementById("media-dialog");
const mediaDetails = document.getElementById("media-details");
const dialogClose = document.getElementById("dialog-close");
const mediaTab = document.getElementById("media-tab");
const musicTab = document.getElementById("music-tab");
const mediaView = document.getElementById("media-view");
const musicView = document.getElementById("music-view");
const importCard = document.querySelector(".import-card");
const workspaceLayout = document.querySelector(".workspace-layout");
const themeToggle = document.getElementById("theme-toggle");
const musicForm = document.getElementById("music-form");
const musicMessage = document.getElementById("music-message");
const musicGrid = document.getElementById("music-grid");
const musicSearch = document.getElementById("music-search");
const musicStatusFilter = document.getElementById("music-status-filter");
const musicCount = document.getElementById("music-count");
const musicEmpty = document.getElementById("music-empty");

let selectedImportData = null;
let selectedImportPlan = null;
let collectionRows = [];
let loadedUserId = null;
let musicRows = [];
let musicUserId = null;
let musicTableReady = false;

function applyTheme(theme) {
    const selectedTheme = theme === "light" ? "light" : "dark";
    document.body.dataset.theme = selectedTheme;
    const light = selectedTheme === "light";
    themeToggle.innerHTML = light
        ? '<span aria-hidden="true">☾</span> Dark'
        : '<span aria-hidden="true">☼</span> Light';
    themeToggle.setAttribute("aria-label", `Switch to ${light ? "dark" : "light"} theme`);
    themeToggle.setAttribute("aria-pressed", String(light));
    localStorage.setItem("collection-theme", selectedTheme);
}

applyTheme(localStorage.getItem("collection-theme") || "dark");
themeToggle.addEventListener("click", () => {
    applyTheme(document.body.dataset.theme === "dark" ? "light" : "dark");
});

function selectLibrarySection(section) {
    const showMusic = section === "music";
    mediaView.hidden = showMusic;
    musicView.hidden = !showMusic;
    importCard.hidden = showMusic;
    workspaceLayout.classList.toggle("music-mode", showMusic);
    mediaTab.classList.toggle("selected", !showMusic);
    musicTab.classList.toggle("selected", showMusic);
    if (showMusic) musicTab.setAttribute("aria-current", "page");
    else musicTab.removeAttribute("aria-current");
    if (!showMusic) mediaTab.setAttribute("aria-current", "page");
    else mediaTab.removeAttribute("aria-current");
    if (showMusic) loadMusic();
}

mediaTab.addEventListener("click", () => selectLibrarySection("media"));
musicTab.addEventListener("click", () => selectLibrarySection("music"));

// Switch between login and signup
loginTab.addEventListener("click", () => {
    loginForm.hidden = false;
    signupForm.hidden = true;

    loginTab.classList.add("selected");
    signupTab.classList.remove("selected");

    authMessage.textContent = "";
});

signupTab.addEventListener("click", () => {
    loginForm.hidden = true;
    signupForm.hidden = false;

    signupTab.classList.add("selected");
    loginTab.classList.remove("selected");

    authMessage.textContent = "";
});

// Create account
signupForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    authMessage.textContent = "Creating your account...";

    const email = document.getElementById("signup-email").value;
    const password = document.getElementById("signup-password").value;

    const { data, error } = await supabaseClient.auth.signUp({
        email: email,
        password: password,
        options: {
            emailRedirectTo: window.location.origin
        }
    });

    if (error) {
        authMessage.textContent = error.message;
        return;
    }

    if (data.session) {
        authMessage.textContent = "Account created successfully!";
    } else {
        authMessage.textContent =
            "Account created! Please check your email to confirm your account.";
    }
});

// Log in
loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    authMessage.textContent = "Logging in...";

    const email = document.getElementById("login-email").value;
    const password = document.getElementById("login-password").value;

    const { error } = await supabaseClient.auth.signInWithPassword({
        email: email,
        password: password
    });

    if (error) {
        authMessage.textContent = error.message;
    }
});

// Log out
logoutButton.addEventListener("click", async () => {
    const { error } = await supabaseClient.auth.signOut();

    if (error) {
        alert(error.message);
    }
});

// Update the screen based on login status
function updateScreen(session) {
    if (session) {
        authView.hidden = true;
        appView.hidden = false;

        document.getElementById("user-email").textContent =
            session.user.email;
    } else {
        authView.hidden = false;
        appView.hidden = true;
    }
}

// Check existing login and listen for authentication changes
supabaseClient.auth.onAuthStateChange((event, session) => {
    updateScreen(session);
    // Defer network work until the auth callback has released its internal lock.
    window.setTimeout(() => {
        if (session) loadCollection(session.user.id);
        else {
            loadedUserId = null;
            collectionRows = [];
            renderCollection();
            musicUserId = null;
            musicRows = [];
            musicTableReady = false;
        }
    }, 0);
});

function imageUrl(path, size = "w342") {
    if (!path) return "";
    if (/^https?:\/\//i.test(path)) return path;
    return `https://image.tmdb.org/t/p/${size}/${String(path).replace(/^\/+/, "")}`;
}

function statusLabel(status) {
    return ({ watched: "Watched", in_progress: "In progress", to_watch: "To watch" })[status] || "To watch";
}

function formatWatchPosition(seconds) {
    const totalMinutes = Math.floor(Number(seconds) / 60);
    if (!Number.isFinite(totalMinutes) || totalMinutes <= 0) return "less than 1 min";
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    if (!hours) return `${minutes} min`;
    return minutes ? `${hours} hr ${minutes} min` : `${hours} hr`;
}

function mediaIdentity(row) {
    const title = String(row.title || "").normalize("NFKC").trim().toLocaleLowerCase().replace(/\s+/g, " ");
    return `${row.media_type}|${row.release_year ?? "?"}|${title}`;
}

function makePoster(path, title, className) {
    const url = imageUrl(path);
    if (!url) {
        const fallback = document.createElement("div");
        fallback.className = "poster-fallback";
        fallback.textContent = title;
        return fallback;
    }
    const img = document.createElement("img");
    img.className = className;
    img.src = url;
    img.alt = `${title} poster`;
    img.loading = "lazy";
    img.onerror = () => {
        const fallback = document.createElement("div");
        fallback.className = "poster-fallback";
        fallback.textContent = title;
        img.replaceWith(fallback);
    };
    return img;
}

async function loadCollection(userId) {
    if (loadedUserId === userId) return;
    loadedUserId = userId;
    collectionMessage.textContent = "Loading your collection…";
    collectionMessage.hidden = false;
    const { data, error } = await supabaseClient
        .from("media")
        .select("id,title,media_type,release_year,poster_path,backdrop_path,watch_status,progress_duration,progress_watched,source_id")
        .order("title", { ascending: true });
    if (error) {
        loadedUserId = null;
        collectionMessage.textContent = `Could not load your collection: ${error.message}`;
        return;
    }
    collectionRows = data || [];
    collectionMessage.hidden = true;
    renderCollection();
}

function renderCollection() {
    const query = collectionSearch.value.trim().toLocaleLowerCase();
    const type = typeFilter.value;
    const status = statusFilter.value;
    const uniqueRows = new Map();
    for (const row of collectionRows) {
        const key = mediaIdentity(row);
        const group = uniqueRows.get(key);
        if (group) {
            group.mediaIds.push(row.id);
            if (!group.poster_path && row.poster_path) group.poster_path = row.poster_path;
            if (row.watch_status === "watched" || (row.watch_status === "in_progress" && group.watch_status === "to_watch")) {
                group.watch_status = row.watch_status;
            }
        } else {
            uniqueRows.set(key, { ...row, mediaIds: [row.id] });
        }
    }
    const rows = [...uniqueRows.values()].filter(row =>
        (!query || row.title.toLocaleLowerCase().includes(query)) &&
        (type === "all" || row.media_type === type) &&
        (status === "all" || row.watch_status === status)
    );
    mediaGrid.replaceChildren();
    collectionCount.textContent = `${rows.length} of ${uniqueRows.size} titles`;
    collectionEmpty.hidden = rows.length !== 0;
    collectionEmpty.querySelector("h3").textContent = collectionRows.length
        ? "No matching titles" : "Your collection is empty";
    collectionEmpty.querySelector("p").textContent = collectionRows.length
        ? "Try changing the search or filters." : "Import a backup to add movies and shows.";

    for (const row of rows) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "media-item";
        button.setAttribute("aria-label", `View ${row.title} details`);

        const posterWrap = document.createElement("div");
        posterWrap.className = "media-poster-wrap";
        posterWrap.append(makePoster(row.poster_path, row.title, "media-poster"));
        const badge = document.createElement("span");
        badge.className = "status-badge";
        badge.textContent = statusLabel(row.watch_status);
        posterWrap.append(badge);

        const title = document.createElement("h3");
        title.textContent = row.title;
        const meta = document.createElement("p");
        meta.className = "media-meta";
        meta.textContent = [row.media_type === "tv" ? "TV show" : "Movie", row.release_year].filter(Boolean).join(" · ");
        button.append(posterWrap, title, meta);
        button.addEventListener("click", () => openMediaDetails(row));
        mediaGrid.append(button);
    }
}

function musicStatusLabel(status) {
    return ({ listened: "Listened", in_progress: "In progress", to_listen: "To listen" })[status] || "To listen";
}

function songIdentity(song) {
    const clean = value => String(value || "").normalize("NFKC").trim().toLocaleLowerCase().replace(/\s+/g, " ");
    return `${clean(song.title)}|${clean(song.artist)}`;
}

async function loadMusic(force = false) {
    const { data: authData } = await supabaseClient.auth.getUser();
    const userId = authData.user?.id;
    if (!userId) return;
    if (!force && musicUserId === userId && musicTableReady) {
        renderMusic();
        return;
    }
    musicMessage.textContent = "Loading songs…";
    const { data, error } = await supabaseClient
        .from("music_tracks")
        .select("id,title,artist,album,release_year,artwork_url,duration_seconds,listen_status,source_id")
        .order("artist", { ascending: true })
        .order("title", { ascending: true });
    if (error) {
        musicTableReady = false;
        musicMessage.textContent = "Music storage is not ready yet. Apply music-schema.sql in your Supabase SQL Editor, then reload this page.";
        musicForm.querySelectorAll("input,select,button").forEach(control => { control.disabled = true; });
        return;
    }
    musicUserId = userId;
    musicTableReady = true;
    musicRows = data || [];
    musicForm.querySelectorAll("input,select,button").forEach(control => { control.disabled = false; });
    musicMessage.textContent = "";
    renderMusic();
}

function renderMusic() {
    const query = musicSearch.value.trim().toLocaleLowerCase();
    const status = musicStatusFilter.value;
    const uniqueSongs = new Map();
    for (const song of musicRows) {
        const key = songIdentity(song);
        if (!uniqueSongs.has(key)) uniqueSongs.set(key, song);
    }
    const filtered = [...uniqueSongs.values()].filter(song =>
        (!query || [song.title, song.artist, song.album].some(value => String(value || "").toLocaleLowerCase().includes(query))) &&
        (status === "all" || song.listen_status === status)
    );
    musicGrid.replaceChildren();
    musicCount.textContent = `${filtered.length} of ${uniqueSongs.size} songs`;
    musicEmpty.hidden = filtered.length !== 0;

    for (const song of filtered) {
        const item = document.createElement("article");
        item.className = "music-item";
        const artworkUrl = safeArtworkUrl(song.artwork_url);
        let artwork;
        if (artworkUrl) {
            artwork = document.createElement("img");
            artwork.className = "music-art";
            artwork.src = artworkUrl;
            artwork.alt = "";
            artwork.loading = "lazy";
            artwork.onerror = () => {
                const fallback = document.createElement("span");
                fallback.className = "music-art music-art-fallback";
                fallback.textContent = "♫";
                artwork.replaceWith(fallback);
            };
        } else {
            artwork = document.createElement("span");
            artwork.className = "music-art music-art-fallback";
            artwork.textContent = "♫";
        }
        const copy = document.createElement("div");
        copy.className = "music-item-copy";
        const title = document.createElement("h3");
        title.textContent = song.title;
        const details = document.createElement("p");
        const duration = song.duration_seconds
            ? `${Math.floor(song.duration_seconds / 60)}:${String(song.duration_seconds % 60).padStart(2, "0")}`
            : null;
        details.textContent = [song.artist, song.album, song.release_year, duration].filter(Boolean).join(" · ");
        copy.append(title, details);
        const state = document.createElement("select");
        state.setAttribute("aria-label", `Listen status for ${song.title}`);
        for (const [value, label] of [["to_listen", "To listen"], ["in_progress", "In progress"], ["listened", "Listened"]]) {
            const option = document.createElement("option");
            option.value = value;
            option.textContent = label;
            option.selected = song.listen_status === value;
            state.append(option);
        }
        state.addEventListener("change", () => updateSongStatus(song, state));
        item.append(artwork, copy, state);
        musicGrid.append(item);
    }
}

function safeArtworkUrl(value) {
    if (!value) return "";
    try {
        const url = new URL(value);
        return url.protocol === "https:" || url.protocol === "http:" ? url.href : "";
    } catch {
        return "";
    }
}

async function updateSongStatus(song, select) {
    const previous = song.listen_status;
    select.disabled = true;
    const { error } = await supabaseClient.from("music_tracks")
        .update({ listen_status: select.value }).eq("id", song.id);
    select.disabled = false;
    if (error) {
        select.value = previous;
        musicMessage.textContent = `Could not update listen status: ${error.message}`;
        return;
    }
    song.listen_status = select.value;
    musicMessage.textContent = "Listen status updated.";
}

musicForm.addEventListener("submit", async event => {
    event.preventDefault();
    const submitButton = musicForm.querySelector("button[type=submit]");
    const song = {
        title: document.getElementById("song-title").value.trim(),
        artist: document.getElementById("song-artist").value.trim()
    };
    musicMessage.textContent = "";
    if (musicRows.some(existing => songIdentity(existing) === songIdentity(song))) {
        musicMessage.textContent = `“${song.title}” by ${song.artist} is already in your list.`;
        return;
    }

    submitButton.disabled = true;
    const { data: authData, error: authError } = await supabaseClient.auth.getUser();
    if (authError || !authData.user) {
        musicMessage.textContent = "Your session expired. Log in again to add songs.";
        submitButton.disabled = false;
        return;
    }
    const yearValue = document.getElementById("song-year").value;
    const durationValue = document.getElementById("song-duration").value;
    const songRow = {
        user_id: authData.user.id,
        title: song.title,
        artist: song.artist,
        album: document.getElementById("song-album").value.trim() || null,
        release_year: yearValue ? Number(yearValue) : null,
        artwork_url: safeArtworkUrl(document.getElementById("song-artwork").value) || null,
        duration_seconds: durationValue ? Number(durationValue) * 60 : null,
        listen_status: document.getElementById("song-status").value
    };
    const { data, error } = await supabaseClient.from("music_tracks")
        .insert(songRow).select("id,title,artist,album,release_year,artwork_url,duration_seconds,listen_status,source_id").single();
    if (error) {
        musicMessage.textContent = error.code === "23505"
            ? `“${song.title}” by ${song.artist} is already in your list.`
            : `Could not add the song: ${error.message}`;
    } else {
        musicRows.push(data);
        musicForm.reset();
        musicMessage.textContent = `Added “${song.title}” by ${song.artist}.`;
        renderMusic();
    }
    submitButton.disabled = false;
});

musicSearch.addEventListener("input", renderMusic);
musicStatusFilter.addEventListener("change", renderMusic);

async function openMediaDetails(row) {
    mediaDetails.replaceChildren();
    const heading = document.createElement("div");
    heading.className = "detail-heading";
    const poster = makePoster(row.poster_path, row.title, "detail-poster");
    if (poster.tagName === "DIV") {
        poster.style.width = "145px";
        poster.style.height = "218px";
        poster.style.flex = "0 0 auto";
    }
    const copy = document.createElement("div");
    copy.className = "detail-copy";
    const title = document.createElement("h2");
    title.id = "dialog-title";
    title.textContent = row.title;
    const meta = document.createElement("p");
    meta.textContent = [row.media_type === "tv" ? "TV show" : "Movie", row.release_year].filter(Boolean).join(" · ");
    const state = document.createElement("p");
    state.className = "detail-status";
    state.textContent = statusLabel(row.watch_status);
    copy.append(title, meta, state);
    if (row.media_type === "movie" && row.progress_duration > 0) {
        const progress = document.createElement("p");
        progress.textContent = `Watched up to ${formatWatchPosition(row.progress_watched || 0)}`;
        copy.append(progress);
    }
    heading.append(poster, copy);
    mediaDetails.append(heading);

    if (row.media_type === "tv") {
        const seasonSection = document.createElement("section");
        seasonSection.className = "season-list";
        const seasonHeading = document.createElement("h3");
        seasonHeading.textContent = "Seasons and episodes";
        seasonSection.append(seasonHeading);
        const [seasonResult, episodeResult] = await Promise.all([
            supabaseClient.from("seasons").select("id,season_number,title").in("media_id", row.mediaIds || [row.id]).order("season_number"),
            supabaseClient.from("episodes").select("season_number,episode_number,title,watched,progress_duration,progress_watched").in("media_id", row.mediaIds || [row.id]).order("season_number").order("episode_number")
        ]);
        if (seasonResult.error || episodeResult.error) {
            const error = document.createElement("p");
            error.textContent = `Could not load episode details: ${(seasonResult.error || episodeResult.error).message}`;
            seasonSection.append(error);
        } else {
            const episodesBySeason = new Map();
            const seenEpisodes = new Set();
            for (const episode of episodeResult.data || []) {
                const episodeKey = `${episode.season_number}:${episode.episode_number}`;
                if (seenEpisodes.has(episodeKey)) continue;
                seenEpisodes.add(episodeKey);
                if (!episodesBySeason.has(episode.season_number)) episodesBySeason.set(episode.season_number, []);
                episodesBySeason.get(episode.season_number).push(episode);
            }
            const uniqueSeasons = new Map();
            for (const season of seasonResult.data || []) uniqueSeasons.set(season.season_number, season);
            for (const season of [...uniqueSeasons.values()].sort((a, b) => a.season_number - b.season_number)) {
                const details = document.createElement("details");
                const summary = document.createElement("summary");
                const episodes = episodesBySeason.get(season.season_number) || [];
                summary.textContent = `${season.title || `Season ${season.season_number}`} · ${episodes.length} episodes`;
                const list = document.createElement("ul");
                list.className = "episode-list";
                for (const episode of episodes) {
                    const item = document.createElement("li");
                    const episodeTitle = document.createElement("span");
                    episodeTitle.textContent = `${episode.episode_number}. ${episode.title || "Untitled episode"}`;
                    const episodeStatus = document.createElement("span");
                    episodeStatus.className = "episode-state";
                    const complete = episode.watched || (episode.progress_duration > 0 && episode.progress_watched >= episode.progress_duration);
                    const partial = episode.progress_watched > 0 && !complete;
                    episodeStatus.textContent = complete ? "Watched" : partial ? "In progress" : "To watch";
                    item.append(episodeTitle, episodeStatus);
                    list.append(item);
                }
                details.append(summary, list);
                seasonSection.append(details);
            }
        }
        mediaDetails.append(seasonSection);
    }
    if (!mediaDialog.open) mediaDialog.showModal();
}

collectionSearch.addEventListener("input", renderCollection);
typeFilter.addEventListener("change", renderCollection);
statusFilter.addEventListener("change", renderCollection);
dialogClose.addEventListener("click", () => mediaDialog.close());
mediaDialog.addEventListener("click", event => {
    if (event.target === mediaDialog) mediaDialog.close();
});

// ------------------------------
// Cinejoy import
// ------------------------------

// Provider exports are converted into one Collection-shaped import plan.
// A future provider can add its own parser and map into this same shape.
function getProgress(record, label) {
    const source = record?.progress;
    if (source == null) return { duration: null, watched: 0 };
    if (typeof source !== "object" || Array.isArray(source)) {
        throw new Error(`${label}: progress must be an object.`);
    }

    const duration = source.duration == null ? null : Number(source.duration);
    const watched = source.watched == null ? 0 : Number(source.watched);
    if ((duration !== null && (!Number.isFinite(duration) || duration < 0)) ||
        !Number.isFinite(watched) || watched < 0 ||
        (duration !== null && watched > duration)) {
        throw new Error(`${label}: progress values are invalid.`);
    }
    return {
        duration: duration > 0 ? duration : null,
        watched
    };
}

function isFullyWatched(progress) {
    return progress.duration !== null &&
        progress.watched >= progress.duration;
}

function getMovieStatus(progress) {
    if (isFullyWatched(progress)) {
        return "watched";
    }

    if (progress.watched > 0) {
        return "in_progress";
    }

    return "to_watch";
}

function getShowStatus(show) {
    const episodes = Object.values(show.episodes || {});
    const progressList = episodes.map((episode, index) =>
        getProgress(episode, `Episode ${index + 1}`));
    // Cinejoy does not declare whether its episode list is complete. Never
    // infer that an entire series is watched from that list alone.
    return progressList.some(progress => progress.watched > 0)
        ? "in_progress" : "to_watch";
}

function normalizeCinejoyExport(data) {
    if (!data || data.format !== "cinejoy.export" || data.version !== 1 ||
        !data.watchProgress || typeof data.watchProgress !== "object" ||
        Array.isArray(data.watchProgress)) {
        throw new Error("This doesn't look like a supported Cinejoy export.");
    }

    const plan = { media: [], seasons: [], episodes: [], counts: { movies: 0, shows: 0, seasons: 0, episodes: 0 } };
    for (const [sourceId, item] of Object.entries(data.watchProgress)) {
        if (!item || (item.type !== "movie" && item.type !== "show")) continue;
        if (!String(sourceId).trim() || typeof item.title !== "string" || !item.title.trim()) {
            throw new Error(`A ${item.type} is missing its source ID or title.`);
        }
        const isMovie = item.type === "movie";
        const progress = getProgress(item, item.title);
        const year = item.year == null ? null : Number(item.year);
        if (year !== null && (!Number.isInteger(year) || year < 1800 || year > 3000)) {
            throw new Error(`${item.title}: release year is invalid.`);
        }
        plan.media.push({
            source_id: `cinejoy:${sourceId}`,
            title: item.title.trim(), media_type: isMovie ? "movie" : "tv",
            release_year: year, poster_path: item.poster || null, backdrop_path: item.backdrop || null,
            progress_duration: isMovie ? progress.duration : null,
            progress_watched: isMovie ? progress.watched : null,
            watch_status: isMovie ? getMovieStatus(progress) : getShowStatus(item)
        });
        plan.counts[isMovie ? "movies" : "shows"]++;
        if (isMovie) continue;

        const seasons = item.seasons || {};
        const episodes = item.episodes || {};
        if (typeof seasons !== "object" || Array.isArray(seasons) ||
            typeof episodes !== "object" || Array.isArray(episodes)) {
            throw new Error(`${item.title}: seasons or episodes are malformed.`);
        }
        const seasonById = new Map();
        const seasonNumbers = new Set();
        for (const [seasonKey, season] of Object.entries(seasons)) {
            const id = String(season?.id ?? seasonKey);
            const number = Number(season?.number);
            if (!Number.isInteger(number) || number < 0 || seasonById.has(id) || seasonNumbers.has(number)) {
                throw new Error(`${item.title}: season "${seasonKey}" has a missing or duplicate ID/number.`);
            }
            seasonById.set(id, number);
            seasonNumbers.add(number);
            plan.seasons.push({ source_id: `cinejoy:${sourceId}`, season_number: number, title: season.title || `Season ${number}` });
            plan.counts.seasons++;
        }
        const episodeKeys = new Set();
        for (const [episodeKey, episode] of Object.entries(episodes)) {
            const seasonNumber = seasonById.get(String(episode?.seasonId ?? ""));
            const episodeNumber = Number(episode?.number);
            if (seasonNumber === undefined || !Number.isInteger(episodeNumber) || episodeNumber < 0) {
                throw new Error(`${item.title}: episode "${episodeKey}" does not map to a valid season and episode number.`);
            }
            const key = `${seasonNumber}:${episodeNumber}`;
            if (episodeKeys.has(key)) throw new Error(`${item.title}: duplicate episode ${key}.`);
            episodeKeys.add(key);
            const episodeProgress = getProgress(episode, `${item.title}, S${seasonNumber}E${episodeNumber}`);
            plan.episodes.push({
                source_id: `cinejoy:${sourceId}`, season_number: seasonNumber,
                episode_number: episodeNumber, title: episode.title || null,
                watched: isFullyWatched(episodeProgress), tmdb_episode_id: episode.tmdbId ? String(episode.tmdbId) : null,
                progress_duration: episodeProgress.duration, progress_watched: episodeProgress.watched
            });
            plan.counts.episodes++;
        }
    }
    if (!plan.counts.movies && !plan.counts.shows) throw new Error("No movies or TV shows were found in this file.");
    return plan;
}

function setImportMessage(message, isError = false) {
    importMessage.textContent = message;
    importMessage.style.color = isError ? "#ff8585" : "#a78bfa";
}

chooseFileButton.addEventListener("click", () => {
    cinejoyFileInput.click();
});

// Read and validate the selected JSON file
cinejoyFileInput.addEventListener("change", async () => {
    selectedImportData = null;
    selectedImportPlan = null;
    importButton.disabled = true;
    importPreview.hidden = true;
    importMessage.textContent = "";

    const file = cinejoyFileInput.files[0];

    if (!file) {
        selectedFileName.textContent = "No file selected.";
        return;
    }

    selectedFileName.textContent = file.name;

    try {
        const fileText = await file.text();
        const parsedData = JSON.parse(fileText);

        const plan = normalizeCinejoyExport(parsedData);
        const counts = plan.counts;

        selectedImportData = parsedData;
        selectedImportPlan = plan;

        document.getElementById("preview-movies").textContent = counts.movies;
        document.getElementById("preview-shows").textContent = counts.shows;
        document.getElementById("preview-seasons").textContent = counts.seasons;
        document.getElementById("preview-episodes").textContent = counts.episodes;

        importPreview.hidden = false;
        importButton.disabled = false;

        setImportMessage("All records validated. The preview counts match the records that will be imported.");

    } catch (error) {
        selectedImportData = null;
        setImportMessage(
            error.message || "Could not read this JSON file.",
            true
        );
    }
});

// Divide large imports into smaller batches
function splitIntoBatches(items, batchSize) {
    const batches = [];

    for (let index = 0; index < items.length; index += batchSize) {
        batches.push(items.slice(index, index + batchSize));
    }

    return batches;
}

// Insert or update records in batches
async function upsertInBatches(
    tableName,
    rows,
    conflictColumns,
    batchSize,
    label
) {
    const batches = splitIntoBatches(rows, batchSize);

    for (let index = 0; index < batches.length; index++) {
        setImportMessage(
            `${label}: batch ${index + 1} of ${batches.length}...`
        );

        const { error } = await supabaseClient
            .from(tableName)
            .upsert(batches[index], {
                onConflict: conflictColumns
            });

        if (error) {
            throw new Error(`${label} failed: ${error.message}`);
        }
    }
}

// Retrieve database IDs for imported records (provider-prefixed source IDs).
async function getMediaIdMap(sourceIds) {
    const idMap = new Map();
    const batches = splitIntoBatches(sourceIds, 100);

    for (const batch of batches) {
        const { data, error } = await supabaseClient
            .from("media")
            .select("id, source_id")
            .in("source_id", batch);

        if (error) {
            throw new Error(
                `Could not retrieve imported media: ${error.message}`
            );
        }

        for (const row of data || []) {
            idMap.set(String(row.source_id), row.id);
        }
    }

    return idMap;
}

// Main import process
async function importCinejoyData() {
    if (!selectedImportData || !selectedImportPlan) {
        setImportMessage(
            "Choose a valid Cinejoy JSON file first.",
            true
        );
        return;
    }

    importButton.disabled = true;
    chooseFileButton.disabled = true;

    try {
        setImportMessage("Checking your account...");

        const { data: userData, error: userError } =
            await supabaseClient.auth.getUser();

        if (userError || !userData.user) {
            throw new Error(
                "Your session has expired. Please log in again."
            );
        }

        const userId = userData.user.id;
        setImportMessage("Checking for titles already in your list...");
        const { data: currentRows, error: currentError } = await supabaseClient
            .from("media")
            .select("id,source_id,title,media_type,release_year")
            .order("id", { ascending: true });
        if (currentError) throw new Error(`Could not check your existing list: ${currentError.message}`);

        const existingBySource = new Map();
        const existingByIdentity = new Map();
        for (const row of currentRows || []) {
            if (row.source_id) existingBySource.set(String(row.source_id), row);
            const key = mediaIdentity(row);
            if (!existingByIdentity.has(key)) existingByIdentity.set(key, row);
        }

        const mediaIdMap = new Map();
        const rowsToUpsert = [];
        const reservedIdentities = new Map();
        let alreadyCount = 0;
        const alreadyTypes = { movie: 0, tv: 0 };
        for (const row of selectedImportPlan.media) {
            const identity = mediaIdentity(row);
            const sameSource = existingBySource.get(row.source_id);
            const sameTitle = existingByIdentity.get(identity) || reservedIdentities.get(identity);
            if (sameSource) {
                mediaIdMap.set(row.source_id, sameSource.id);
                rowsToUpsert.push({ ...row, user_id: userId });
                alreadyCount++;
                alreadyTypes[row.media_type]++;
            } else if (sameTitle) {
                if (sameTitle.id) mediaIdMap.set(row.source_id, sameTitle.id);
                alreadyCount++;
                alreadyTypes[row.media_type]++;
            } else {
                rowsToUpsert.push({ ...row, user_id: userId });
                reservedIdentities.set(identity, { source_id: row.source_id });
            }
        }

        // Add genuinely new titles and update records from the same provider.
        await upsertInBatches("media", rowsToUpsert, "user_id,source_id", 100, "Saving movies and shows");

        // Resolve IDs for new media, then map duplicate titles to their one canonical record.
        const pendingIds = rowsToUpsert.map(row => row.source_id);
        const pendingMap = await getMediaIdMap(pendingIds);
        for (const row of rowsToUpsert) {
            const id = pendingMap.get(row.source_id);
            if (id) mediaIdMap.set(row.source_id, id);
        }
        for (const row of selectedImportPlan.media) {
            if (mediaIdMap.has(row.source_id)) continue;
            const match = reservedIdentities.get(mediaIdentity(row));
            const id = match && pendingMap.get(match.source_id);
            if (id) mediaIdMap.set(row.source_id, id);
        }

        if (mediaIdMap.size !== selectedImportPlan.media.length) {
            throw new Error(
                "Some media records could not be matched. You can safely retry the import."
            );
        }

        // Step 2: Import seasons and episodes
        const seasonRows = [];
        for (const row of selectedImportPlan.seasons) {
            const mediaId = mediaIdMap.get(row.source_id);
            if (!mediaId) throw new Error(`Could not match show ${row.source_id}.`);
            seasonRows.push({ media_id: mediaId, season_number: row.season_number, title: row.title });
        }
        const episodeRows = [];
        for (const row of selectedImportPlan.episodes) {
            const mediaId = mediaIdMap.get(row.source_id);
            if (!mediaId) throw new Error(`Could not match show ${row.source_id}.`);
            const { source_id, ...episode } = row;
            episodeRows.push({ media_id: mediaId, ...episode });
        }

        await upsertInBatches(
            "seasons",
            seasonRows,
            "media_id,season_number",
            250,
            "Importing seasons"
        );

        await upsertInBatches(
            "episodes",
            episodeRows,
            "media_id,season_number,episode_number",
            250,
            "Importing episodes"
        );

        const addedCount = selectedImportPlan.media.length - alreadyCount;
        const alreadyParts = [];
        if (alreadyTypes.movie) alreadyParts.push(`${alreadyTypes.movie} movie${alreadyTypes.movie === 1 ? "" : "s"}`);
        if (alreadyTypes.tv) alreadyParts.push(`${alreadyTypes.tv} ${alreadyTypes.tv === 1 ? "series" : "series"}`);
        const duplicateMessage = alreadyCount
            ? ` ${alreadyParts.join(" and ")} ${alreadyCount === 1 ? "is" : "are"} already in the list; kept as one entry.`
            : "";
        setImportMessage(`Import finished. Added ${addedCount} new titles.${duplicateMessage}`);

        loadedUserId = null;
        await loadCollection(userId);

        importButton.textContent = "Import again";

    } catch (error) {
        console.error("Cinejoy import error:", error);

        setImportMessage(
            `${error.message} If some records were already imported, simply retry; matching records will be updated rather than duplicated.`,
            true
        );

    } finally {
        importButton.disabled = false;
        chooseFileButton.disabled = false;
    }
}

// Start importing when the user clicks the button
importButton.addEventListener("click", importCinejoyData);

console.log("Collection authentication and Cinejoy importer are ready!");

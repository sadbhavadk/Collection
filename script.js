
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
const importDropzone = document.getElementById("import-dropzone");
const importDrawer = document.getElementById("import-drawer");
const closeImportButton = document.getElementById("close-import-button");
const chooseFileButton = document.getElementById("choose-file-button");
const importButton = document.getElementById("import-button");
const selectedFileName = document.getElementById("selected-file-name");
const importPreview = document.getElementById("import-preview");
const importMessage = document.getElementById("import-message");
const mediaGrid = document.getElementById("media-grid");
const collectionMessage = document.getElementById("collection-message");
const collectionSearch = document.getElementById("collection-search");
const typeFilter = document.getElementById("type-filter");
const statusFilter = document.getElementById("status-filter");
const collectionEmpty = document.getElementById("collection-empty");
const mediaDialog = document.getElementById("media-dialog");
const mediaDetails = document.getElementById("media-details");
const dialogClose = document.getElementById("dialog-close");
const addMovieButton = document.getElementById("add-movie-button");
const addMovieDialog = document.getElementById("add-movie-dialog");
const addMovieForm = document.getElementById("add-movie-form");
const addMovieMessage = document.getElementById("add-movie-message");
const addMovieClose = document.getElementById("add-movie-close");
const movieSearchButton = document.getElementById("movie-search-button");
const movieSearchResults = document.getElementById("movie-search-results");
const manualMediaType = document.getElementById("manual-media-type");
const manualMovieProgress = document.getElementById("movie-progress-fields");
const manualSeriesProgress = document.getElementById("series-progress-fields");
const themeToggle = document.getElementById("theme-toggle");
const recentMoviesMessage = document.getElementById("recent-movies-message");
const recentMoviesTrack = document.getElementById("recent-movies-track");
const trendingMoviesButton = document.getElementById("trending-movies-button");
const trendingTvButton = document.getElementById("trending-tv-button");
const watchedCountValue = document.getElementById("watched-count-value");
const watchedMovieCount = document.getElementById("watched-movie-count");
const watchedSeriesCount = document.getElementById("watched-series-count");

let selectedImportData = null;
let selectedImportPlan = null;
let collectionRows = [];
let loadedUserId = null;
let trendingType = "movie";
let trendingLoadSequence = 0;

function applyTheme(theme) {
    const selectedTheme = theme === "light" ? "light" : "dark";
    document.body.dataset.theme = selectedTheme;
    const light = selectedTheme === "light";
    themeToggle.innerHTML = light
        ? '<span aria-hidden="true">☾</span><span class="header-icon-label">Dark</span>'
        : '<span aria-hidden="true">☼</span><span class="header-icon-label">Light</span>';
    themeToggle.setAttribute("aria-label", `Switch to ${light ? "dark" : "light"} theme`);
    themeToggle.setAttribute("aria-pressed", String(light));
    localStorage.setItem("collection-theme", selectedTheme);
}

function updateManualTypeFields() {
    const isMovie = manualMediaType.value === "movie";
    const isSeriesInProgress = !isMovie && document.getElementById("movie-status-input").value === "in_progress";
    manualMovieProgress.hidden = !isMovie;
    manualSeriesProgress.hidden = !isSeriesInProgress;
    document.getElementById("series-progress-hint").hidden = isMovie || isSeriesInProgress;
    document.getElementById("movie-watched-input").required = isMovie;
    document.getElementById("series-season-input").required = isSeriesInProgress;
    document.getElementById("series-episode-input").required = isSeriesInProgress;
    movieSearchButton.textContent = isMovie ? "Search movie details online" : "Search series details online";
    document.getElementById("add-movie-title").textContent = isMovie ? "Add a movie" : "Add a series";
    addMovieForm.querySelector("button[type=submit]").textContent = isMovie ? "Save movie" : "Save series";
    document.querySelector("#add-movie-form .metadata-search-row .small-note").textContent = isMovie
        ? "Poster, release year and runtime are filled from the result you choose."
        : "Poster and release year are filled from the series result you choose.";
}

applyTheme(localStorage.getItem("collection-theme") || "dark");
themeToggle.addEventListener("click", () => {
    applyTheme(document.body.dataset.theme === "dark" ? "light" : "dark");
});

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
    if (!window.confirm("Are you sure you want to log out?")) return;
    const { error } = await supabaseClient.auth.signOut();

    if (error) {
        alert(error.message);
    }
});

// Update the screen based on login status
function updateScreen(session) {
    logoutButton.hidden = !session;
    addMovieButton.hidden = !session;
    if (session) {
        authView.hidden = true;
        appView.hidden = false;
    } else {
        authView.hidden = false;
        appView.hidden = true;
    }
}

// Check existing login and listen for authentication changes
supabaseClient.auth.onAuthStateChange((event, session) => {
    updateScreen(session);
    // Defer network work until the auth callback has released its internal lock.
    window.setTimeout(async () => {
        if (session) {
            await loadCollection(session.user.id);
            loadRecentMovies();
        }
        else {
            loadedUserId = null;
            collectionRows = [];
            renderCollection();
        }
    }, 0);
});

function imageUrl(path, size = "w342") {
    if (!path) return "";
    const value = String(path).trim();
    if (value.startsWith("//")) return `https:${value}`;
    if (/^https?:\/\//i.test(value)) return value;
    return `https://image.tmdb.org/t/p/${size}/${value.replace(/^\/+/, "")}`;
}

function statusLabel(status) {
    return ({ watched: "Watched", in_progress: "In progress", to_watch: "To watch" })[status] || "To watch";
}

function formatWatchTime(seconds) {
    const minutes = Math.floor(Math.max(0, Number(seconds) || 0) / 60);
    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;
    if (!hours) return `${minutes} min`;
    return remainingMinutes ? `${hours} hr ${remainingMinutes} min` : `${hours} hr`;
}

function formatClock(seconds) {
    const totalSeconds = Math.max(0, Math.floor(Number(seconds) || 0));
    const minutes = Math.floor(totalSeconds / 60);
    const remainingSeconds = totalSeconds % 60;
    return `${String(minutes).padStart(2, "0")}:${String(remainingSeconds).padStart(2, "0")}`;
}

function parseClock(value) {
    const match = String(value || "").trim().match(/^(\d{1,4}):([0-5]\d)$/);
    return match ? Number(match[1]) * 60 + Number(match[2]) : null;
}

function mediaIdentity(row) {
    const title = String(row.title || "").normalize("NFKC").trim().toLocaleLowerCase().replace(/\s+/g, " ");
    return `${row.media_type}|${row.release_year ?? "?"}|${title}`;
}

function makePoster(path, title, className, fallbackPath = null, onFailure = null) {
    const primaryUrl = imageUrl(path);
    const backupUrl = imageUrl(fallbackPath);
    const url = primaryUrl || backupUrl;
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
        if (backupUrl && url !== backupUrl && img.src !== backupUrl) {
            img.src = backupUrl;
            return;
        }
        if (onFailure) onFailure();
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
    repairMissingPosters();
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
            if (!group.backdrop_path && row.backdrop_path) group.backdrop_path = row.backdrop_path;
            if (row.watch_status === "watched" || (row.watch_status === "in_progress" && group.watch_status === "to_watch")) {
                group.watch_status = row.watch_status;
            }
        } else {
            uniqueRows.set(key, { ...row, mediaIds: [row.id] });
        }
    }
    const watchedRows = [...uniqueRows.values()].filter(row => row.watch_status === "watched");
    watchedCountValue.textContent = watchedRows.length.toLocaleString();
    watchedMovieCount.textContent = watchedRows.filter(row => row.media_type === "movie").length.toLocaleString();
    watchedSeriesCount.textContent = watchedRows.filter(row => row.media_type === "tv").length.toLocaleString();
    const rows = [...uniqueRows.values()].filter(row =>
        (!query || row.title.toLocaleLowerCase().includes(query)) &&
        (type === "all" || row.media_type === type) &&
        (status === "all" || row.watch_status === status)
    );
    mediaGrid.replaceChildren();
    collectionEmpty.hidden = rows.length !== 0;
    collectionEmpty.querySelector("h3").textContent = collectionRows.length
        ? "No matching titles" : "Your collection is empty";
    collectionEmpty.querySelector("p").textContent = collectionRows.length
        ? "Try changing the search or filters." : "Add a movie or series, or import a backup to get started.";

    for (const row of rows) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "media-item";
        button.setAttribute("aria-label", `View ${row.title} details`);

        const posterWrap = document.createElement("div");
        posterWrap.className = "media-poster-wrap";
        posterWrap.append(makePoster(row.poster_path, row.title, "media-poster", row.backdrop_path, () => repairPoster(row)));
        const badge = document.createElement("span");
        badge.className = "status-badge";
        badge.dataset.status = row.watch_status;
        badge.textContent = statusLabel(row.watch_status);
        posterWrap.append(badge);

        const title = document.createElement("h3");
        title.textContent = row.title;
        const meta = document.createElement("p");
        meta.className = "media-meta";
        meta.textContent = [row.media_type === "tv" ? "TV show" : "Movie", row.release_year].filter(Boolean).join(" · ");
        button.append(posterWrap, title, meta);
        if (row.media_type === "movie" && row.watch_status === "in_progress" && row.progress_duration > 0) {
            const cardProgress = document.createElement("div");
            cardProgress.className = "media-card-progress";
            const times = document.createElement("div");
            times.className = "media-card-progress-times";
            const watchedTime = document.createElement("span");
            watchedTime.textContent = `${formatClock(row.progress_watched)} watched`;
            const totalTime = document.createElement("span");
            totalTime.textContent = `${formatClock(row.progress_duration)} total`;
            times.append(watchedTime, totalTime);
            const progress = document.createElement("progress");
            progress.className = "movie-progress media-card-progress-bar";
            progress.max = row.progress_duration;
            progress.value = Math.min(row.progress_duration, Math.max(0, row.progress_watched || 0));
            progress.setAttribute("aria-label", `Watched ${formatClock(row.progress_watched)} of ${formatClock(row.progress_duration)}`);
            cardProgress.append(times, progress);
            button.append(cardProgress);
        }
        button.addEventListener("click", () => openMediaDetails(row));
        mediaGrid.append(button);
    }
}

async function tmdbRequest(path) {
    const response = await fetch(`/api/tmdb/${path}`);
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
        if (response.status === 503) throw new Error("Add a TMDB API token to Cloudflare Pages to enable movie details and recommendations.");
        throw new Error(data.error || "Could not load movie details.");
    }
    return data;
}

function appendTmdbDetail(grid, label, value) {
    if (value === null || value === undefined || value === "" || (Array.isArray(value) && !value.length)) return;
    const item = document.createElement("div");
    item.className = "tmdb-detail-item";
    const term = document.createElement("dt");
    term.textContent = label;
    const description = document.createElement("dd");
    description.textContent = Array.isArray(value) ? value.join(", ") : String(value);
    item.append(term, description);
    grid.append(item);
}

function renderTmdbDetails(section, details) {
    section.replaceChildren();
    const heading = document.createElement("h3");
    heading.textContent = details.media_type === "tv" ? "Series details from TMDb" : "Movie details from TMDb";
    section.append(heading);

    if (details.tagline) {
        const tagline = document.createElement("p");
        tagline.className = "tmdb-tagline";
        tagline.textContent = details.tagline;
        section.append(tagline);
    }
    if (details.overview) {
        const overview = document.createElement("p");
        overview.className = "tmdb-overview";
        overview.textContent = details.overview;
        section.append(overview);
    }

    const date = value => value
        ? new Date(`${value}T12:00:00`).toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" })
        : null;
    const money = value => value > 0
        ? new Intl.NumberFormat(undefined, { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(value)
        : null;
    const grid = document.createElement("dl");
    grid.className = "tmdb-detail-grid";
    appendTmdbDetail(grid, "Genres", details.genres);
    appendTmdbDetail(grid, details.media_type === "tv" ? "First aired" : "Release date", date(details.release_date));
    appendTmdbDetail(grid, "Last aired", date(details.last_release_date));
    appendTmdbDetail(grid, "Runtime", details.duration ? `${details.duration} minutes` : null);
    appendTmdbDetail(grid, "Episode length", details.episode_runtimes?.length ? `${details.episode_runtimes.join(", ")} minutes` : null);
    appendTmdbDetail(grid, "Rating", details.rating ? `${details.rating.toFixed(1)} / 10${details.vote_count ? ` (${details.vote_count.toLocaleString()} votes)` : ""}` : null);
    appendTmdbDetail(grid, "Certification", details.certification);
    appendTmdbDetail(grid, "Status", details.status);
    appendTmdbDetail(grid, "Original title", details.original_title);
    appendTmdbDetail(grid, "Original language", details.original_language?.toUpperCase());
    appendTmdbDetail(grid, "Spoken languages", details.spoken_languages);
    appendTmdbDetail(grid, details.media_type === "tv" ? "Creators" : "Director", details.media_type === "tv" ? details.creators : details.directors);
    appendTmdbDetail(grid, "Writers", details.writers);
    appendTmdbDetail(grid, "Cast", details.cast?.map(person => person.character ? `${person.name} as ${person.character}` : person.name));
    appendTmdbDetail(grid, "Production companies", details.production_companies);
    appendTmdbDetail(grid, "Production countries", details.production_countries);
    appendTmdbDetail(grid, "Budget", money(details.budget));
    appendTmdbDetail(grid, "Revenue", money(details.revenue));
    appendTmdbDetail(grid, "Popularity", details.popularity ? details.popularity.toFixed(1) : null);
    appendTmdbDetail(grid, "Networks", details.networks);
    appendTmdbDetail(grid, "Seasons", details.season_count);
    appendTmdbDetail(grid, "Episodes", details.episode_count);
    appendTmdbDetail(grid, "Keywords", details.keywords);
    section.append(grid);

    const links = document.createElement("div");
    links.className = "tmdb-detail-links";
    const addLink = (label, href) => {
        if (!href) return;
        const link = document.createElement("a");
        link.href = href;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.textContent = label;
        links.append(link);
    };
    addLink("Watch trailer", details.trailer);
    addLink("Official website", details.homepage);
    addLink("IMDb", details.imdb_id ? `https://www.imdb.com/title/${encodeURIComponent(details.imdb_id)}/` : null);
    if (links.childElementCount) section.append(links);
}

async function loadTmdbDetails(row, section) {
    const type = row.media_type === "tv" ? "tv" : "movie";
    try {
        const params = new URLSearchParams({ type, query: row.title });
        const search = await tmdbRequest(`search?${params}`);
        const normalize = value => String(value || "").normalize("NFKC").trim().toLocaleLowerCase().replace(/\s+/g, " ");
        const matches = (search.results || []).filter(item => normalize(item.title) === normalize(row.title));
        const match = row.release_year
            ? matches.find(item => item.year === Number(row.release_year))
            : matches[0];
        if (!match) throw new Error("No exact title and year match was found on TMDb.");
        const detailParams = new URLSearchParams({ id: String(match.id), type });
        const details = await tmdbRequest(`details?${detailParams}`);
        renderTmdbDetails(section, details);
        return details;
    } catch (error) {
        const message = document.createElement("p");
        message.className = "small-note";
        message.textContent = `TMDb details could not be loaded: ${error.message}`;
        section.replaceChildren(message);
        return null;
    }
}

async function loadRecentMovies(type = trendingType) {
    const requestSequence = ++trendingLoadSequence;
    const typeLabel = type === "tv" ? "TV series" : "movies";
    recentMoviesMessage.textContent = `Loading trending ${typeLabel}…`;
    try {
        const params = new URLSearchParams({ type });
        const data = await tmdbRequest(`trending?${params}`);
        if (requestSequence !== trendingLoadSequence) return;
        recentMoviesTrack.replaceChildren();
        const candidates = (data.results || []).filter(movie => !collectionRows.some(row =>
            row.media_type === type &&
            String(row.title).trim().toLocaleLowerCase() === String(movie.title).trim().toLocaleLowerCase() &&
            (!row.release_year || !movie.year || row.release_year === movie.year)
        ));
        for (const movie of candidates) {
            const card = document.createElement("a");
            card.className = "recent-movie-card";
            card.href = `https://www.themoviedb.org/${type}/${movie.id}`;
            card.target = "_blank";
            card.rel = "noreferrer";
            card.setAttribute("aria-label", `View ${movie.title} on TMDB`);
            card.append(makePoster(movie.poster || movie.backdrop, movie.title, "recent-movie-poster"));
            const title = document.createElement("h3");
            title.textContent = movie.title;
            const release = document.createElement("p");
            release.className = "recent-movie-release";
            release.textContent = movie.release_date
                ? new Date(`${movie.release_date}T12:00:00`).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })
                : "Trending today";
            const rating = document.createElement("span");
            rating.className = "recent-movie-rating";
            rating.textContent = movie.rating ? `★ ${movie.rating.toFixed(1)}` : "New";
            card.append(title, release, rating);
            recentMoviesTrack.append(card);
        }
        recentMoviesMessage.textContent = candidates.length
            ? `${type === "tv" ? "TV series" : "Movies"} trending on TMDb today.`
            : `No trending ${typeLabel} are available right now.`;
    } catch (error) {
        if (requestSequence !== trendingLoadSequence) return;
        recentMoviesTrack.replaceChildren();
        recentMoviesMessage.replaceChildren(document.createTextNode(`${error.message} `));
        if (error.message.includes("TMDB API token")) {
            const link = document.createElement("a");
            link.href = "https://developer.themoviedb.org/docs/getting-started";
            link.target = "_blank";
            link.rel = "noreferrer";
            link.textContent = "Get a TMDB token";
            recentMoviesMessage.append(link);
        }
    }
}

function setTrendingType(type) {
    trendingType = type === "tv" ? "tv" : "movie";
    const isMovies = trendingType === "movie";
    trendingMoviesButton.setAttribute("aria-pressed", String(isMovies));
    trendingTvButton.setAttribute("aria-pressed", String(!isMovies));
    loadRecentMovies(trendingType);
}

let posterRepairStartedFor = null;
const posterRepairTried = new Set();
async function repairPoster(row) {
    if (!loadedUserId || posterRepairTried.has(row.id)) return;
    posterRepairTried.add(row.id);
    try {
        const params = new URLSearchParams({ type: row.media_type === "tv" ? "tv" : "movie", query: row.title });
        const data = await tmdbRequest(`search?${params}`);
        const normalize = text => String(text || "").normalize("NFKC").trim().toLocaleLowerCase().replace(/\s+/g, " ");
        const exact = (data.results || []).filter(item => normalize(item.title) === normalize(row.title));
        const result = exact.find(item => !row.release_year || item.year === row.release_year) || exact[0] || data.results?.[0];
        if (!result || !(result.poster || result.backdrop)) return;
        const ids = row.mediaIds || [row.id];
        const update = {
            poster_path: result.poster || result.backdrop,
            backdrop_path: row.backdrop_path || result.backdrop
        };
        const { error } = await supabaseClient.from("media").update(update).in("id", ids);
        if (error) return;
        const idSet = new Set(ids);
        collectionRows = collectionRows.map(item => idSet.has(item.id) ? { ...item, ...update } : item);
        Object.assign(row, update);
        renderCollection();
    } catch {
        // Keep the text fallback when TMDB is unavailable or not configured.
    }
}

async function repairMissingPosters() {
    if (!loadedUserId || posterRepairStartedFor === loadedUserId) return;
    posterRepairStartedFor = loadedUserId;
    for (const row of collectionRows.filter(item => !item.poster_path).slice(0, 12)) {
        await repairPoster(row);
    }
}

trendingMoviesButton.addEventListener("click", () => setTrendingType("movie"));
trendingTvButton.addEventListener("click", () => setTrendingType("tv"));

async function openMediaDetails(row) {
    mediaDetails.replaceChildren();
    const heading = document.createElement("div");
    heading.className = "detail-heading";
    const poster = makePoster(row.poster_path, row.title, "detail-poster", row.backdrop_path, () => repairPoster(row));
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
    state.dataset.status = row.watch_status;
    state.textContent = statusLabel(row.watch_status);
    copy.append(title, meta, state);
    if (row.media_type === "movie" && row.watch_status === "in_progress" && row.progress_duration > 0) {
        const progress = document.createElement("progress");
        progress.className = "movie-progress";
        progress.max = row.progress_duration;
        progress.value = Math.min(row.progress_duration, Math.max(0, row.progress_watched || 0));
        progress.setAttribute("aria-label", "Movie watch progress");
        copy.append(progress);
    } else if (row.media_type === "movie" && row.watch_status === "in_progress" && row.progress_watched > 0) {
        const watchedTo = document.createElement("p");
        watchedTo.className = "detail-progress-time";
        watchedTo.textContent = `Watched up to ${formatWatchTime(row.progress_watched)}`;
        copy.append(watchedTo);
    }
    if (row.media_type === "movie") {
        const editForm = document.createElement("form");
        editForm.className = "edit-watch-time-form";
        const editLabel = document.createElement("label");
        editLabel.textContent = "Watched up to (MM:SS)";
        const editInput = document.createElement("input");
        editInput.type = "text";
        editInput.inputMode = "text";
        editInput.pattern = "[0-9]{1,4}:[0-5][0-9]";
        editInput.placeholder = "00:00";
        editInput.value = formatClock(row.progress_watched);
        editInput.required = true;
        const editButton = document.createElement("button");
        editButton.type = "submit";
        editButton.className = "secondary-button";
        editButton.textContent = "Update time";
        const editMessage = document.createElement("p");
        editMessage.className = "message";
        editMessage.setAttribute("aria-live", "polite");
        editLabel.append(editInput);
        editForm.append(editLabel, editButton, editMessage);
        editForm.addEventListener("submit", async event => {
            event.preventDefault();
            editMessage.textContent = "";
            const seconds = parseClock(editInput.value);
            if (seconds === null) {
                editMessage.textContent = "Enter time as minutes:seconds, for example 12:45.";
                return;
            }
            if (row.progress_duration > 0 && seconds > row.progress_duration) {
                editMessage.textContent = `Watch time cannot exceed ${formatClock(row.progress_duration)}.`;
                return;
            }
            editButton.disabled = true;
            try {
                let status = seconds === 0 ? "to_watch" : "in_progress";
                if (row.progress_duration > 0 && seconds >= row.progress_duration) status = "watched";
                const ids = row.mediaIds || [row.id];
                const { error } = await supabaseClient.from("media").update({
                    progress_watched: seconds,
                    watch_status: status
                }).in("id", ids);
                if (error) throw new Error(error.message);
                const idSet = new Set(ids);
                collectionRows = collectionRows.map(item => idSet.has(item.id)
                    ? { ...item, progress_watched: seconds, watch_status: status }
                    : item);
                row.progress_watched = seconds;
                row.watch_status = status;
                renderCollection();
                await openMediaDetails(row);
            } catch (error) {
                editMessage.textContent = `Could not update watch time: ${error.message}`;
                editButton.disabled = false;
            }
        });
        copy.append(editForm);
    }
    heading.append(poster, copy);
    const statusControl = document.createElement("div");
    statusControl.className = "status-control";
    const statusControlLabel = document.createElement("span");
    statusControlLabel.className = "status-control-label";
    statusControlLabel.textContent = "Watch status";
    const statusToggle = document.createElement("div");
    statusToggle.className = "status-toggle";
    statusToggle.setAttribute("role", "group");
    statusToggle.setAttribute("aria-label", "Change watch status");
    const statusMessage = document.createElement("p");
    statusMessage.className = "message";
    statusMessage.setAttribute("aria-live", "polite");

    for (const [nextStatus, label] of [["to_watch", "To watch"], ["in_progress", "In progress"], ["watched", "Watched"]]) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "status-toggle-option";
        button.textContent = label;
        button.setAttribute("aria-pressed", String(row.watch_status === nextStatus));
        button.addEventListener("click", async () => {
            if (row.watch_status === nextStatus) return;
            statusToggle.querySelectorAll("button").forEach(action => { action.disabled = true; });
            statusMessage.textContent = "Updating status…";
            const ids = row.mediaIds || [row.id];
            const update = { watch_status: nextStatus };
            if (row.media_type === "movie") {
                if (nextStatus === "in_progress" || nextStatus === "to_watch") {
                    update.progress_watched = 0;
                } else if (nextStatus === "watched" && row.progress_duration > 0) {
                    update.progress_watched = row.progress_duration;
                }
            }
            try {
                const { data, error } = await supabaseClient
                    .from("media")
                    .update(update)
                    .in("id", ids)
                    .select("id");
                if (error) throw error;
                if ((data || []).length !== ids.length) throw new Error("No matching titles were updated. Check your account access and try again.");

                const idSet = new Set(ids);
                collectionRows = collectionRows.map(item => idSet.has(item.id) ? { ...item, ...update } : item);
                Object.assign(row, update);
                renderCollection();
                await openMediaDetails(row);
            } catch (error) {
                statusMessage.textContent = `Could not update status: ${error.message}`;
                statusToggle.querySelectorAll("button").forEach(action => { action.disabled = false; });
            }
        });
        statusToggle.append(button);
    }
    statusControl.append(statusControlLabel, statusToggle, statusMessage);
    const tmdbSection = document.createElement("section");
    tmdbSection.className = "tmdb-detail-section";
    const tmdbLoading = document.createElement("p");
    tmdbLoading.className = "small-note";
    tmdbLoading.textContent = "Loading details from TMDb…";
    tmdbSection.append(tmdbLoading);
    mediaDetails.append(heading, statusControl, tmdbSection);
    const tmdbDetailsPromise = loadTmdbDetails(row, tmdbSection);

    const removeButton = document.createElement("button");
    removeButton.type = "button";
    removeButton.className = "remove-media-button";
    removeButton.textContent = "Remove from collection";
    removeButton.addEventListener("click", () => removeMedia(row));
    mediaDetails.append(removeButton);

    if (row.media_type === "tv") {
        const seasonSection = document.createElement("section");
        seasonSection.className = "season-list";
        const seasonHeading = document.createElement("h3");
        seasonHeading.textContent = "Seasons and episodes";
        const seasonLoading = document.createElement("p");
        seasonLoading.className = "small-note";
        seasonLoading.textContent = "Loading all aired episodes…";
        seasonSection.append(seasonHeading, seasonLoading);
        mediaDetails.append(seasonSection);
        if (!mediaDialog.open) mediaDialog.showModal();

        const [seasonResult, episodeResult, tmdbDetails] = await Promise.all([
            supabaseClient.from("seasons").select("id,season_number,title").in("media_id", row.mediaIds || [row.id]).order("season_number"),
            supabaseClient.from("episodes").select("id,media_id,season_number,episode_number,title,watched,progress_duration,progress_watched,tmdb_episode_id").in("media_id", row.mediaIds || [row.id]).order("season_number").order("episode_number"),
            tmdbDetailsPromise
        ]);
        if (seasonResult.error || episodeResult.error) {
            const error = document.createElement("p");
            error.textContent = `Could not load episode details: ${(seasonResult.error || episodeResult.error).message}`;
            seasonLoading.replaceWith(error);
        } else {
            const localEpisodes = new Map();
            for (const episode of episodeResult.data || []) {
                const episodeKey = `${episode.season_number}:${episode.episode_number}`;
                const existing = localEpisodes.get(episodeKey);
                const complete = episode.watched || (episode.progress_duration > 0 && episode.progress_watched >= episode.progress_duration);
                const existingComplete = existing?.watched || (existing?.progress_duration > 0 && existing.progress_watched >= existing.progress_duration);
                if (!existing || (complete && !existingComplete) || (complete === existingComplete && episode.progress_watched > (existing.progress_watched || 0))) {
                    localEpisodes.set(episodeKey, episode);
                }
            }

            let catalogSeasons = [];
            let catalogError = null;
            if (tmdbDetails?.id) {
                try {
                    const params = new URLSearchParams({ id: String(tmdbDetails.id) });
                    const catalog = await tmdbRequest(`episodes?${params}`);
                    catalogSeasons = catalog.seasons || [];
                } catch (error) {
                    catalogError = error;
                }
            }

            const seasonMap = new Map();
            for (const season of catalogSeasons) {
                seasonMap.set(Number(season.season_number), { ...season, episodes: season.episodes || [] });
            }
            for (const season of seasonResult.data || []) {
                if (!seasonMap.has(Number(season.season_number))) {
                    seasonMap.set(Number(season.season_number), { ...season, episodes: [] });
                }
            }
            for (const episode of localEpisodes.values()) {
                if (!seasonMap.has(Number(episode.season_number))) {
                    seasonMap.set(Number(episode.season_number), { season_number: Number(episode.season_number), title: `Season ${episode.season_number}`, episodes: [] });
                }
            }

            const airedCatalogEpisodes = catalogSeasons.flatMap(season => season.episodes || []);
            const watchedCatalogCount = airedCatalogEpisodes.filter(episode => {
                const local = localEpisodes.get(`${episode.season_number}:${episode.episode_number}`);
                return local && (local.watched || (local.progress_duration > 0 && local.progress_watched >= local.progress_duration));
            }).length;
            if (airedCatalogEpisodes.length > 0 && watchedCatalogCount < airedCatalogEpisodes.length && row.watch_status === "watched") {
                const ids = row.mediaIds || [row.id];
                const { data, error } = await supabaseClient.from("media").update({ watch_status: "in_progress" }).in("id", ids).select("id");
                if (!error && (data || []).length === ids.length) {
                    row.watch_status = "in_progress";
                    collectionRows = collectionRows.map(item => ids.includes(item.id) ? { ...item, watch_status: "in_progress" } : item);
                    state.dataset.status = "in_progress";
                    state.textContent = statusLabel("in_progress");
                    statusToggle.querySelectorAll("button").forEach(button => button.setAttribute("aria-pressed", String(button.textContent === "In progress")));
                    renderCollection();
                } else {
                    statusMessage.textContent = "Episodes remain unwatched, but the series status could not be updated.";
                }
            }

            seasonLoading.remove();
            if (catalogError) {
                const note = document.createElement("p");
                note.className = "small-note";
                note.textContent = "TMDb episode data is unavailable. Showing episodes saved in your collection.";
                seasonSection.append(note);
            }

            const sortedSeasons = [...seasonMap.values()].sort((a, b) => Number(a.season_number) - Number(b.season_number));
            for (const season of sortedSeasons) {
                const details = document.createElement("details");
                const summary = document.createElement("summary");
                const seasonNumber = Number(season.season_number);
                const episodes = new Map();
                for (const episode of season.episodes || []) {
                    const number = Number(episode.episode_number);
                    const local = localEpisodes.get(`${seasonNumber}:${number}`);
                    episodes.set(number, { ...episode, season_number: seasonNumber, local });
                }
                for (const [key, local] of localEpisodes) {
                    if (Number(local.season_number) === seasonNumber && !episodes.has(Number(local.episode_number))) {
                        episodes.set(Number(local.episode_number), { episode_number: Number(local.episode_number), title: local.title || "Untitled episode", season_number: seasonNumber, local });
                    }
                }
                const orderedEpisodes = [...episodes.values()].sort((a, b) => a.episode_number - b.episode_number);
                const remainingCount = orderedEpisodes.filter(episode => {
                    const local = episode.local;
                    return !local || !(local.watched || (local.progress_duration > 0 && local.progress_watched >= local.progress_duration));
                }).length;
                summary.textContent = `${season.title || `Season ${seasonNumber}`} · ${orderedEpisodes.length} episodes · ${remainingCount} remaining`;
                const list = document.createElement("ul");
                list.className = "episode-list";
                for (const episode of orderedEpisodes) {
                    const item = document.createElement("li");
                    const episodeTitle = document.createElement("span");
                    episodeTitle.textContent = `${episode.episode_number}. ${episode.title || "Untitled episode"}${episode.air_date ? ` · ${new Date(`${episode.air_date}T12:00:00`).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}` : ""}`;
                    const local = episode.local;
                    const complete = local?.watched || (local?.progress_duration > 0 && local.progress_watched >= local.progress_duration);
                    const partial = local?.progress_watched > 0 && !complete;
                    const episodeStatus = document.createElement("select");
                    episodeStatus.className = "episode-status-select";
                    episodeStatus.setAttribute("aria-label", `Season ${seasonNumber}, episode ${episode.episode_number} status`);
                    for (const [value, label] of [["to_watch", "To watch"], ["in_progress", "In progress"], ["watched", "Watched"]]) {
                        const option = document.createElement("option");
                        option.value = value;
                        option.textContent = label;
                        episodeStatus.append(option);
                    }
                    episodeStatus.value = complete ? "watched" : partial ? "in_progress" : "to_watch";
                    episodeStatus.addEventListener("change", async () => {
                        const nextStatus = episodeStatus.value;
                        episodeStatus.disabled = true;
                        try {
                            const mediaId = local?.media_id || row.id;
                            const update = {
                                media_id: mediaId,
                                season_number: seasonNumber,
                                episode_number: Number(episode.episode_number),
                                title: episode.title || local?.title || null,
                                tmdb_episode_id: episode.id ? String(episode.id) : (local?.tmdb_episode_id || null),
                                watched: nextStatus === "watched",
                                progress_duration: local?.progress_duration ?? null,
                                progress_watched: nextStatus === "watched"
                                    ? (local?.progress_duration || local?.progress_watched || 1)
                                    : nextStatus === "in_progress"
                                        ? (local?.progress_watched || 1)
                                        : 0
                            };
                            const { error } = await supabaseClient.from("episodes").upsert(update, { onConflict: "media_id,season_number,episode_number" });
                            if (error) throw error;
                            if (local) Object.assign(local, update);
                            else {
                                const saved = { ...update };
                                localEpisodes.set(`${seasonNumber}:${episode.episode_number}`, saved);
                                episode.local = saved;
                            }
                            summary.textContent = `${season.title || `Season ${seasonNumber}`} · ${orderedEpisodes.length} episodes · ${orderedEpisodes.filter(item => {
                                const saved = item.local;
                                return !saved || !(saved.watched || (saved.progress_duration > 0 && saved.progress_watched >= saved.progress_duration));
                            }).length} remaining`;
                        } catch (error) {
                            episodeStatus.value = complete ? "watched" : partial ? "in_progress" : "to_watch";
                            const statusMessage = document.createElement("p");
                            statusMessage.className = "small-note";
                            statusMessage.textContent = `Could not update episode: ${error.message}`;
                            seasonSection.prepend(statusMessage);
                        } finally {
                            episodeStatus.disabled = false;
                        }
                    });
                    item.append(episodeTitle, episodeStatus);
                    list.append(item);
                }
                details.append(summary, list);
                seasonSection.append(details);
            }
            if (!sortedSeasons.length) {
                const empty = document.createElement("p");
                empty.className = "small-note";
                empty.textContent = "No season or episode information is available.";
                seasonSection.append(empty);
            }
        }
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

addMovieButton.addEventListener("click", () => {
    addMovieMessage.textContent = "";
    movieSearchResults.replaceChildren();
    updateManualTypeFields();
    addMovieDialog.showModal();
    document.getElementById("movie-title-input").focus();
});
addMovieClose.addEventListener("click", () => addMovieDialog.close());
manualMediaType.addEventListener("change", updateManualTypeFields);
manualMediaType.addEventListener("change", () => {
    movieSearchResults.replaceChildren();
    for (const fieldId of ["movie-year-input", "movie-poster-input", "movie-backdrop-input", "movie-duration-input"]) {
        document.getElementById(fieldId).value = "";
    }
});
document.getElementById("movie-status-input").addEventListener("change", updateManualTypeFields);
document.getElementById("movie-title-input").addEventListener("input", () => {
    for (const fieldId of ["movie-year-input", "movie-poster-input", "movie-backdrop-input", "movie-duration-input"]) {
        document.getElementById(fieldId).value = "";
    }
});

movieSearchButton.addEventListener("click", async () => {
    const query = document.getElementById("movie-title-input").value.trim();
    movieSearchResults.replaceChildren();
    if (!query) {
        addMovieMessage.textContent = "Enter a movie name before searching.";
        return;
    }
    addMovieMessage.textContent = "Searching movie details…";
    movieSearchButton.disabled = true;
    try {
        const params = new URLSearchParams({ type: manualMediaType.value, query });
        const data = await tmdbRequest(`search?${params}`);
        if (!data.results?.length) {
            addMovieMessage.textContent = `No online matches found. You can still save the ${manualMediaType.value === "movie" ? "movie" : "series"} by name.`;
            return;
        }
        addMovieMessage.textContent = "Choose the matching movie to fill in its details.";
        for (const result of data.results) {
            const option = document.createElement("button");
            option.type = "button";
            option.className = "movie-search-result";
            option.setAttribute("aria-pressed", "false");
            if (result.poster || result.backdrop) {
                const image = document.createElement("img");
                image.src = result.poster || result.backdrop;
                image.alt = `${result.title} poster`;
                image.loading = "lazy";
                image.onerror = () => image.remove();
                option.append(image);
            }
            const copy = document.createElement("span");
            copy.className = "movie-search-result-copy";
            const name = document.createElement("strong");
            name.textContent = result.title;
            const details = document.createElement("span");
            details.textContent = [result.year, result.overview].filter(Boolean).join(" · ");
            copy.append(name, details);
            option.append(copy);
            option.addEventListener("click", async () => {
                document.getElementById("movie-title-input").value = result.title;
                document.getElementById("movie-year-input").value = result.year || "";
                document.getElementById("movie-poster-input").value = result.poster || "";
                document.getElementById("movie-backdrop-input").value = result.backdrop || "";
                document.getElementById("movie-duration-input").value = "";
                for (const sibling of movieSearchResults.querySelectorAll(".movie-search-result")) sibling.setAttribute("aria-pressed", "false");
                option.setAttribute("aria-pressed", "true");
                addMovieMessage.textContent = `Selected ${result.title}${result.year ? ` (${result.year})` : ""}. Loading runtime…`;
                if (manualMediaType.value === "movie") {
                    const saveButton = addMovieForm.querySelector("button[type=submit]");
                    saveButton.disabled = true;
                    try {
                        const params = new URLSearchParams({ id: result.id, type: "movie" });
                        const fullDetails = await tmdbRequest(`details?${params}`);
                        document.getElementById("movie-duration-input").value = fullDetails.duration || "";
                        document.getElementById("movie-backdrop-input").value = fullDetails.backdrop || result.backdrop || "";
                    } catch {
                        // Keep the poster and release year even if runtime lookup fails.
                    } finally {
                        saveButton.disabled = false;
                    }
                }
                addMovieMessage.textContent = `Selected ${result.title}${result.year ? ` (${result.year})` : ""}.`;
            });
            movieSearchResults.append(option);
        }
    } catch (error) {
        addMovieMessage.textContent = `${error.message} You can still save it by name.`;
    } finally {
        movieSearchButton.disabled = false;
    }
});

async function removeMedia(row) {
    const ids = row.mediaIds || [row.id];
    if (!window.confirm(`Remove “${row.title}” from your collection? This also removes its saved progress.`)) return;
    const removeButton = mediaDetails.querySelector(".remove-media-button");
    if (removeButton) removeButton.disabled = true;
    try {
        const children = await supabaseClient.from("episodes").delete().in("media_id", ids);
        if (children.error) throw new Error(`Could not remove episode data: ${children.error.message}`);
        const seasons = await supabaseClient.from("seasons").delete().in("media_id", ids);
        if (seasons.error) throw new Error(`Could not remove season data: ${seasons.error.message}`);
        const { error } = await supabaseClient.from("media").delete().in("id", ids);
        if (error) throw new Error(`Could not remove this title: ${error.message}`);
        const idSet = new Set(ids);
        collectionRows = collectionRows.filter(item => !idSet.has(item.id));
        mediaDialog.close();
        renderCollection();
        collectionMessage.textContent = `Removed “${row.title}” from your collection.`;
        collectionMessage.hidden = false;
    } catch (error) {
        const message = document.createElement("p");
        message.className = "message";
        message.setAttribute("role", "alert");
        message.textContent = error.message;
        mediaDetails.append(message);
        if (removeButton) removeButton.disabled = false;
    }
}

addMovieForm.addEventListener("submit", async event => {
    event.preventDefault();
    addMovieMessage.textContent = "";

    const title = document.getElementById("movie-title-input").value.trim();
    const mediaType = manualMediaType.value;
    const isMovie = mediaType === "movie";
    if (!title) {
        addMovieMessage.textContent = "Enter a title.";
        return;
    }
    const yearValue = document.getElementById("movie-year-input").value;
    const releaseYear = yearValue ? Number(yearValue) : null;
    const normalizedTitle = value => String(value || "").normalize("NFKC").trim().toLocaleLowerCase().replace(/\s+/g, " ");
    if (collectionRows.some(row => row.media_type === mediaType &&
        normalizedTitle(row.title) === normalizedTitle(title) &&
        (releaseYear === null || row.release_year === null || row.release_year === releaseYear))) {
        addMovieMessage.textContent = `“${title}” is already in your ${isMovie ? "movie" : "series"} list.`;
        return;
    }

    const posterValue = document.getElementById("movie-poster-input").value.trim();
    let posterPath = null;
    if (posterValue) {
        try {
            const posterUrl = new URL(posterValue);
            if (posterUrl.protocol !== "https:" && posterUrl.protocol !== "http:") throw new Error();
            posterPath = posterUrl.href;
        } catch {
            addMovieMessage.textContent = "Enter a valid http or https poster URL.";
            return;
        }
    }

    const watchedValue = document.getElementById("movie-watched-input").value;
    const durationValue = document.getElementById("movie-duration-input").value;
    const durationMinutes = isMovie && durationValue !== "" ? Number(durationValue) : null;
    const watchedSeconds = isMovie ? parseClock(watchedValue) : null;
    const seasonNumber = isMovie ? null : Number(document.getElementById("series-season-input").value);
    const episodeNumber = isMovie ? null : Number(document.getElementById("series-episode-input").value);
    if ((durationMinutes !== null && (!Number.isInteger(durationMinutes) || durationMinutes < 1)) ||
        (isMovie && watchedSeconds === null) ||
        (durationMinutes !== null && watchedSeconds > durationMinutes * 60)) {
        addMovieMessage.textContent = "Enter watch time as minutes:seconds (for example 12:45), within the movie length.";
        return;
    }
    if (releaseYear !== null && (!Number.isInteger(releaseYear) || releaseYear < 1800 || releaseYear > 3000)) {
        addMovieMessage.textContent = "Enter a valid release year.";
        return;
    }
    const watchStatus = document.getElementById("movie-status-input").value;
    if (!isMovie && watchStatus === "in_progress" &&
        (!Number.isInteger(seasonNumber) || seasonNumber < 1 || !Number.isInteger(episodeNumber) || episodeNumber < 1)) {
        addMovieMessage.textContent = "Choose the season and episode you are currently watching.";
        return;
    }

    const durationSeconds = durationMinutes === null ? null : durationMinutes * 60;

    const submitButton = addMovieForm.querySelector("button[type=submit]");
    submitButton.disabled = true;
    try {
        const { data: authData, error: authError } = await supabaseClient.auth.getUser();
        if (authError || !authData.user) throw new Error("Your session expired. Log in again to add a movie.");

        const { data, error } = await supabaseClient.from("media").insert({
            user_id: authData.user.id,
            source_id: null,
            title,
            media_type: mediaType,
            release_year: releaseYear,
            poster_path: posterPath,
            backdrop_path: document.getElementById("movie-backdrop-input").value || null,
            watch_status: watchStatus,
            progress_duration: durationSeconds,
            progress_watched: isMovie ? watchedSeconds : null
        }).select("id,title,media_type,release_year,poster_path,backdrop_path,watch_status,progress_duration,progress_watched,source_id").single();
        if (error) {
            if (error.code === "23505") throw new Error(`“${title}” is already in your ${isMovie ? "movie" : "series"} list.`);
            throw new Error(`Could not save the ${isMovie ? "movie" : "series"}: ${error.message}`);
        }

        if (!isMovie && watchStatus === "in_progress") {
            const { error: seasonError } = await supabaseClient.from("seasons").insert({
                media_id: data.id,
                season_number: seasonNumber,
                title: `Season ${seasonNumber}`
            });
            if (seasonError) {
                await supabaseClient.from("media").delete().eq("id", data.id);
                throw new Error(`Could not save the series season: ${seasonError.message}`);
            }
            const { error: episodeError } = await supabaseClient.from("episodes").insert({
                media_id: data.id,
                season_number: seasonNumber,
                episode_number: episodeNumber,
                title: null,
                watched: false,
                progress_duration: null,
                progress_watched: 1
            });
            if (episodeError) {
                await supabaseClient.from("seasons").delete().eq("media_id", data.id);
                await supabaseClient.from("media").delete().eq("id", data.id);
                throw new Error(`Could not save the current episode: ${episodeError.message}`);
            }
        }

        collectionRows.push(data);
        collectionSearch.value = "";
        typeFilter.value = "all";
        statusFilter.value = "all";
        renderCollection();
        collectionMessage.textContent = `Added “${title}” to your collection.`;
        collectionMessage.hidden = false;
        addMovieForm.reset();
        updateManualTypeFields();
        addMovieDialog.close();
    } catch (error) {
        addMovieMessage.textContent = error.message;
    } finally {
        submitButton.disabled = false;
    }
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
    importMessage.dataset.error = String(isError);
}

chooseFileButton.addEventListener("click", () => {
    cinejoyFileInput.click();
});
closeImportButton.addEventListener("click", () => {
    importDrawer.open = false;
    importDrawer.querySelector("summary").focus();
});
importDropzone.addEventListener("click", () => cinejoyFileInput.click());
importDropzone.addEventListener("keydown", event => {
    if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        cinejoyFileInput.click();
    }
});
for (const eventName of ["dragenter", "dragover"]) {
    importDropzone.addEventListener(eventName, event => {
        event.preventDefault();
        importDropzone.classList.add("is-dragging");
    });
}
for (const eventName of ["dragleave", "drop"]) {
    importDropzone.addEventListener(eventName, event => {
        event.preventDefault();
        importDropzone.classList.remove("is-dragging");
    });
}
importDropzone.addEventListener("drop", event => {
    const file = [...(event.dataTransfer?.files || [])].find(item => /\.json$/i.test(item.name) || item.type === "application/json");
    if (!file) {
        selectedFileName.textContent = "Choose a .json backup file.";
        setImportMessage("Only JSON backup files can be imported.", true);
        return;
    }
    loadImportFile(file);
});

// Read and validate a selected or dropped JSON file
async function loadImportFile(file) {
    selectedImportData = null;
    selectedImportPlan = null;
    importButton.disabled = true;
    importPreview.hidden = true;
    importMessage.textContent = "";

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
}

cinejoyFileInput.addEventListener("change", () => loadImportFile(cinejoyFileInput.files[0]));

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

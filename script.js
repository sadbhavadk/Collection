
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

let selectedImportData = null;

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
});

// ------------------------------
// Cinejoy import
// ------------------------------

function getProgress(record) {
    const progress = record?.progress || {};

    const duration = Number(progress.duration) || 0;
    const watched = Number(progress.watched) || 0;

    return {
        duration: Number.isFinite(duration) && duration > 0 ? duration : null,
        watched: Number.isFinite(watched) && watched > 0 ? watched : 0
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

    if (episodes.length === 0) {
        return "to_watch";
    }

    const progressList = episodes.map(getProgress);
    const allComplete = progressList.every(isFullyWatched);
    const anyProgress = progressList.some(progress => progress.watched > 0);

    if (allComplete) {
        return "watched";
    }

    if (anyProgress) {
        return "in_progress";
    }

    return "to_watch";
}

function countImportItems(data) {
    const records = Object.entries(data.watchProgress);

    let movies = 0;
    let shows = 0;
    let seasons = 0;
    let episodes = 0;

    for (const [, item] of records) {
        if (item.type === "movie") {
            movies++;
        } else if (item.type === "show") {
            shows++;
            seasons += Object.keys(item.seasons || {}).length;
            episodes += Object.keys(item.episodes || {}).length;
        }
    }

    return { movies, shows, seasons, episodes };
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

        if (
            parsedData.format !== "cinejoy.export" ||
            !parsedData.watchProgress ||
            typeof parsedData.watchProgress !== "object"
        ) {
            throw new Error("This doesn't look like a valid Cinejoy export.");
        }

        const counts = countImportItems(parsedData);

        if (counts.movies + counts.shows === 0) {
            throw new Error("No movies or TV shows were found in this file.");
        }

        selectedImportData = parsedData;

        document.getElementById("preview-movies").textContent = counts.movies;
        document.getElementById("preview-shows").textContent = counts.shows;
        document.getElementById("preview-seasons").textContent = counts.seasons;
        document.getElementById("preview-episodes").textContent = counts.episodes;

        importPreview.hidden = false;
        importButton.disabled = false;

        setImportMessage(
            "File checked successfully. Your library is ready to import."
        );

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

// Retrieve database IDs for the imported movies and shows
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

// Convert Cinejoy movies and shows into database records
function makeMediaRows(watchProgress, userId) {
    const rows = [];

    for (const [sourceId, item] of Object.entries(watchProgress)) {
        if (item.type !== "movie" && item.type !== "show") {
            continue;
        }

        const isMovie = item.type === "movie";
        const progress = getProgress(item);

        rows.push({
            user_id: userId,
            source_id: String(sourceId),
            title: item.title || "Untitled",
            media_type: isMovie ? "movie" : "tv",
            release_year: item.year ? Number(item.year) : null,
            poster_path: item.poster || null,
            backdrop_path: item.backdrop || null,
            progress_duration: isMovie ? progress.duration : null,
            progress_watched: isMovie ? progress.watched : null,
            watch_status: isMovie
                ? getMovieStatus(progress)
                : getShowStatus(item)
        });
    }

    return rows;
}

// Convert Cinejoy seasons and episodes into database records
function makeSeasonAndEpisodeRows(watchProgress, mediaIdMap) {
    const seasonRows = [];
    const episodeRows = [];

    for (const [sourceId, show] of Object.entries(watchProgress)) {
        if (show.type !== "show") {
            continue;
        }

        const mediaId = mediaIdMap.get(String(sourceId));

        if (!mediaId) {
            throw new Error(
                `Could not find the database record for "${show.title}".`
            );
        }

        const seasons = show.seasons || {};
        const seasonNumberById = new Map();

        // Prepare seasons
        for (const [seasonKey, season] of Object.entries(seasons)) {
            const seasonNumber = Number(season.number);

            if (!Number.isInteger(seasonNumber)) {
                continue;
            }

            seasonNumberById.set(
                String(season.id || seasonKey),
                seasonNumber
            );

            seasonRows.push({
                media_id: mediaId,
                season_number: seasonNumber,
                title: season.title || `Season ${seasonNumber}`
            });
        }

        // Prepare episodes
        for (const [episodeKey, episode] of Object.entries(show.episodes || {})) {
            const seasonId = String(episode.seasonId || "");
            let seasonNumber = seasonNumberById.get(seasonId);

            // Fallback for season IDs formatted like s2.
            if (!Number.isInteger(seasonNumber)) {
                const match =
                    seasonId.match(/^s(\d+)$/i) ||
                    String(episodeKey).match(/^s(\d+)e/i);

                if (match) {
                    seasonNumber = Number(match[1]);
                }
            }

            const episodeNumber = Number(episode.number);

            if (
                !Number.isInteger(seasonNumber) ||
                !Number.isInteger(episodeNumber)
            ) {
                continue;
            }

            const progress = getProgress(episode);

            episodeRows.push({
                media_id: mediaId,
                season_number: seasonNumber,
                episode_number: episodeNumber,
                title: episode.title || null,
                watched: isFullyWatched(progress),
                tmdb_episode_id: episode.tmdbId
                    ? String(episode.tmdbId)
                    : null,
                progress_duration: progress.duration,
                progress_watched: progress.watched
            });
        }
    }

    return { seasonRows, episodeRows };
}

// Main import process
async function importCinejoyData() {
    if (!selectedImportData) {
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
        const watchProgress = selectedImportData.watchProgress;

        // Step 1: Import movies and shows
        const mediaRows = makeMediaRows(watchProgress, userId);

        await upsertInBatches(
            "media",
            mediaRows,
            "user_id,source_id",
            100,
            "Importing movies and shows"
        );

        // Find database IDs for every imported movie and show
        setImportMessage(
            "Connecting shows to their database records..."
        );

        const sourceIds = mediaRows.map(row => row.source_id);
        const mediaIdMap = await getMediaIdMap(sourceIds);

        if (mediaIdMap.size !== mediaRows.length) {
            throw new Error(
                "Some media records could not be matched. You can safely retry the import."
            );
        }

        // Step 2: Import seasons and episodes
        const { seasonRows, episodeRows } =
            makeSeasonAndEpisodeRows(watchProgress, mediaIdMap);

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

        const counts = countImportItems(selectedImportData);

        setImportMessage(
            `Import complete! ${counts.movies} movies, ${counts.shows} TV shows, ` +
            `${counts.seasons} seasons and ${counts.episodes} episodes are now in your account.`
        );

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

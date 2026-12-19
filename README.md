# Collection

Collection is a small, static web app for keeping a personal movie and TV library. It supports accounts and cloud-saved library data, importing a Cinejoy backup, adding titles manually, tracking watch progress, and finding title details and trending movies through TMDb.

## Project layout

```text
Collection/
├── index.html                    # App page and UI markup
├── style.css                     # Layout, themes, and responsive styling
├── script.js                     # Browser behavior and Supabase client
├── functions/
│   └── api/
│       └── tmdb/
│           └── [action].js        # Cloudflare Pages server-side TMDb proxy
├── README.md
└── .gitignore
```

The browser files stay at the repository root because Cloudflare Pages serves this repository as a static site with no build step. `functions/` is the standard Cloudflare Pages Functions directory: Pages deploys those files as server-side routes alongside the static site. The dynamic `[action]` filename handles `/api/tmdb/search`, `/api/tmdb/details`, `/api/tmdb/episodes`, and `/api/tmdb/trending`.

## How TMDb requests work

The browser calls the same site's `/api/tmdb/...` route. The Pages Function validates the requested action and parameters, adds the TMDb access token in a server-side `Authorization` header, and returns only the title data the app needs. The token is read from the `TMDB_API_READ_ACCESS_TOKEN` environment binding; it is not embedded in browser code or sent in a URL.

Set `TMDB_API_READ_ACCESS_TOKEN` in the Cloudflare Pages project's **Settings → Variables and Secrets** as a production secret. Add a separate preview secret if you want the feature available in preview deployments. Do not commit the token, put it in `script.js`, or add it to a URL. If a token was ever published, revoke it with TMDb and replace the Cloudflare secret.

TMDb is used for online title search, filling title metadata and posters, poster repair, the full aired episode catalog, and the daily trending movie carousel. The app can still show and manage library records if TMDb is unavailable; these online lookup features need the secret configured.

## Supabase configuration

Authentication and library records use Supabase. The browser contains a Supabase project URL and **publishable** key because the browser connects to Supabase directly. Supabase publishable keys are designed to be visible in client apps; they are not service credentials. Access to user data must be enforced by Row Level Security (RLS) policies in Supabase. Never put a Supabase `service_role` key or other privileged secret in browser code or this repository.

The browser UI is not an access-control boundary. Enable RLS on `media`, `seasons`, and `episodes`; policies must scope media rows to `auth.uid() = user_id` and allow season/episode access only when the parent media row belongs to `auth.uid()`. Verify read, insert, update, and delete policies with two separate signed-in accounts before storing private data. The repository does not contain the database schema or policy migrations, so those rules must be checked in Supabase.

The TMDb proxy returns public movie metadata and is intentionally callable without an account. It does not access the collection database. Add platform-level rate limiting for `/api/tmdb/*` if your Cloudflare plan/domain supports it, to reduce abuse of the upstream TMDb quota.

Static-page browser security headers are defined in `_headers`. The TMDb Pages Function sets its own response headers because Cloudflare Pages does not apply `_headers` rules to Function-generated responses.

## Local development

Serve the repository root with Cloudflare Pages Functions support, for example:

```sh
npx wrangler pages dev .
```

For local TMDb requests, put the token in an untracked `.dev.vars` file in the repository root:

```text
TMDB_API_READ_ACCESS_TOKEN=your-token-here
```

`.dev.vars` is ignored by Git. Do not paste a real token into tracked files or commit history. Wrangler is only needed for local development of the server-side function; the deployed Pages project runs it automatically.

## Deployment

Cloudflare Pages is connected to the GitHub repository. The site has no build command; keep the build output directory set to the repository root (or `.`). Push changes to the connected branch to trigger a deployment. Configure the TMDb secret in Cloudflare separately from GitHub.

## Attribution

Movie and TV metadata and images are provided by [TMDb](https://www.themoviedb.org/). This product uses the TMDb API but is not endorsed or certified by TMDb.

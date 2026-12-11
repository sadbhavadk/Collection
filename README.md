# Collection
Personal movie, TV and music collection.

## TMDB movie details and recommendations

The manual title search, poster repair, and recent movie carousel use TMDB through a Cloudflare Pages Function. In **Settings → Variables and Secrets** for the Cloudflare Pages project, add `TMDB_API_READ_ACCESS_TOKEN` as a production secret. Never put the token in this repository. After adding it, redeploy the latest `main` deployment.

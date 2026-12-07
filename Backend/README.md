# Backend

## Run with Docker

Start Docker Desktop, then run these commands from the repository root:

```sh
cd Backend
docker build -t stocksavvy-backend .
docker run --rm --name stocksavvy-backend -p 8000:8000 stocksavvy-backend
```

Open http://localhost:8000 for the API, or http://localhost:8000/docs for the
interactive FastAPI documentation. The current root endpoint returns `"hello"`.
Press Ctrl+C to stop the container.

To supply the variables in your local `.env` file, use this run command instead:

```sh
docker run --rm --name stocksavvy-backend -p 8000:8000 --env-file .env stocksavvy-backend
```

The `.env` file is excluded from the image. Environment variables are passed at
runtime. Rebuild the image after changing backend code or requirements.

The container uses Python 3.13 and starts Uvicorn with `server:app`, matching the
`app` object in `server.py`. It runs as a non-root user without development reload.

Reference: [FastAPI Docker guide](https://fastapi.tiangolo.com/deployment/docker/).

## Email authentication

FastAPI sets an HttpOnly, SameSite=Lax cookie containing a random session ID.
The Supabase access token stays in a private SQLite session store and expires
with the Supabase access token. A new login is required after expiry.
Set `STOCKSAVVY_SESSION_DIR` to a private writable directory to override
`~/.stocksavvy`. Workers on one host must use the same database. Persist this
directory across container replacements if sessions should survive redeployment.

Session cookies default to `Secure` in production, including behind an HTTPS
reverse proxy. For local HTTP development, start the backend with
`STOCKSAVVY_ENV=development python -m uvicorn server:app --reload` from the
Backend directory (or pass `-e STOCKSAVVY_ENV=development` to local Docker).
Keep the production frontend and API on the same site, for example
`https://www.trystocksavvy.com` and `https://api.trystocksavvy.com`.
Vite always proxies `/api/auth` to local FastAPI in development so the browser
uses the frontend origin for its session cookie. Production uses `VITE_API_URL`
or the same-origin `/api/auth` path. Browser POST requests include
`X-Stocksavvy-Request: 1` and credentials. Configure `SUPABASE_URL` and
`SUPABASE_PUBLISHABLE_KEY` on the backend; the existing `SUPABASE_SECRET`
setting is supported as a fallback.

## Assistant chat

`POST /chat` answers owner questions with Claude Haiku 5.5 (`claude-haiku-5-5`). Set
`ANTHROPIC_API_KEY` in `.env` or the Cloud Run settings. The server starts without it and
only `/chat` fails. The prompt, tool definitions and tool loop are in [chat.py](chat.py).
The tools (store details, forecast, weather, nearby events) are built per request in
`chatbot()` in [server.py](server.py), bound to the logged-in user's store.

To add a capability, add a tool to `TOOLS` in `chat.py` and a matching entry in the `tools`
dict in `chatbot()`.

## GitHub Actions and Cloud Run

The [backend workflow](../.github/workflows/backend.yml) builds the Docker image
and checks that the API starts and rejects an unauthenticated session request.
It runs for backend pull requests, pushes to `main`, and manual runs. The smoke
test uses placeholder credentials and makes no request to Supabase.

To enable deployment:

1. Create the Cloud Run service with container port `8000`. Configure the app's
   runtime settings there, including its Supabase and Clover credentials,
   `FRONTEND_URL`, and `BACKEND_URL`. The workflow deploys revisions to that
   service and uses its existing runtime configuration.
2. Configure [Workload Identity Federation](https://github.com/google-github-actions/auth#workload-identity-federation-through-a-service-account)
   for GitHub Actions. Restrict the provider to this repository and `main`.
   Give the deployment service account and Cloud Build identity the
   [Cloud Run source deployment roles](https://docs.cloud.google.com/run/docs/deploying-source-code#required_roles).
3. In the GitHub `production` environment, add these Actions variables:

   | Variable | Value |
   | --- | --- |
   | `GCP_PROJECT_ID` | Google Cloud project ID |
   | `GCP_REGION` | Cloud Run service region |
   | `CLOUD_RUN_SERVICE` | Existing Cloud Run service name |
   | `GCP_WORKLOAD_IDENTITY_PROVIDER` | Full resource name of the federation provider |
   | `GCP_DEPLOY_SERVICE_ACCOUNT` | Deployment service account email |

4. Run **Backend CI/CD → Run workflow** against `main` for the first
   deployment. After verifying the service, set the **repository-level**
   Actions variable `CLOUD_RUN_AUTO_DEPLOY` to `true` to deploy backend pushes
   to `main` automatically after CI passes.

### Event scraper venue cache

Run [event_venues.sql](webscraper/event_venues.sql) in the Supabase SQL Editor once.
The scraper uses the backend's existing `SUPABASE_URL` and server-side
`SUPABASE_SECRET` from `Backend/.env`. Run the Atlanta pilot scraper with
`python Backend/webscraper/refresh_events.py` from the project root.

Use one scraper worker for scheduled runs. Store and venue lookups share a limiter.
The default public Nominatim endpoint uses 15 seconds between requests.
To use a Nominatim-compatible provider that permits five-second spacing and
persistent caching, set `GEOCODER_SEARCH_URL` to its search endpoint.
When displaying locations derived from public Nominatim, credit
[© OpenStreetMap contributors](https://www.openstreetmap.org/copyright).

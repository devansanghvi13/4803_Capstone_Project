# Run Stocksavvy locally

Stocksavvy runs as two processes. Open the React app at [localhost:5173](http://localhost:5173) and the FastAPI documentation at [localhost:8000/docs](http://localhost:8000/docs). The commands below assume macOS or Linux and start from the repository root, the directory containing `Backend/` and `Frontend/`.

## 1. Install dependencies

Use Python 3.13 and Node.js 22.13+ on the 22.x line with npm. Run this once after cloning:

```sh
cd Backend
python3.13 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
cd ../Frontend
npm ci
```

## 2. Configure the two environment files

Create `Backend/.env` next to `server.py` and `Frontend/.env` next to `package.json`. If the files already exist, edit them in place. Both are ignored by Git. Replace the placeholders with values from the same Supabase development project.

**Backend/.env**

```dotenv
SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
SUPABASE_SECRET=YOUR_SUPABASE_SERVER_KEY

# Optional for testing the Clover sandbox connection
# CLOVER_APP_ID=YOUR_CLOVER_SANDBOX_APP_ID
# CLIENT_REDIRECT_URL=http://localhost:8000/clover/callback
```

FastAPI reads `SUPABASE_URL` and `SUPABASE_SECRET` during startup. Get the project URL and API keys from your Supabase project. Keep the server key in the backend file. To try Clover, uncomment both Clover lines and use your sandbox app ID. The current implementation starts authorization; the callback and token exchange are still in development.

**Frontend/.env**

```dotenv
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=YOUR_SUPABASE_PUBLISHABLE_KEY
VITE_API_URL=/api/auth

# Optional for the Google sign-in button
# VITE_GOOGLE_CLIENT_ID=YOUR_GOOGLE_WEB_CLIENT_ID
```

Vite exposes `VITE_*` values to the browser, so use the Supabase **publishable** key here. In development, Vite forwards `/api/auth/*` to FastAPI on port 8000. For example, the browser requests `/api/auth/session` and FastAPI receives `/session`.

To test email signup with a new Supabase project, enable email/password sign-in and email confirmation. Set the email OTP length to six digits and include `{{ .Token }}` in the **Confirm signup** email template so users receive the code the form expects. To test Google sign-in, enable the Google provider in Supabase, use the same web client ID in the frontend, and add `http://localhost:5173` as an authorized JavaScript origin for that client.

## 3. Start the app

Open two terminals **at the repository root**. Keep both running while using the app.

**Terminal 1 — FastAPI**

```sh
cd Backend
.venv/bin/python -m uvicorn server:app --reload --port 8000
```

**Terminal 2 — React**

```sh
cd Frontend
npm run dev -- --port 5173 --strictPort
```

Open [Stocksavvy](http://localhost:5173) and choose [Sign up](http://localhost:5173/signup) or [Log in](http://localhost:5173/login). Use the exact `localhost:5173` address because FastAPI checks the browser origin for POST requests. If that port is occupied, stop the other process using it before starting Vite.

## 4. Check that both services are connected

- Open [FastAPI docs](http://localhost:8000/docs) to check the backend directly.
- Open the [session endpoint through Vite](http://localhost:5173/api/auth/session). While signed out, a `401` with `{"detail":"Please log in."}` confirms the proxy reached FastAPI. After a verified email login, it should return `{"email_verified":true}`.

Press `Ctrl+C` in each terminal to stop the servers. For later sessions, repeat step 3. Restart the corresponding server after editing its environment file.

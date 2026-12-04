# How Stocksavvy signs in with Google

Stocksavvy uses Google to confirm who the user is, Supabase Auth to create the app session, and FastAPI to set the browser cookie. The same **Continue with Google** button handles new and returning users. A stored POS connection determines where they land.

```text
Browser → FastAPI /auth/google/start → Google account chooser
Google → FastAPI /auth/google/callback with code and state
FastAPI → Google token endpoint → Supabase Auth → POS lookup
FastAPI → browser with session_id cookie → /home or /connectPOS
Frontend → FastAPI /session to restore the signed-in account
```

## 1. The user clicks Continue with Google

[Login.tsx](Frontend/src/pages/Login.tsx#L28) shows a spinner in the button and calls `startGoogleSignIn()`. [googleAuth.ts](Frontend/src/helpers/login/googleAuth.ts#L3) uses `window.location.assign()` to open `${VITE_API_URL}/auth/google/start`, with `/api/auth` as the default API base. This is a full browser navigation so the user can see and interact with Google's sign-in page.

## 2. FastAPI starts the sign-in attempt

[`GET /auth/google/start`](Backend/server.py#L142) builds the Google authorization URL. It sends the Google client ID, `response_type=code`, the callback URL, and the scopes `openid email profile`. These scopes request the user's Google identity and basic profile. `response_type=code` tells Google to return an authorization code.

FastAPI generates a random `state` with `token_urlsafe(32)`, includes it in the Google URL, and saves a copy in the `google_oauth_state` cookie. The cookie is HttpOnly, uses `SameSite=Lax`, and expires after five minutes. This lets the callback verify that the same browser started the sign-in attempt. `SameSite=Lax` allows the browser to send it on the top-level GET redirect back from Google. [Google OpenID Connect flow](https://developers.google.com/identity/openid-connect/openid-connect)

## 3. Google redirects to FastAPI

Google opens [`GET /auth/google/callback`](Backend/server.py#L162) with `state` and either an authorization `code` or an `error`. FastAPI compares the returned `state` with the cookie first. Missing or mismatched state returns `400`. If Google returns `access_denied`, FastAPI clears the temporary cookie and redirects to `/login?reason=google_cancelled` so the user can try again or use email. The code exchange only runs for a callback with a valid state and a code.

## 4. FastAPI exchanges the code with Google

FastAPI sends a form-encoded POST to `https://oauth2.googleapis.com/token` with the callback's `code`, the Google client ID and secret, `grant_type=authorization_code`, and the same `redirect_uri` used in step 2. Google checks the single-use code and returns tokens, including an ID token that represents the signed-in Google identity. The client secret stays in the backend. [Token exchange in server.py](Backend/server.py#L169) · [Google token exchange docs](https://developers.google.com/identity/openid-connect/openid-connect#exchangecode)

## 5. Supabase creates the Stocksavvy session

FastAPI calls `SupabaseClient.auth.sign_in_with_id_token()` with `provider="google"`, Google's `id_token` as `token`, and Google's `access_token` when present. Supabase verifies the Google identity and returns the Stocksavvy user and session. The callback uses `auth_response.user.id` to look up the POS connection and `auth_response.session.access_token` for the app cookie. [Supabase call in server.py](Backend/server.py#L194) · [Supabase Python docs](https://supabase.com/docs/reference/python/auth-signinwithidtoken)

## 6. FastAPI sets the cookie and sends the user to the right page

[`has_pos()`](Backend/server.py#L429) checks for a row in `pos_information` with the signed-in user's Supabase UUID. Accounts with a row go to `/home`. Accounts without a row go to `/connectPOS` to finish setup.

The callback sets `session_id` on the exact `RedirectResponse` that it returns. Its value is the **Supabase access token** and its flags are `HttpOnly`, `Secure`, and `SameSite=Lax`, with a 30-minute maximum age. The same response clears `google_oauth_state`. This lets the browser save the app session before following the redirect. The app also relies on the token being valid when it checks the session. [Redirect and cookie in server.py](Backend/server.py#L205)

## 7. The frontend restores the account

[The session provider](Frontend/src/helpers/login/SessionContext.tsx) shares the signed-in state with the frontend. [`getEmailSession()`](Frontend/src/helpers/login/emailAuth.ts#L10) calls `GET /session` with credentials included. In local development, the browser calls `/api/auth/session` and Vite forwards it to FastAPI as `/session`. FastAPI reads the cookie, gets the user from Supabase, and returns `email_verified` and `connected_pos`. This is how Home and Connect POS know that the Google sign-in finished. [Backend session route](Backend/server.py#L58)

## Local configuration

- In Google Cloud, use a **Web application** OAuth client and register `http://localhost:8000/auth/google/callback` under **Authorized redirect URIs**. The callback URL is currently hard-coded in both backend handlers.
- Enable the Google provider in Supabase and configure it to accept the same Google web client ID. [Supabase Google provider configuration](https://supabase.com/docs/guides/auth/social-sign-in/auth-google)
- In `Backend/.env`, set `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, and `FRONTEND_URL=http://localhost:5173` alongside the existing Supabase settings.
- For a direct local start, use `VITE_API_URL=http://localhost:8000`. With the documented `VITE_API_URL=/api/auth` proxy, the browser opens `/api/auth/auth/google/start`, and Vite removes the first `/api/auth` before forwarding. Use `localhost` consistently in the browser so the start, callback, and session requests can use the same cookie hostname. [Vite proxy](Frontend/vite.config.ts) · [Local setup](LOCAL_SETUP.md)

## Troubleshooting

| Symptom | Where to check |
| --- | --- |
| Google shows `redirect_uri_mismatch` | Compare the exact callback URL in Google Cloud with the URL sent to Google, including scheme, host, port, path, and trailing slash. |
| Callback returns `400` for invalid or expired sign-in | Start again from the button. Check that the start response sets `google_oauth_state` and the callback request sends it before the five-minute limit. |
| Callback returns `502` during the exchange | Check the Google client credentials, the callback URL, and whether a fresh code was used. Redact codes, tokens, and cookie values when sharing logs. |
| Redirect succeeds but `/session` returns `401` | In DevTools, check that the callback response sets `session_id`, then check that the session request sends it. FastAPI also returns `401` if Supabase rejects the token. |
| A returning user lands on `/connectPOS` | Check whether `pos_information` contains a row for the Supabase UUID returned by this Google sign-in. |

For deployment, both handlers need the same public HTTPS callback URL registered in Google Cloud, and the browser must be able to send the host-scoped session cookie to the public session endpoint. The current implementation uses `state`. PKCE and an OpenID Connect nonce are still absent from the FastAPI flow, and the temporary state cookie currently uses `secure=False` for local development.

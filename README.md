# Mailsy

Mailsy is a light-mode Next.js outreach studio for the n8n workflow you already run. Import a CSV, Excel file, or public Google Sheet, write one personal note, and hand the campaign to n8n — with a hard 100-email daily limit and a front-end-only payment preview.

## What is in this minor build

- **Landing page** with GSAP scroll reveals, Motion page transitions, and Lenis smooth scrolling.
- **Campaign studio** at `/compose`.
  - Manual recipient rows
  - CSV and XLSX import (parsed in the browser)
  - Public Google Sheet import through a server route
  - Live personalisation preview
  - Merge tags: `{{firstName}}`, `{{name}}`, `{{company}}`, `{{role}}`, `{{researchArea}}`
  - A 100-send daily quota enforced by `/api/send`
- **n8n handoff** at `/api/send` with a signed, typed payload.
- **Pricing and checkout preview** at `/pricing`.
  - The card form is UI only. No payment backend, no charge, no card storage.
- **Light theme only**, Varela Round, fluid h1–h4 scale, custom scooped corners with concentric radii.

## Run it

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Environment

| Variable | Required | Purpose |
| --- | --- | --- |
| `N8N_WEBHOOK_URL` | For real sends | Full production webhook URL, e.g. `https://n8n.example.com/webhook/mailsy-send` |
| `N8N_WEBHOOK_SECRET` | Optional | Sent as the `x-mailsy-secret` header so n8n can verify the caller |
| `AUTH_SECRET` | For accounts | Random secret used by Auth.js to encrypt session JWTs |
| `AUTH_URL` | Optional / local | Public origin, e.g. `http://localhost:3000` or `https://mailsy.app` |
| `AUTH_GOOGLE_ID` | Optional | Google OAuth web client ID (test users only until verified) |
| `AUTH_GOOGLE_SECRET` | Optional | Google OAuth web client secret |
| `GOOGLE_SERVICE_ACCOUNT_EMAIL` | For live private sheets | Service account `client_email` from its JSON key |
| `GOOGLE_PRIVATE_KEY` | For live private sheets | Service account `private_key` (PEM, `\n` escapes are fine) |
| `GOOGLE_PRIVATE_KEY_BASE64` | Optional | Base64 of the PEM key, for single-line env dashboards |

Without `N8N_WEBHOOK_URL`, Mailsy runs in **demo mode**: the payload is validated and the quota is counted, but no email is sent. This is intentional so the app can be reviewed without a live inbox.

Without the account variables, Google sign-in and private-sheet import through OAuth stay disabled. Public sheet links, CSV, and Excel uploads still work.

## Private Google Sheets for real users (service account)

Google treats `spreadsheets.readonly` as a **sensitive** scope. While an OAuth
app is in **Testing**, only manually added test users can sign in, and public
launch needs Google verification. For a college project without a custom
domain, skip that entirely and use a **service account**:

1. Google Cloud Console → **IAM & Admin → Service Accounts → Create**.
2. Open the account → **Keys → Add key → Create new key → JSON**.
3. From the JSON file, copy `client_email` and `private_key`.
4. Enable the [Google Sheets API](https://console.cloud.google.com/apis/library/sheets.googleapis.com).
5. Set the variables in `.env.local` or Vercel:

```env
GOOGLE_SERVICE_ACCOUNT_EMAIL=mailsy-reader@your-project.iam.gserviceaccount.com
GOOGLE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n…\n-----END PRIVATE KEY-----\n"
# Or, if your dashboard mangles newlines:
# GOOGLE_PRIVATE_KEY_BASE64=<base64 of the PEM file>
```

6. Each user shares their spreadsheet with the service account email as
   **Viewer**. The sheet ID/tab ID still comes from the pasted link, so every
   user can import a different file.

No consent screen, test-user list, domain purchase, or Google review is
involved. The service account is tried after the public CSV export and before
the OAuth fallback, so public sheets keep working with no setup at all.

### Optional: Google OAuth (test users only)

Mailsy also supports [Auth.js](https://authjs.dev/) (`next-auth@beta`) with
encrypted JWT sessions and Google as the only provider.

- `/login` starts the Google OAuth flow.
- The requested scopes are `openid`, `email`, `profile`, `spreadsheets.readonly`, and `drive.metadata.readonly`.
- `/api/sheet` tries the public CSV export first. If the sheet is private it
  tries the service account, then the signed-in user's OAuth token.
- Sheet IDs and tab IDs are **per-request data**; they are never stored in environment variables.
- OAuth tokens live in the encrypted Auth.js JWT cookie and are refreshed automatically on the server when expired.

### Google Cloud setup (only if you use OAuth)

1. Create or select a project in the [Google Cloud Console](https://console.cloud.google.com/).
2. Enable the [Google Sheets API](https://console.cloud.google.com/apis/library/sheets.googleapis.com).
3. Configure the [OAuth consent screen](https://console.cloud.google.com/apis/credentials/consent). Choose **External**, add your app name and support email, and add the `spreadsheets.readonly` scope.
4. While the app is in **Testing**, add each Google account you want to test with as a **Test user**.
5. Open [Credentials](https://console.cloud.google.com/apis/credentials) → **Create credentials** → **OAuth client ID** → **Web application**.
6. Add these authorised redirect URIs:
   - `http://localhost:3000/api/auth/callback/google`
   - `https://your-domain.com/api/auth/callback/google`
7. Copy the client ID and client secret into `.env.local` or Vercel.

Google classifies `spreadsheets.readonly` as a **sensitive** scope. Before public launch, submit the app for Google OAuth verification; until then, only test users can sign in.

Generate the auth secret with:

```bash
npx auth secret
# or:
node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"
```

On Vercel, add every variable under **Project → Settings → Environment Variables**, then redeploy. Existing deployments do not pick up new values automatically.

## How the quota works

- The daily ceiling is **100 recipients per browser per day**.
- The counter is stored in an HTTP-only cookie (`mailsy_daily_quota`) and resets at midnight UTC.
- `/api/send` rejects campaigns that would exceed the remaining quota before calling n8n.
- This is deliberately a minor-version implementation. A production SaaS would move the counter to an account row in a database after authentication.
## n8n integration

The attached `My workflow 2 copy.json` is schedule-driven and has no webhook trigger, so it cannot be called by this app out of the box. There are two paths:

### Option A — use the included webhook workflow (fastest)

1. In n8n, import [`n8n/mailsy-webhook-workflow.json`](n8n/mailsy-webhook-workflow.json).
2. Open the Gmail node and attach your Gmail OAuth2 credential.
3. Activate the workflow.
4. Put the **production** webhook URL into `.env.local`:

```env
N8N_WEBHOOK_URL=https://your-n8n-instance/webhook/mailsy-send
N8N_WEBHOOK_SECRET=some-long-random-string
```

The included workflow receives the campaign, renders merge tags per recipient, and sends one Gmail message per row.

### Option B — keep the existing Gemini workflow

Your current workflow downloads a sheet, checks status, personalises with Gemini, then sends and updates the sheet. To drive it from Mailsy:

1. Add a **Webhook** node (POST, path `mailsy-send`, respond immediately).
2. Replace the Drive/Sheet download branch with the recipient array from `{{ $json.body.recipients }}`.
3. Point the Gemini prompt at the loop item (`$json.name`, `$json.role`, `$json.company`) instead of `$('Extract from File')`.
4. Send with `$json.email` and the rendered campaign subject/body.
5. Keep the status sheet update if you still want deduplication across runs.

### Webhook payload

`POST /api/send` forwards this shape:

```json
{
  "sender": { "name": "Ada Lovelace", "email": "ada@studio.com" },
  "campaign": {
    "subject": "A quick idea for {{company}}",
    "body": "Hi {{firstName}}, I loved your work on {{researchArea}}…"
  },
  "recipients": [
    {
      "email": "maya@stanford.edu",
      "name": "Maya Chen",
      "company": "Stanford University",
      "role": "Neuroscience researcher",
      "researchArea": "memory and sleep",
      "extras": {}
    }
  ],
  "source": "google-sheet",
  "meta": {
    "app": "Mailsy",
    "version": "0.1.0",
    "sentAt": "2026-12-10T10:00:00.000Z",
    "count": 1,
    "idempotencyKey": "…"
  }
}
```

The API route also sends `x-mailsy-secret` when `N8N_WEBHOOK_SECRET` is set.

## Project structure

```text
src/app/
  page.tsx                 landing page
  compose/page.tsx         campaign studio
  login/page.tsx           Google sign-in + private Sheets setup
  pricing/page.tsx         plans + UI-only checkout
  api/auth/[...nextauth]/  Auth.js handler
  api/auth/status/         session + Google connection status
  api/send/route.ts        validation, quota, n8n handoff
  api/quota/route.ts       current daily quota
  api/sheet/route.ts       public or private Google Sheet → CSV
  api/template/route.ts    CSV template download
src/components/
  auth/                    auth provider, Google buttons, login panel
  landing/                 hero, features, workflow, FAQ, CTA
  compose/                 composer, live preview, send result
  pricing/                 pricing cards + checkout preview
  site/                    header, footer, page transitions, Lenis/GSAP
src/lib/
  auth.ts                  Auth.js instance, Google provider, and token refresh
  auth-status.ts           server-side session lookup
  google-sheets.ts         private sheet reads with the user's token
  quota.ts                 cookie-backed daily counter
  recipients.ts            CSV/XLSX mapping + merge tags
  pricing.ts               plan data + limit
```

## Commands

```bash
npm run dev     # development
npm run build   # production build
npm run start   # serve the production build
npm run lint    # ESLint
```

## Notes for the next version

- Move the quota from the cookie to a per-user MongoDB record.
- Replace the checkout preview with Stripe or Razorpay webhooks.
- Add campaign history and per-recipient statuses.
- Save frequently used sheets per user.
- Add unsubscribe handling and bounce tracking in the n8n workflow.

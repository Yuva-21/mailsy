# n8n setup for Mailsy

`mailsy-webhook-workflow.json` is a minimal, importable starting point.

## Import

1. n8n → **Workflows** → **Import from File** → choose `mailsy-webhook-workflow.json`.
2. Open **Send a message** and attach your Gmail OAuth2 credential.
3. Save, then **Activate** the workflow.
4. Copy the production webhook URL. It should look like:

   ```text
   https://your-n8n-instance/webhook/mailsy-send
   ```

5. Add it to the Next.js app's `.env.local`:

   ```env
   N8N_WEBHOOK_URL=https://your-n8n-instance/webhook/mailsy-send
   N8N_WEBHOOK_SECRET=some-long-random-string
   ```

## What the workflow does

```text
POST /webhook/mailsy-send
        │
        ▼
Render each recipient
  - reads sender, campaign, recipients
  - renders {{firstName}}, {{company}}, {{role}}…
        │
        ▼
Send a message (Gmail)
  - one Gmail send per recipient
```

## Using your existing Gemini workflow instead

The workflow attached by the app owner (`My workflow 2 copy.json`) is triggered on a schedule and downloads a sheet. It has **no webhook trigger**, so Mailsy cannot call it without a small adapter.

To adapt it:

1. Add a **Webhook** node at the front:
   - HTTP method: `POST`
   - Path: `mailsy-send`
   - Respond: immediately
2. Replace the Google Drive download / Extract from File branch with a **Code** node that returns `{{ $json.body.recipients }}` as individual items.
3. Update the Gemini prompt references:
   - `$('Extract from File').item.json.name` → `$json.name`
   - `$('Extract from File').item.json.title` → `$json.role`
   - `$('Extract from File').item.json.institute` → `$json.company`
4. Point the Gmail node at `$json.email`.
5. Keep the Google Sheet status update if you use it for deduplication. You may need to pass the original sheet row through the payload from n8n or look up by email.

## Security

- Keep the workflow webhook on a **production** URL, not a test URL, if you want Mailsy's API to call it reliably.
- Set `N8N_WEBHOOK_SECRET` in both the Next.js app and an IF node in n8n that checks `{{ $json.headers['x-mailsy-secret'] }}`.
- The included JSON does not add that IF node so it works immediately; add one before the Gmail node for a real deployment.
- Never put Gmail credentials in the Next.js app. They belong in n8n.

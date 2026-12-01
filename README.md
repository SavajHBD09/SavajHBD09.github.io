# Enable Gmail contact messages on Vercel

This is your supplied portfolio with its design preserved and its contact form connected to `api/contact.js`. It sends enquiries to `harshitbbdave@gmail.com` using that account's Gmail API authorization. Reply in Gmail to respond to the visitor; their email is the Reply-To address. Visitors do not sign in to Google.

The code is prepared, but email will work only after you configure Google credentials and redeploy. No credentials are included. A Google API key by itself cannot authorize sending email.

## 1. Set up Google (one time)

1. Open [Google Cloud Console](https://console.cloud.google.com/), create or select a project, and enable **Gmail API** under APIs & Services → Library.
2. Configure Google Auth Platform / OAuth consent: enter the app name and your support email. For a personal Gmail account, select External and add `harshitbbdave@gmail.com` as a test user while testing. Add only this scope: `https://www.googleapis.com/auth/gmail.send`.
3. Create an OAuth client with application type **Web application**. Add this exact Authorized redirect URI: `https://developers.google.com/oauthplayground`. Save the client ID and client secret privately.
4. Open [Google OAuth Playground](https://developers.google.com/oauthplayground/). In its settings (gear icon), enable **Use your own OAuth credentials**, and enter your client ID and secret. Use server-side flow, Offline access, and consent prompting if those options are shown.
5. Enter `https://www.googleapis.com/auth/gmail.send` as the scope, click **Authorize APIs**, and sign in as `harshitbbdave@gmail.com`. Approve your own app's permission to send mail. Exchange the authorization code for tokens, then copy the **refresh token** privately.
6. For ongoing use, move the OAuth app's publishing status from Testing to In production as Google permits for your account/use case, and obtain a new refresh token afterward. External apps left in Testing get refresh tokens that expire after seven days for Gmail scopes. Follow any verification requirements Google presents. Personal-use apps can have different verification requirements from public apps.

Never paste the client secret or refresh token into `index.html`, commit them to Git, or send them in chat.

## 2. Add environment variables in Vercel

Open your existing project's Settings → Environment Variables. Set these for **Production**:

| Name | Value |
| --- | --- |
| `SITE_URL` | `https://harshit-dave.vercel.app` |
| `GMAIL_USER` | `harshitbbdave@gmail.com` |
| `GOOGLE_CLIENT_ID` | Your OAuth client ID |
| `GOOGLE_CLIENT_SECRET` | Your OAuth client secret |
| `GOOGLE_REFRESH_TOKEN` | Your refresh token |

`GMAIL_USER` must be the Gmail account that authorized the token. The backend fixes the recipient to that same account. Keep the secrets in Vercel environment variables. `.env.example` is a template for local development only; uploading it does not configure Vercel.

## 3. Deploy the files

1. Extract this ZIP. Put the contents of `harshit-portfolio` in the root of the repository used by your existing Vercel project. The root should contain `index.html`, `api/contact.js`, `package.json`, and `vercel.json`. Merge the configuration if your repository already has those files.
2. For this standalone HTML project, select Framework Preset **Other**, leave Build Command unset, and leave Output Directory at its default. The `api` folder must stay in the project root so Vercel deploys it as a function. A static-only HTML upload is insufficient.
3. Commit/push to the repository connected to Vercel, or deploy the extracted folder with Vercel CLI. Redeploy after adding environment variables; they do not update existing deployments.
4. Visit `https://harshit-dave.vercel.app/` and send a test contact message. Check Inbox, Sent, and Spam in your Gmail account.

The supplied `SITE_URL` allows submissions only from your production domain. For preview testing, configure the preview deployment's own origin as `SITE_URL` in its environment. Update it if you move to a custom domain.

## Troubleshooting

- **Not configured yet:** a required Vercel environment variable is missing. Add it and redeploy.
- **Email service temporarily unavailable:** check Gmail API enablement, matching OAuth credentials, the authorized account, token expiry/revocation, and Gmail sending limits. If needed, obtain a new refresh token and redeploy.
- **Delivery could not be confirmed:** Gmail or the network failed during sending; it might still have sent. Check Gmail before retrying.
- **404 at `/api/contact`:** confirm the root `api/contact.js` was deployed as a Vercel function and that existing rewrites do not send `/api/*` to `index.html`. Opening this endpoint directly in a browser should return 405 (it requires POST).
- **Please send your message from the website:** `SITE_URL` does not match the page's exact origin.
- The separate email icon is a `mailto:` link. It requires the visitor to have an email app configured; the updated contact form sends independently.

The endpoint validates lengths and email headers, checks the browser origin, and includes a hidden spam field. Origin checks and hidden fields do not stop scripted spam. For a publicly promoted site, configure a Vercel Firewall rate-limit rule for POST `/api/contact` according to your plan, or add a server-verified challenge.

## Validation performed

Local checks cover successful Gmail request construction with mocked Google responses, validation failures, missing configuration, upstream failures, and the browser form's success/error behavior. No real email was sent and no live deployment was performed because Google credentials and deployment access were not supplied.

## Official references

- [Gmail API: sending messages](https://developers.google.com/workspace/gmail/api/guides/sending)
- [Google OAuth and refresh token expiry](https://developers.google.com/identity/protocols/oauth2)
- [OAuth Playground](https://developers.google.com/oauthplayground/)
- [Vercel Node.js functions](https://vercel.com/docs/functions/runtimes/node-js)

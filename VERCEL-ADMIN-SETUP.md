# Vercel admin setup

Your admin editor now uses Sign in with GitHub, not the previous token-paste form. Vercel Functions handle login and protect note management. Your GitHub identity must match shiwakotisupriya. The portfolio design, photo, and orbit are unchanged.

## 1. Deploy this version

Upload all updated files to the GitHub repository connected to your Vercel project. Include api/, server/, tools/, admin/, and vercel.json. Use the Other framework preset. vercel.json builds the notes and serves the filtered _site output; api/ runs as Vercel Functions.

Keep the Vercel Git integration connected to shiwakotisupriya/website, with main as the production branch. Saving a note commits its Markdown file to that branch; Vercel then generates and deploys the pages. If you deployed by uploading files rather than connecting Git, connect the repository first so publishing can trigger deployments.

## 2. Register a GitHub OAuth app

In GitHub: Settings > Developer settings > OAuth Apps > New OAuth App.

- Application name: Supriya Portfolio Admin
- Homepage URL: your actual Vercel/custom-domain URL, such as https://your-site.vercel.app
- Authorization callback URL: that same URL followed by /api/callback

Copy the Client ID and generate a Client Secret. These belong only in Vercel environment settings. The login asks for read:user only; it does not ask the browser for repository-write permissions.

## 3. Create the server repository token once

Create a fine-grained GitHub token, restricted to the website repository only, with Contents: Read and write. This token is used by the server to save notes. It does not need workflow-editing permission. Choose an expiry you can maintain and replace the server variable when it expires.

## 4. Add Vercel environment variables

In your Vercel project: Settings > Environment Variables. Configure these for Production:

| Name | Value |
| --- | --- |
| APP_URL | Your canonical site origin, e.g. https://your-site.vercel.app (no trailing slash or path) |
| GITHUB_CLIENT_ID | OAuth app Client ID |
| GITHUB_CLIENT_SECRET | OAuth app Client Secret |
| SESSION_SECRET | A random secret of at least 32 characters |
| GITHUB_CONTENTS_TOKEN | The repository-restricted fine-grained token |

Optional values default to:

- ADMIN_GITHUB_USERNAME=shiwakotisupriya
- GITHUB_REPO=shiwakotisupriya/website
- GITHUB_BRANCH=main

To generate a session secret locally, run:

    node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

Copy the result directly into Vercel. Never paste secrets into chat, posts, or repository files. The .env.example file lists names only and is not a working configuration.

Redeploy after setting variables. The callback URL and APP_URL must use the same canonical domain. Sign in using that domain, not a different preview alias.

## 5. Use your admin editor

Open https://YOUR-SITE/admin/ and choose Sign in with GitHub. Authorise the app as shiwakotisupriya. Then create notes, edit them, save drafts, publish, or delete.

- Sign-in lasts up to eight hours. Refreshing the tab keeps the session.
- Sign out clears the session cookie.
- GitHub credentials and repository tokens are not available to browser JavaScript.
- The cookie is signed, Secure, HttpOnly, and SameSite=Lax.
- OAuth uses state verification and PKCE.
- Every note endpoint verifies the admin session. Writes also require a same-origin request.
- The server can only manage posts/YYYY-MM-DD-slug.md through these endpoints. The browser cannot change the repository, branch, or other files.
- Published notes stay in the archive until you delete or unpublish them.
- Draft sources remain in GitHub; a public repository does not provide private draft storage.

The old GitHub Pages workflow is manual-only now. Vercel deployment does not require it.

## What was verified

Local tests cover signed sessions, rejected tampering and expiry, denied non-admin access, OAuth state/PKCE, same-origin checks, allowed note paths, API mutations with mocked GitHub responses, and public build packaging. Live OAuth and Vercel deployment still require your real domain and environment setup.

Official documentation:
- https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/authorizing-oauth-apps
- https://vercel.com/docs/functions/runtimes/node-js
- https://vercel.com/docs/project-configuration/project-settings

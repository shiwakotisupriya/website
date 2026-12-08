# Admin editor - one-time setup

The site now includes a browser editor at /admin/. It creates, edits, publishes, saves drafts, and deletes Markdown notes in shiwakotisupriya/website on main. GitHub Actions generates the public pages and deploys them. The existing photo, orbit, and project pages are not changed.

This is GitHub token authentication, not a username/password service or OAuth popup. GitHub Pages cannot run a private authentication server. The editor uses the GitHub API and verifies the connected owner account. GitHub enforces the token's repository permissions for writes.

## Activate once

1. Extract the updated website ZIP and upload its contents to the root of shiwakotisupriya/website. Include the hidden .github/workflows/publish.yml file, admin/, tools/, and posts/. Do not upload only the HTML files.
2. In the repository, open Settings > Pages. Change Source to GitHub Actions. Enable Actions for the repository if disabled. The supplied workflow publishes on pushes to main. You can start the first deployment from Actions > Publish portfolio and learning notes > Run workflow.
3. In GitHub, open Settings > Developer settings > Personal access tokens > Fine-grained tokens. Create a token with:
   - Resource owner: shiwakotisupriya
   - Repository access: Only select repositories > website
   - Repository permission: Contents > Read and write
   - A suitable expiration date. No workflow-editing, account-wide, or other-repository permissions are needed for daily note editing.
4. After deployment, open https://shiwakotisupriya.github.io/website/admin/ or use Manage notes in the Learning Notes footer.
5. Paste your token into the editor and select Connect GitHub. Use your own owner account. Do not paste the token into chat or commit it to a file.

## Daily use

- New note: choose New note, enter title/date/summary/content, then Publish note.
- Save for later: Save draft. Draft files are stored in GitHub but excluded from generated public pages.
- Edit: open a note from the list, change it, and Publish note.
- Unpublish: open a published note and Save draft. Its public page is removed on deployment.
- Delete: open the note, select Delete note, and confirm. The workflow removes its page and listings. Git history still retains prior commits.
- View: after the deployment finishes, select View published note.
- Disconnect: clears the token from this tab. Refreshing also clears it. You need to reconnect next time.

The filename and date stay fixed when editing an existing note so published links remain stable. Publish or save after edits. A conflict means someone or another tab changed the file; refresh and reopen before overwriting. The editor never force-pushes or overwrites a newer SHA.

## Where content is stored

Sources: posts/YYYY-MM-DD-title.md in your repository.
Public pages: generated notes/ pages, learning.html, and the latest-three homepage list in the Pages artifact.
No database is required. The deployment artifact excludes posts/, tools/, and repository metadata. A public GitHub repository still exposes its source Markdown, including drafts; it is not private draft storage.

The token exists in JavaScript memory only, not localStorage, sessionStorage, the URL, or the repository. Use a fine-grained, repository-only token and avoid untrusted browser extensions. Anyone can load the admin page, but cannot save changes without a valid GitHub token with access to your repository.

## Important installation detail

GitHub must receive .github/workflows/publish.yml. File Explorer may hide dot folders; the ZIP includes it. With GitHub Actions as the publishing source, you no longer run the note-building command for everyday publishing.

The editor and workflow have been tested with mocked GitHub responses and local generated pages. Live authentication and deployment require your token and repository settings; they are not configured by downloading the ZIP.

Official references:
- https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens
- https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages

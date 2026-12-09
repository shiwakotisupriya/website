# Easiest option: browser editor

Open admin/ after completing the one-time Vercel setup in VERCEL-ADMIN-SETUP.md. You can then add, edit, publish, save drafts, and delete notes without running commands. The instructions below remain available for local authoring.

# Publishing Learning Notes

Your posts are stored in the posts/ folder as Markdown files. Generated pages live in notes/, with all posts listed on learning.html and the newest three shown on the homepage. Posts never expire automatically.

## Publish a note

1. Copy posts/_template.md to a new file, for example posts/2026-12-09-sql-joins.md.
2. Set the title, date, and one-sentence summary. The date must match the filename. Keep the filename after publishing so its link stays stable.
3. Write your note below the metadata block. Set status to published when ready.
4. From this website folder, run:

   python tools/build_notes.py

5. Preview using Live Server. Upload or push the updated index.html, learning.html, notes/ folder, and your other website files to GitHub. Include style.css when installing this feature for the first time.

## Example structure

    ---
    title: Understanding SQL joins
    date: 2026-12-09
    summary: What I learned about avoiding duplicate rows when joining tables.
    status: published
    ---

    # What I learned
    Your explanation in your own words.

    # How I applied it
    Your own example, code, or observation.

This is an example template, not a published claim about what you learned.

## Supported Markdown

Headings (#, ##, ###), paragraphs, bullet lists, **bold text**, inline code, fenced code blocks, links, and standalone images. Raw HTML is displayed as text. For a screenshot saved at images/posts/example.png, use ../images/posts/example.png in the note's image link because note pages are inside notes/.

## Drafts and old posts

Files beginning with _ are templates and are ignored. Notes without status: published are excluded from generated pages and listings. Draft source files are not private if uploaded to a public repository or static host; keep private drafts outside the published website folder.

Older published posts remain in the archive even when they leave the homepage. All notes have their own notes/YYYY-MM-DD-short-title.html link. Rebuilding does not delete old pages. To intentionally remove a post, remove its Markdown file and generated HTML page, then rebuild the lists.

## GitHub Pages

This feature works with your existing static GitHub Pages setup. No database, account system, or new hosting service is required. Generate the pages locally before uploading; Markdown files alone do not refresh the website. Both the archive and note pages work without JavaScript.

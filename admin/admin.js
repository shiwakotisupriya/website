(() => {
'use strict';
const OWNER = 'shiwakotisupriya', REPO = 'website', BRANCH = 'main';
const API = `https://api.github.com/repos/${OWNER}/${REPO}`;
const el = id => document.getElementById(id);
let current = null, files = [], dirty = false, busy = false;
function message(text, error = false) { el('message').textContent = text; el('message').dataset.error = String(error); }
function setBusy(value) { busy = value; document.querySelectorAll('button').forEach(button => button.disabled = value); }
function encode(text) { const bytes = new TextEncoder().encode(text); let raw = ''; for (const byte of bytes) raw += String.fromCharCode(byte); return btoa(raw); }
function decode(text) { return new TextDecoder().decode(Uint8Array.from(atob(text.replace(/\s/g,'')), c => c.charCodeAt(0))); }
async function request(url, options = {}) {
 if (url.startsWith(API+'/git/trees/')) url = '/api/notes?action=list';
 else if (url.startsWith(API+'/contents/')) url = '/api/notes?path='+encodeURIComponent(url.split('/contents/')[1].split('?')[0]);
 if (!url.startsWith('/api/')) throw new Error('Unexpected admin request.');
 const abort = new AbortController(); const timer = setTimeout(() => abort.abort(), 30000);
 try {
  const response = await fetch(url, { ...options, signal: abort.signal, cache: 'no-store', credentials: 'same-origin', headers: { 'X-Notes-Request': '1', 'Content-Type': 'application/json', ...options.headers } });
  if (!response.ok) {
   const errors = { 401: 'Your session expired. Sign out and sign in again.', 403: 'Access denied. Check the Vercel configuration or sign in again.', 404: 'The note or admin API was not found. Open this editor on the deployed Vercel site.', 409: 'This note changed on GitHub. Refresh the list and reload it before saving.', 422: 'GitHub could not save this change. A note may already exist at this filename.' };
   const detail = await response.json().catch(() => ({}));
   throw new Error(detail.error || errors[response.status] || `Request failed (${response.status}).`);
  }
  return response.status === 204 ? null : response.json();
 } catch (error) { if (error.name === 'AbortError') throw new Error('GitHub took too long to respond. Check the repository before retrying a save.'); throw error; }
 finally { clearTimeout(timer); }
}
function today() { return new Intl.DateTimeFormat('en-CA', { timeZone: 'Australia/Sydney', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()); }
function parsePost(source) {
 source = source.replace(/\r\n/g,'\n').replace(/^\uFEFF/,'');
 const match = source.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
 if (!match) throw new Error('This note does not have the expected metadata format.');
 const meta = {};
 for (const line of match[1].split('\n')) {
  const split = line.indexOf(':'); if (split < 0) continue;
  const key = line.slice(0,split).trim(); let value = line.slice(split+1).trim();
  if (value.startsWith('"')) { try { value = JSON.parse(value); } catch { value = value.slice(1,-1); } }
  else if (value.startsWith("'")) value = value.slice(1,-1);
  meta[key] = value;
 }
 return { meta, body: match[2].trim() };
}
function serialize(meta, body) {
 return `---\ntitle: ${JSON.stringify(meta.title)}\ndate: ${meta.date}\nsummary: ${JSON.stringify(meta.summary)}\nstatus: ${meta.status}\n---\n\n${body.trim()}\n`;
}
function discardOkay() { return !dirty || window.confirm('Discard unsaved changes to this note?'); }
function resetEditor() {
 current = null; el('note-form').reset(); el('date').value = today(); el('date').readOnly = false;
 el('editor-heading').textContent = 'New note'; el('note-status').textContent = 'Not saved';
 el('delete-note').hidden = true; el('view-note').hidden = true; dirty = false; updateWordCount(); renderList();
}
function updateWordCount() { const text = el('body').value.trim(); el('word-count').textContent = `${text ? text.split(/\s+/).length : 0} words`; }
function renderList() {
 el('note-list').replaceChildren(); el('list-empty').hidden = files.length > 0;
 for (const file of files) {
  const li = document.createElement('li'), button = document.createElement('button'), title = document.createElement('span'), date = document.createElement('small');
  button.type = 'button'; title.textContent = file.name.replace(/\.md$/,'').slice(11).replace(/-/g,' ');
  date.textContent = file.name.slice(0,10); button.append(title,date);
  if (current?.path === file.path) button.setAttribute('aria-current','true');
  button.addEventListener('click', () => openNote(file)); li.appendChild(button); el('note-list').appendChild(li);
 }
}
async function loadList() {
 const result = await request(`${API}/git/trees/${encodeURIComponent(BRANCH)}?recursive=1`);
 if (result.truncated) throw new Error('The repository file list is too large to load completely.');
 files = result.tree.filter(file => file.type === 'blob' && /^posts\/\d{4}-\d{2}-\d{2}-[a-z0-9-]+\.md$/.test(file.path)).map(file => ({ path:file.path, name:file.path.split('/').pop(), sha:file.sha })).sort((a,b) => b.name.localeCompare(a.name));
 renderList();
}
async function openNote(file) {
 if (busy || !discardOkay()) return;
 setBusy(true); message('Opening note...');
 try {
  const response = await request(`${API}/contents/${file.path}?ref=${encodeURIComponent(BRANCH)}`);
  const note = parsePost(decode(response.content)); current = { path:file.path, sha:response.sha, meta:note.meta };
  el('title').value = note.meta.title || ''; el('date').value = note.meta.date || file.name.slice(0,10); el('date').readOnly = true;
  el('summary').value = note.meta.summary || ''; el('body').value = note.body;
  el('editor-heading').textContent = 'Edit note'; el('note-status').textContent = note.meta.status === 'published' ? 'Published' : 'Draft';
  el('delete-note').hidden = false; el('view-note').hidden = note.meta.status !== 'published';
  el('view-note').href = `../notes/${file.name.replace(/\.md$/,'')}.html`;
  dirty = false; updateWordCount(); renderList(); message('Note loaded.');
 } catch(error) { message(error.message,true); } finally { setBusy(false); }
}
async function saveNote(status) {
 if (busy || !el('note-form').reportValidity()) return;
 const title = el('title').value.trim(), date = el('date').value, summary = el('summary').value.trim(), body = el('body').value;
 if (!title || !summary || !body.trim()) { message('Add a title, summary, and note content.',true); return; }
 const slug = title.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,80) || 'learning-note';
 const path = current?.path || `posts/${date}-${slug}.md`;
 if (!current && files.some(file => file.path === path)) { message('A note already has this date and title. Open it to edit, or choose a different title.',true); return; }
 const meta = { title,date,summary,status }; const payload = { message: `${current ? 'Update' : 'Create'} learning note: ${title}`, branch: BRANCH, content: encode(serialize(meta,body)) };
 if (current) payload.sha = current.sha;
 setBusy(true); message('Saving to GitHub...');
 try {
  const result = await request(`${API}/contents/${path}`, { method:'PUT',body:JSON.stringify(payload) });
  current = { path,sha:result.content.sha,meta }; dirty = false; el('date').readOnly = true; el('editor-heading').textContent = 'Edit note';
  el('note-status').textContent = status === 'published' ? 'Published' : 'Draft'; el('delete-note').hidden = false;
  el('view-note').hidden = status !== 'published'; el('view-note').href = `../notes/${path.split('/').pop().replace(/\.md$/,'')}.html`;
  message(status === 'published' ? 'Saved to GitHub. Vercel will rebuild and deploy your site shortly.' : 'Draft saved to GitHub. It will not appear in the public notes list.');
  await loadList();
 } catch(error) { message(error.message,true); } finally { setBusy(false); }
}
async function loadSession() {
 setBusy(true);
 try {
  const user = await request('/api/session');
  if (!user.configured) { message('Complete the one-time Vercel admin setup, then redeploy to enable sign-in.', true); return; }
  if (!user.authenticated) {
   const reason = new URLSearchParams(window.location.search).get('auth');
   if (reason === 'denied') message('This GitHub account is not the portfolio administrator.', true);
   else if (reason) message('Sign-in did not finish. Check the OAuth app settings and try again.', true);
   return;
  }
  el('account').textContent = user.login; await loadList();
  el('login-panel').hidden = true; el('workspace').hidden = false; el('logout').hidden = false;
  resetEditor(); message('Signed in. Your notes are ready to manage.');
 } catch(error) { message(error.message,true); } finally { setBusy(false); }
}
el('logout').addEventListener('click', async () => {
 if (!discardOkay()) return;
 setBusy(true);
 try {
  await request('/api/logout', { method:'POST' });
  current = null; files = []; dirty = false; el('note-form').reset(); el('note-list').replaceChildren(); el('account').textContent = '';
  el('workspace').hidden = true; el('logout').hidden = true; el('login-panel').hidden = false; message('Signed out.');
 } catch(error) { message(error.message,true); } finally { setBusy(false); }
});
el('new-note').addEventListener('click', () => { if (discardOkay()) { resetEditor(); el('title').focus(); message('Write your new note.'); } });
el('refresh-list').addEventListener('click', async () => { setBusy(true); try { await loadList(); message('Note list refreshed.'); } catch(error) { message(error.message,true); } finally { setBusy(false); } });
el('note-form').addEventListener('submit', event => { event.preventDefault(); saveNote('published'); });
el('save-draft').addEventListener('click', () => saveNote('draft'));
el('note-form').addEventListener('input', () => { dirty = true; updateWordCount(); });
el('delete-note').addEventListener('click', async () => {
 if (!current || busy || !window.confirm(`Delete "${el('title').value}"? This removes the note from the website after deployment.`)) return;
 setBusy(true); message('Deleting note...');
 try {
  await request(`${API}/contents/${current.path}`, { method:'DELETE',body:JSON.stringify({ message:`Delete learning note: ${current.meta.title}`, sha:current.sha, branch:BRANCH }) });
  dirty = false; resetEditor(); await loadList(); message('Deleted from GitHub. Vercel will remove its page and archive entry after deployment.');
 } catch(error) { message(error.message,true); } finally { setBusy(false); }
});
document.querySelectorAll('[data-insert]').forEach(button => button.addEventListener('click', () => {
 const field = el('body'), selected = field.value.slice(field.selectionStart,field.selectionEnd), kind = button.dataset.insert;
 const text = { heading:`\n# ${selected || 'Heading'}\n`, bold:`**${selected || 'text'}**`, list:`\n- ${selected || 'List item'}\n`, code:`\n\`\`\`python\n${selected || '# Your code'}\n\`\`\`\n`, link:`[${selected || 'Link text'}](https://example.com)` }[kind];
 field.setRangeText(text,field.selectionStart,field.selectionEnd,'end'); field.focus(); dirty = true; updateWordCount();
}));
window.addEventListener('beforeunload', event => { if (dirty) { event.preventDefault(); event.returnValue = ''; } });
loadSession();
})();

"""Build permanent learning-note pages and refresh the latest-three homepage list.
Run: python tools/build_notes.py
Optional: python tools/build_notes.py --root PATH (for a separate checkout).
Markdown supports headings, paragraphs, lists, fenced code, links, and images.
Raw HTML is escaped; draft posts are not published.
"""
from pathlib import Path
from datetime import date
from html import escape
import argparse,re,json
from urllib.parse import urlsplit


def inline(text):
    # Escape all content before adding supported inline markup.
    text=escape(text)
    def link(m):
        label,url=m.group(1),m.group(2)
        if urlsplit(url).scheme not in ('','https','http','mailto') or url.startswith('//'):
            return label
        return '<a href="'+url+'">'+label+'</a>'
    text=re.sub(r'\[([^\]]+)\]\(([^\s)]+)\)',link,text)
    text=re.sub(r'`([^`]+)`',r'<code>\1</code>',text)
    text=re.sub(r'\*\*([^*]+)\*\*',r'<strong>\1</strong>',text)
    return text


def markdown(body):
    output=[];paragraph=[];items=[];code=None
    def flush():
        if paragraph:output.append('<p>'+inline(' '.join(paragraph))+'</p>');paragraph.clear()
        if items:output.append('<ul>'+''.join('<li>'+inline(x)+'</li>' for x in items)+'</ul>');items.clear()
    for line in body.splitlines():
        if line.startswith('```'):
            flush()
            if code is None:code=[]
            else:output.append('<pre><code>'+escape('\n'.join(code))+'</code></pre>');code=None
        elif code is not None:code.append(line)
        elif not line.strip():flush()
        elif re.match(r'^#{1,3} ',line):
            flush();level=min(len(line)-len(line.lstrip('#'))+1,4)
            output.append(f'<h{level}>'+inline(line.lstrip('#').strip())+f'</h{level}>')
        elif line.startswith('- '):
            if paragraph:flush()
            items.append(line[2:])
        elif re.fullmatch(r'!\[[^\]]*\]\([^\s)]+\)',line.strip()):
            flush();m=re.fullmatch(r'!\[([^\]]*)\]\(([^\s)]+)\)',line.strip());alt,url=m.groups()
            if urlsplit(url).scheme in ('','https','http') and not url.startswith('//'):
                output.append('<img class="note-image" src="'+escape(url,quote=True)+'" alt="'+escape(alt,quote=True)+'" loading="lazy">')
        else:
            if items:flush()
            paragraph.append(line.strip())
    if code is not None:raise ValueError('Unclosed fenced code block')
    flush();return '\n'.join(output)


def read_post(path):
    source=path.read_text(encoding='utf-8-sig')
    if not source.startswith('---\n'):raise ValueError(f'{path.name}: missing metadata block')
    parts=source.split('---',2)
    if len(parts)<3:raise ValueError(f'{path.name}: unclosed metadata block')
    meta={}
    for line in parts[1].splitlines():
        if not line.strip():continue
        key,value=line.split(':',1)
        value=value.strip()
        if value.startswith('"'):
            try:value=json.loads(value)
            except json.JSONDecodeError:raise ValueError(f'{path.name}: invalid quoted metadata')
        else:value=value.strip("'")
        meta[key.strip()]=value
    if meta.get('status','draft')!='published':return None
    for key in ('title','date','summary'):
        if not meta.get(key):raise ValueError(f'{path.name}: {key} is required')
    day=date.fromisoformat(meta['date']);slug=path.stem
    if not re.fullmatch(r'\d{4}-\d{2}-\d{2}-[a-z0-9]+(?:-[a-z0-9]+)*',slug):raise ValueError(f'{path.name}: use YYYY-MM-DD-short-title.md')
    if not slug.startswith(day.isoformat()):raise ValueError(f'{path.name}: filename date must match metadata date')
    return dict(meta,slug=slug,body=markdown(parts[2]),display_date=day.strftime('%d %B %Y').lstrip('0'))


def shell(title,description,body,prefix=''):
    return '''<!doctype html>
<html lang="en-AU"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="theme-color" content="#121214"><title>'''+escape(title)+''' - Supriya Shiwakoti</title><meta name="description" content="'''+escape(description,quote=True)+'''"><link rel="icon" href="'''+prefix+'''images/favicon.svg" type="image/svg+xml"><link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&amp;display=swap" rel="stylesheet"><link rel="stylesheet" href="'''+prefix+'''style.css?v=31-learning-notes"></head><body><a class="skip-link" href="#main">Skip to content</a><header class="site-header"><nav class="nav wrap study-nav" aria-label="Learning notes navigation"><a href="'''+prefix+'''index.html">Portfolio</a><a href="'''+prefix+'''learning.html">All learning notes</a></nav></header>'''+body+'''<footer class="wrap footer"><p>Supriya Shiwakoti - Learning Notes</p><a href="'''+prefix+'''index.html#contact">Get in touch</a><a href="'''+prefix+'''admin/">Manage notes</a></footer></body></html>
'''


def card(post,prefix=''):
    return '<article class="note-card"><time datetime="'+post['date']+'">'+post['display_date']+'</time><h3><a href="'+prefix+'notes/'+post['slug']+'.html">'+escape(post['title'])+'</a></h3><p>'+escape(post['summary'])+'</p></article>'


def build(root,clean=False):
    posts=[]
    for path in sorted((root/'posts').glob('*.md')):
        if not path.name.startswith('_'):
            post=read_post(path)
            if post:posts.append(post)
    posts.sort(key=lambda p:(p['date'],p['slug']),reverse=True)
    notes=(root/'notes').resolve()
    assert notes.parent==root.resolve(), 'Notes directory must remain inside the site'
    notes.mkdir(exist_ok=True)
    if clean:
        # Remove only pages created by this note generator, after validating all sources.
        for old_page in notes.glob('*.html'):
            if (re.fullmatch(r'\d{4}-\d{2}-\d{2}-[a-z0-9]+(?:-[a-z0-9]+)*',old_page.stem)
                and 'class="wrap note-reading"' in old_page.read_text(encoding='utf-8')):
                assert old_page.resolve().parent==notes
                old_page.unlink()
    for post in posts:
        body='<main id="main" class="wrap note-reading"><article><header class="note-intro"><p class="eyebrow">Learning note</p><h1>'+escape(post['title'])+'</h1><time datetime="'+post['date']+'">'+post['display_date']+'</time><p class="lead">'+escape(post['summary'])+'</p></header><div class="note-body">'+post['body']+'</div></article><a class="inline-link" href="../learning.html">Back to all learning notes</a></main>'
        (root/'notes'/(post['slug']+'.html')).write_text(shell(post['title'],post['summary'],body,'../'),encoding='utf-8')
    archive='<main id="main" class="wrap study-main"><header class="notes-heading"><p class="eyebrow">Learning in public</p><h1>Learning Notes</h1><p class="lead">Short reflections on data, statistics, Python, SQL, and software development. Newest first, with earlier notes kept in the archive.</p></header>'
    if posts:
        for year in sorted({p['date'][:4] for p in posts},reverse=True):
            archive+='<section class="notes-year" aria-labelledby="year-'+year+'"><h2 id="year-'+year+'">'+year+'</h2><div class="notes-grid">'+''.join(card(p) for p in posts if p['date'].startswith(year))+'</div></section>'
    else:archive+='<div class="notes-empty"><h2>Notes coming soon</h2><p>This is where I will share what I am learning and applying. Published notes will stay available here as the collection grows.</p></div>'
    archive+='</main>'
    (root/'learning.html').write_text(shell('Learning Notes','Notes on data, statistics, Python, SQL, and software development.',archive),encoding='utf-8')
    latest=''.join(card(p) for p in posts[:3]) if posts else '<p class="notes-empty-inline">My learning notes will appear here once published.</p>'
    fragment='''<!-- LEARNING_NOTES_START -->
<section class="section wrap learning-notes" id="learning" aria-labelledby="learning-title"><div class="notes-section-heading"><div><p class="eyebrow">Learning in public</p><h2 id="learning-title">Recent learning notes</h2></div><a class="inline-link" href="learning.html">View all notes</a></div><div class="notes-grid">'''+latest+'''</div></section>
<!-- LEARNING_NOTES_END -->'''
    home=root/'index.html';text=home.read_text(encoding='utf-8')
    if '<!-- LEARNING_NOTES_START -->' in text:
        text=re.sub(r'<!-- LEARNING_NOTES_START -->.*?<!-- LEARNING_NOTES_END -->',lambda _:fragment,text,flags=re.S)
    else:text=text.replace('<section class="section wrap contact"',fragment+'\n<section class="section wrap contact"',1)
    if 'href="learning.html">Notes</a>' not in text:text=text.replace('<a class="nav-contact"','<a href="learning.html">Notes</a><a class="nav-contact"',1)
    text=re.sub(r'style.css\?v=[^" ]+','style.css?v=31-learning-notes',text)
    home.write_text(text,encoding='utf-8')
    print(f'Published {len(posts)} notes; homepage shows {min(3,len(posts))}. Drafts are excluded from public listings.')

if __name__=='__main__':
    parser=argparse.ArgumentParser();parser.add_argument('--root',type=Path,default=Path(__file__).resolve().parents[1]);parser.add_argument('--clean',action='store_true',help='Rebuild generated pages so deleted or draft notes disappear');args=parser.parse_args();build(args.root,args.clean)

"""Prepare the static Pages artifact. Do not deploy drafts or authoring tools."""
from pathlib import Path
import shutil
root=Path(__file__).resolve().parents[1]
output=root/'_site'
output.mkdir(exist_ok=False)
for pattern in ('*.html','*.css','*.js'):
 for source in root.glob(pattern):shutil.copy2(source,output/source.name)
for folder in ('admin','notes','images','resume','vendor','evidence'):
 source=root/folder
 if source.exists():shutil.copytree(source,output/folder,ignore=shutil.ignore_patterns('__pycache__','*.pyc'))
if (root/'.nojekyll').exists():shutil.copy2(root/'.nojekyll',output/'.nojekyll')
print('Prepared _site: public pages and assets only; posts and tools excluded.')

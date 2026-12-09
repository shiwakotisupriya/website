const auth = require('../server/session');
const PATH=/^posts\/\d{4}-\d{2}-\d{2}-[a-z0-9]+(?:-[a-z0-9]+)*\.md$/;
module.exports = async (req,res) => {
 if(!auth.config().ready) return auth.json(res,503,{error:'Admin sign-in has not been configured on Vercel.'});
 if(!auth.session(req)) return auth.json(res,401,{error:'Please sign in again.'});
 if(!['GET','PUT','DELETE'].includes(req.method)) return auth.json(res,405,{error:'Method not allowed.'});
 if(req.method !== 'GET' && !auth.sameOrigin(req)) return auth.json(res,403,{error:'Request origin rejected.'});
 const cfg=auth.config();if(!/^[a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+$/.test(cfg.repo))return auth.json(res,503,{error:'Repository configuration is invalid.'});
 const base='/repos/'+cfg.repo;
 try {
  if(req.method==='GET' && req.query.action==='list') {
   const response=await auth.github(base+'/git/trees/'+encodeURIComponent(cfg.branch)+'?recursive=1');
   if(!response.ok)return auth.json(res,response.status,{error:'GitHub could not list notes. Check the server repository token.'});
   const data=await response.json();
   return auth.json(res,200,{truncated:data.truncated,tree:data.tree.filter(item=>item.type==='blob' && PATH.test(item.path)).map(({path,type,sha})=>({path,type,sha}))});
  }
  const path=req.query.path;
  if(typeof path!=='string' || !PATH.test(path))return auth.json(res,400,{error:'Only learning-note files can be managed here.'});
  let options={};
  if(req.method!=='GET') {
   const body=typeof req.body==='string'?JSON.parse(req.body):req.body;
   if(!body || typeof body!=='object')return auth.json(res,400,{error:'Invalid note.'});
   if(body.sha && !/^[a-f0-9]{40,64}$/i.test(body.sha))return auth.json(res,400,{error:'Invalid file revision.'});
   const payload={branch:cfg.branch,message:`${req.method==='DELETE'?'Delete':'Save'} learning note: ${path.split('/').pop()}`};
   if(body.sha)payload.sha=body.sha;
   if(req.method==='DELETE' && !body.sha)return auth.json(res,400,{error:'A file revision is required to delete.'});
   if(req.method==='PUT') {
    if(typeof body.content!=='string' || body.content.length>1200000 || !/^[a-z0-9+/]*={0,2}$/i.test(body.content))return auth.json(res,400,{error:'Invalid or oversized note content.'});
    const text=Buffer.from(body.content,'base64').toString('utf8');
    if(!text.startsWith('---\n') || !text.includes('\n---\n'))return auth.json(res,400,{error:'Note metadata is missing.'});
    const header=text.split('\n---\n')[0];
    const date=header.match(/^date: (\d{4}-\d{2}-\d{2})$/m)?.[1];
    if(!date || !path.startsWith('posts/'+date+'-') || !/^status: (draft|published)$/m.test(header))return auth.json(res,400,{error:'The note date or publication status is invalid.'});
    payload.content=body.content;
   }
   options={method:req.method,body:JSON.stringify(payload)};
  }
  const response=await auth.github(base+'/contents/'+path+(req.method==='GET'?'?ref='+encodeURIComponent(cfg.branch):''),options);
  if(!response.ok) {
   const messages={403:'GitHub denied the server token write access.',404:'The note or repository was not found.',409:'The note changed. Reload it before saving.',422:'This note filename may already exist.'};
   return auth.json(res,response.status,{error:messages[response.status] || 'GitHub could not complete this change.'});
  }
  const data=await response.json();
  return auth.json(res,response.status,req.method==='GET'?{sha:data.sha,content:data.content}:req.method==='DELETE'?{ok:true}:{content:{sha:data.content.sha}});
 } catch { return auth.json(res,502,{error:'Unable to complete the GitHub request. Check the repository before retrying.'}); }
};

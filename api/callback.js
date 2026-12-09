const auth = require('../server/session');
module.exports = async (req,res) => {
 auth.headers(res);
 if(req.method !== 'GET') return auth.json(res,405,{error:'Method not allowed.'});
 const cfg=auth.config();
 const flow=auth.verify(auth.cookie(req,auth.FLOW),'oauth');
 res.setHeader('Set-Cookie',auth.setCookie(auth.FLOW,'',0));
 if(!cfg.ready || !flow || req.query.state !== flow.state || typeof req.query.code !== 'string') return res.redirect(302,'/admin/?auth=failed');
 try {
  const response=await fetch('https://github.com/login/oauth/access_token',{method:'POST',signal:AbortSignal.timeout(20000),headers:{Accept:'application/json','Content-Type':'application/json'},body:JSON.stringify({client_id:process.env.GITHUB_CLIENT_ID,client_secret:process.env.GITHUB_CLIENT_SECRET,code:req.query.code,redirect_uri:cfg.origin+'/api/callback',code_verifier:flow.verifier})});
  const result=await response.json(); if(!response.ok || !result.access_token) throw Error('OAuth exchange failed');
  const profile=await fetch('https://api.github.com/user',{signal:AbortSignal.timeout(20000),headers:{Accept:'application/vnd.github+json',Authorization:'Bearer '+result.access_token}});
  const user=await profile.json();
  if(!profile.ok || typeof user.login !== 'string' || user.login.toLowerCase() !== cfg.owner.toLowerCase()) return res.redirect(302,'/admin/?auth=denied');
  const signed=auth.sign({kind:'session',login:user.login,id:user.id,exp:Date.now()+8*60*60*1000});
  res.setHeader('Set-Cookie',[auth.setCookie(auth.FLOW,'',0),auth.setCookie(auth.SESSION,signed,8*60*60)]);
  return res.redirect(302,'/admin/');
 } catch { return res.redirect(302,'/admin/?auth=failed'); }
};

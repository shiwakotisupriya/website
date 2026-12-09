const auth = require('../server/session');
module.exports = async (req,res) => {
 auth.headers(res);
 if(req.method !== 'GET') return auth.json(res,405,{error:'Method not allowed.'});
 const cfg=auth.config(); if(!cfg.ready) return res.redirect(302,'/admin/?auth=setup');
 const state=auth.crypto.randomBytes(32).toString('base64url'),verifier=auth.crypto.randomBytes(48).toString('base64url');
 res.setHeader('Set-Cookie',auth.setCookie(auth.FLOW,auth.sign({kind:'oauth',state,verifier,exp:Date.now()+600000}),600));
 const params=new URLSearchParams({client_id:process.env.GITHUB_CLIENT_ID,redirect_uri:cfg.origin+'/api/callback',scope:'read:user',state,code_challenge:auth.crypto.createHash('sha256').update(verifier).digest('base64url'),code_challenge_method:'S256',allow_signup:'false'});
 return res.redirect(302,'https://github.com/login/oauth/authorize?'+params);
};

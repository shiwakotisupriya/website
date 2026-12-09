const auth = require('../server/session');
module.exports = async (req,res) => {
 if(req.method !== 'POST') return auth.json(res,405,{error:'Method not allowed.'});
 if(!auth.sameOrigin(req)) return auth.json(res,403,{error:'Request origin rejected.'});
 res.setHeader('Set-Cookie',[auth.setCookie(auth.SESSION,'',0),auth.setCookie(auth.FLOW,'',0)]);
 return auth.json(res,200,{ok:true});
};

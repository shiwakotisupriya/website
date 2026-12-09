const auth = require('../server/session');
module.exports = async (req,res) => {
 if(req.method !== 'GET') return auth.json(res,405,{error:'Method not allowed.'});
 const cfg=auth.config(); if(!cfg.ready) return auth.json(res,200,{authenticated:false,configured:false});
 const user=auth.session(req);
 return auth.json(res,200,{configured:true,authenticated:Boolean(user),login:user?.login || null});
};

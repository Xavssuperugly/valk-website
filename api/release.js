// Asset URL points to a versioned GitHub Release. Credentials never reach clients.
export function releaseFromEnv(env) {
 const {VALK_RELEASE_URL:url,VALK_RELEASE_SHA256:sha256,VALK_RELEASE_VERSION:version}=env;
 if(!url||!sha256||!version)return null;
 let parsed;try{parsed=new URL(url);}catch{return null;}
 if(parsed.protocol!=='https:'||parsed.username||parsed.password||!/^[a-f\d]{64}$/i.test(sha256))return null;
 return {url,sha256:sha256.toLowerCase(),version};
}
export default function handler(req,res){
 res.setHeader('Cache-Control','no-store');
 if(req.method!=='GET')return res.status(405).json({error:'GET required'});
 const release=releaseFromEnv(process.env);
 if(!release)return res.status(503).json({error:'No Valk release has been published yet.'});
 return res.status(200).json(release);
}


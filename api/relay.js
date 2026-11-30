import { createHash, randomBytes, randomInt } from 'node:crypto';

const digest = value => createHash('sha256').update(value).digest('hex');
const secret = () => randomBytes(32).toString('hex');
const PREFIX = 'valk:v1:';
export async function redis(command) {
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  if (!url || !token) throw Object.assign(Error('Online pairing is not configured. Connect Upstash Redis to the Vercel project and redeploy.'), { status: 503 });
  const response = await fetch(url, { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify(command), signal: AbortSignal.timeout(5000) });
  if (!response.ok) throw Error('Session storage unavailable');
  const data = await response.json();
  if (data.error) throw Error('Session storage unavailable');
  return data.result;
}

// Every read/modify/write operation is atomic, including one-time code claims.
export const SCRIPT = `
local action=ARGV[1]
local input=cjson.decode(ARGV[2])
local now=tonumber(ARGV[3])
local function fail(status,message) return cjson.encode({status=status,error=message}) end
if action=='create' then
 if redis.call('EXISTS',KEYS[2])==1 then return fail(409,'Retry code allocation') end
 redis.call('SET',KEYS[1],ARGV[4],'EX',120)
 redis.call('SET',KEYS[2],input.id,'EX',300)
 return cjson.encode({status=200,code=input.code,id=input.id,token=input.token})
end
if action=='claim' then
 local id=redis.call('GET',KEYS[2])
 if not id then return fail(404,'Code is invalid or expired. Get a new code in Valk.') end
 local key='valk:v1:session:'..id
 local raw=redis.call('GET',key)
 if not raw then return fail(404,'Valk is offline. Get a new code in Valk.') end
 local s=cjson.decode(raw)
 if now-s.updated>15000 then return fail(409,'Valk is offline. Try again when it is running.') end
 s.controllers=s.controllers or {}
 if s.controller then s.controllers[s.controller]=now;s.controller=nil end
 for hash,seen in pairs(s.controllers) do if type(seen)=='number' and now-seen>30000 then s.controllers[hash]=nil end end
 local count=0;for _,_ in pairs(s.controllers) do count=count+1 end
 if count>=4 then return fail(409,'Four browsers are already connected.') end
 if count==0 then s.controllers[input.hash]=now;s.approved=true
 else
  if s.pending and now-(s.pendingAt or 0)<10000 then return fail(409,'Another connection is awaiting approval.') end
  s.pending=input.hash;s.pendingAt=now;s.requested=true
 end
 redis.call('SET',key,cjson.encode(s),'KEEPTTL')
 return cjson.encode({status=200,id=id,token=input.token})
end
local raw=redis.call('GET',KEYS[1])
if not raw then return fail(401,'Session ended. Get a new code in Valk.') end
local s=cjson.decode(raw)
if now-s.created>28800000 then redis.call('DEL',KEYS[1]);return fail(401,'Session expired. Get a new code in Valk.') end
local owner=input.hash==s.owner
s.controllers=s.controllers or {}
if s.controller then s.controllers[s.controller]=now;s.controller=nil end
if s.pending and now-(s.pendingAt or 0)>=10000 then s.pending=nil;s.requested=false end
local seen=s.controllers[input.hash]
local controller=seen~=nil and (seen==true or now-seen<=30000)
local candidate=input.hash==s.pending
if not owner and not controller and not candidate then return fail(401,'Session not authorized') end
if action=='close' then
 if owner then redis.call('DEL',KEYS[1]);redis.call('DEL','valk:v1:code:'..s.code)
 else
  s.controllers[input.hash]=nil
  if candidate then s.pending=nil;s.requested=false end
  redis.call('SET',KEYS[1],cjson.encode(s),'KEEPTTL')
 end
 return cjson.encode({status=200})
end
if action=='tick' then
 if not owner then return fail(403,'Desktop authorization required') end
 s.fields=input.fields;s.active=input.active;s.updated=now;s.applied=input.ack
 if s.pending and input.request==s.pending then
  if input.approval=='allow' then s.controllers[s.pending]=now;s.approved=true;s.pending=nil;s.requested=false
  elseif input.approval=='deny' then s.pending=nil;s.requested=false end
 end
 redis.call('SET','valk:v1:code:'..s.code,input.session,'EX',120)
 if input.ack==s.revision then s.updates={} end
 redis.call('SET',KEYS[1],cjson.encode(s),'EX',120)
 return cjson.encode({status=200,requested=s.requested,request=s.pending or '',approved=s.approved,revision=s.revision,updates=s.updates})
end
if candidate then return cjson.encode({status=202,pending=true,active=false,fields={}}) end
if not controller then return fail(403,'Browser authorization required') end
if not s.approved then return cjson.encode({status=202,pending=true,active=false,fields={}}) end
if action=='state' then s.controllers[input.hash]=now;redis.call('SET',KEYS[1],cjson.encode(s),'KEEPTTL');return cjson.encode({status=200,active=s.active and now-s.updated<15000,fields=s.fields,applied=s.applied or 0}) end
if action=='update' then
 if not s.active or now-s.updated>=15000 then return fail(409,'Valk is offline') end
 local found=nil
 for _,f in ipairs(s.fields) do if f.id==input.id then found=f;break end end
 if not found or not found.available then return fail(400,'Setting unavailable') end
 local v=input.value;local valid=false
 if found.type=='toggle' then valid=type(v)=='boolean'
 elseif found.type=='colour' then
  valid=type(v)=='table' and #v==3
  if valid then for _,c in ipairs(v) do if type(c)~='number' or c<0 or c>1 then valid=false end end end
 else valid=type(v)=='number' and v>=found.min and v<=found.max
  if valid and (found.type=='integer' or found.type=='key') then valid=v==math.floor(v) end
 end
 if not valid then return fail(400,'Invalid setting value') end
 s.revision=s.revision+1;s.updates[input.id]=v
 redis.call('SET',KEYS[1],cjson.encode(s),'KEEPTTL')
 return cjson.encode({status=202,queued=true,revision=s.revision})
end
return fail(400,'Unsupported action')
`;

async function limit(key, max, seconds, db) {
  const count = await db(['EVAL', "local n=redis.call('INCR',KEYS[1]);if n==1 then redis.call('EXPIRE',KEYS[1],ARGV[1]) end;return n", 1, PREFIX + key, seconds]);
  if (count > max) throw Object.assign(Error('Too many requests. Try again shortly.'), { status: 429 });
}

export async function processRequest(body, ip, db = redis) {
  const action = body?.action;
  if (!['create','claim','tick','state','update','close'].includes(action)) return { status: 400, error: 'Invalid action' };
  const now = Date.now();
  let input = { ...body }, sessionKey = PREFIX + 'session:' + body.session, codeKey = PREFIX + 'unused';
  if (action === 'create' || action === 'claim') {
    await limit('rate:' + action + ':' + digest(ip), action === 'claim' ? 5 : 10, 60, db);
    await limit('global:' + action, action === 'claim' ? 100 : 100, 60, db);
  } else {
    if (!/^[a-f0-9]{32}$/.test(body.session || '') || !/^[a-f0-9]{64}$/.test(body.token || '')) return { status: 401, error: 'Session not authorized' };
    input.hash = digest(body.token); delete input.token;
    await limit('requests:' + body.session, 300, 60, db);
  }
  if (action === 'create') {
    for (let attempt = 0; attempt < 10; attempt++) {
      const id = randomBytes(16).toString('hex'), token = secret(), code = String(randomInt(100000)).padStart(5, '0');
      const state = { owner: digest(token), code, created: now, updated: now, active: false, fields: [], requested: false, approved: false, revision: 0, updates: {} };
      const result = JSON.parse(await db(['EVAL', SCRIPT, 2, PREFIX+'session:'+id, PREFIX+'code:'+code, action, JSON.stringify({ id, token, code }), now, JSON.stringify(state)]));
      if (result.status !== 409) return result;
    }
    return { status: 503, error: 'Pairing is busy. Try again shortly.' };
  }
  if (action === 'claim') {
    if (!/^\d{5}$/.test(body.code || '')) return { status: 400, error: 'Enter exactly five digits.' };
    const token = secret();input = { hash: digest(token), token };codeKey = PREFIX+'code:'+body.code;
  }
  if (action === 'tick' && (!Array.isArray(body.fields) || body.fields.length > 1000 || typeof body.active !== 'boolean' || !Number.isSafeInteger(body.ack))) return { status: 400, error: 'Invalid desktop state' };
  if (action === 'update' && (typeof body.id !== 'string' || body.id.length > 100)) return { status: 400, error: 'Invalid setting' };
  return JSON.parse(await db(['EVAL', SCRIPT, 2, sessionKey, codeKey, action, JSON.stringify(input), now]));
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control','no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST required' });
  if (!req.headers['content-type']?.startsWith('application/json')) return res.status(415).json({ error: 'JSON required' });
  const origin = req.headers.origin;
  if (origin && origin !== 'https://valk-website-alpha.vercel.app' && origin !== 'https://' + req.headers.host) return res.status(403).json({ error: 'Invalid origin' });
  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
    if (!body || JSON.stringify(body).length > 250000) return res.status(413).json({ error: 'Request too large' });
    const ip = String(req.headers['x-vercel-forwarded-for'] || req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown').split(',')[0].trim();
    const result = await processRequest(body, ip);const { status, ...data } = result;
    return res.status(status).json(data);
  } catch (e) { return res.status(e.status || 503).json({ error: e.status ? e.message : 'Online pairing is temporarily unavailable. Try again shortly.' }); }
}

import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
test('page resources, control IDs and deployment output are consistent',()=>{
 const html=fs.readFileSync(path.join(root,'public/index.html'),'utf8'),app=fs.readFileSync(path.join(root,'public/app.js'),'utf8');
 const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);assert.equal(new Set(ids).size,ids.length,'duplicate HTML IDs');
 for(const match of app.matchAll(/\$\('([^']+)'\)/g))assert.ok(ids.includes(match[1]),'missing UI element '+match[1]);
 for(const file of ['styles.css','app.js','bridge.js','favicon.svg'])assert.ok(fs.existsSync(path.join(root,'public',file)));
 assert.match(html,/<script type="module" src="\/app.js"><\/script>/);assert.doesNotMatch(html,/<script>([\s\S]*?)<\/script>/);
 const config=JSON.parse(fs.readFileSync(path.join(root,'vercel.json'),'utf8'));assert.equal(config.outputDirectory,'dist');
 assert.ok(config.headers[0].headers.some(h=>h.key==='Referrer-Policy'&&h.value==='no-referrer'));
});

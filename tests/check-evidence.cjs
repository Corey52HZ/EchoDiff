'use strict';
// Recompute the statistics of this selected sample without contacting any website.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const html=fs.readFileSync(path.join(__dirname,'..','Research.html'),'utf8');
const rows=JSON.parse(/<script type="application\/json" id="ledger">([^<]*)<\/script>/.exec(html)[1]);
const uniq=a=>new Set(a).size;
const active=rows.filter(r=>['A','B'].includes(r.cat)),direct=rows.filter(r=>r.cat==='A');
const numBy=(list,prop)=>list.reduce((a,k)=>{a[k[prop]]=(a[k[prop]]||0)+1;return a},{});
const stats={all:rows.length,categories:numBy(rows,'cat'),platforms:numBy(rows,'platform'),
  activeAccounts:uniq(active.map(x=>x.platform+'|'+x.account.toLowerCase())),activeThreads:uniq(active.map(x=>x.root)),
  activeDates:uniq(active.map(x=>x.date.slice(0,10))),directThreads:uniq(direct.map(x=>x.root)),
  manual:active.filter(r=>/排查|自写/.test(r.signal)).length,cash:active.filter(r=>/自报付费|自报加购|自报退订/.test(r.signal)).length};
assert.equal(rows.length,uniq(rows.map(x=>x.url)));
assert.equal(rows.length,uniq(rows.map(x=>x.id)));
assert.equal(stats.activeAccounts,active.length);
for(const r of rows){
 const u=new URL(r.url);
 assert.equal(u.protocol,'https:');
 assert.ok(['www.reddit.com','github.com','news.ycombinator.com','x.com'].includes(u.hostname));
 assert.ok(r.date>='2026-11-29T03:39:04Z'&&r.date<'2026-12-29T03:39:04Z');
 if(r.platform==='𝕏'){
  const instant=Number((BigInt(u.pathname.split('/').at(-1))>>22n)+1288834974657n);
  assert.equal(new Date(instant).toISOString().slice(0,19)+'Z',r.date);
 }
}
assert.deepEqual(stats,{all:70,categories:{A:13,B:30,C:10,D:10,E:7},platforms:{GitHub:27,Reddit:18,'Hacker News':10,'𝕏':15},activeAccounts:43,activeThreads:39,activeDates:21,directThreads:11,manual:18,cash:11});
const v=[1552,1348,1148,1580,2281,1093],w=[5653,5161,5185,5931,5349,4921];
const z=v.map((a,i)=>w[i]/a).sort((a,b)=>a-b),sum=a=>a.reduce((s,n)=>s+n,0);
assert.equal(((z[2]+z[3])/2).toFixed(2),'3.79');assert.equal((sum(w)/sum(v)).toFixed(2),'3.58');
console.log(JSON.stringify(stats,null,2));

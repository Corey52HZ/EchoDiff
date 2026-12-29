'use strict';
/* Optional, read-only check for a local copy of mstuart/peek's public test/fixtures. */
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const reader=require('../src/engine.js'),sources=require('../docs/public-fixtures.json');
async function check(root) {
  if(!root)throw Error('Specify a local checkout of peek/test/fixtures. No files will be downloaded.');
  let verified=0,total=0,missing=0;
  for(const source of sources){
    const part=source.source.split('/test/fixtures/')[1];
    if(!/^(claude-code|codex)\/[A-Za-z0-9./_-]+\.jsonl$/.test(part)||part.includes('..'))throw Error('Bad fixture descriptor');
    const full=path.join(root,part);
    const collector=reader.createCollector(),f=collector.begin(0,'auto',part.includes('/subagents/'));
    await reader.readLines(fs.createReadStream(full),f.read);f.finish();
    const {events,stats}=collector.data();
    assert.deepEqual(events.map(e=>e.chars),source.chars,part);
    assert.equal(stats.unpaired,source.unpaired,part);
    verified+=events.length;total+=events.reduce((a,b)=>a+b.chars,0);missing+=stats.unpaired;
  }
  console.log('PASS',sources.length,'public fixtures,',verified,'results,',total,'characters,',missing,'unpaired.');
}
check(process.argv[2]).catch(e=>{console.error(e.code==='ENOENT'?'Check the location and fixture version.':e.message);process.exitCode=1});

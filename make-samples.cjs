'use strict';
const fs=require('node:fs'),path=require('node:path');
const probe=require('./src/probe.js'),samples=require('./src/samples.js');
const base=path.join(__dirname,'samples');
fs.mkdirSync(base,{recursive:true});
fs.writeFileSync(path.join(base,probe.filename),probe.file);
for(const v of ['rise','probe'])for(const provider of (v==='rise'?['cc','cx']:['cc']))for(let side=0;side<3;side++){
  const name=v==='probe'?'Control':provider==='cc'?'ClaudeCode':'Codex';
  const dir=path.join(base,name,['A-before','B-after','C-retest'][side]);fs.mkdirSync(dir,{recursive:true});
  for(let i=0;i<6;i++){
    const rows=samples.makeTrial(v,provider,side,i);
    fs.writeFileSync(path.join(dir,name+'-'+(side+1)+'-'+(i+1)+'.jsonl'),rows.map(a=>JSON.stringify(a)).join('\n')+'\n');
  }
}

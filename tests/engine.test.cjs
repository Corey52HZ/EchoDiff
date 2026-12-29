'use strict';
const {test}=require('node:test'), assert=require('node:assert/strict');
const R=require('../src/engine.js'),P=require('../src/probe.js'), C=require('../src/compare.js'),
      S=require('../src/samples.js'), T=require('../src/report.js'),{gate}=require('../cli.cjs');
function cc(o={}){
  const {sid='s',cwd='/repo',model='claude-opus-5-5',step='m',id='call',version='2.1.1',cmd='npm test',output='result',agent=false,time='2026-12-05T11:00:00Z',tool='Bash',entrypoint='cli'}=o;
  const base={sessionId:sid,version,cwd,isSidechain:agent,timestamp:time,entrypoint};
  return [{...base,type:'assistant',uuid:'a-'+step,message:{role:'assistant',id:step,model,content:[{type:'tool_use',id,name:tool,input:{command:cmd}}]}},
    {...base,type:'user',uuid:'u-'+id,message:{role:'user',content:[{type:'tool_result',tool_use_id:id,content:output,is_error:!!o.error}]}}];
}
function cx({sid='s',model='gpt-5.5',id='cx',cmd='git diff',name='exec_command',output='result',time='2026-12-05T11:00:00Z',workdir='/repo',sub=false}={}){
  const r=(type,payload)=>({type,timestamp:time,payload});
  return [r('session_meta',{id:sid,cli_version:'0.9.0',cwd:'/repo',source:sub?{subagent:{}}:'cli'}),r('turn_context',{turn_id:'turn-'+id,model}),
    r('response_item',{type:'function_call',name,call_id:id,arguments:JSON.stringify({cmd,workdir})}),
    r('response_item',{type:'function_call_output',call_id:id,output})];
}
function data(...files){
  const d=R.createCollector();
  for(let [i,file] of files.entries()){
    const f=d.begin(i,file.slot||'auto',file.agentFile);
    for(let line of file.rows||file)f.read(typeof line==='string'||line===null?line:JSON.stringify(line));
    f.finish(!!file.error);
  }
  return d.data();
}
const pair=(a,b)=>C.run(data({slot:'A',rows:cc({sid:'a',...a})},{slot:'B',rows:cc({sid:'b',...b})}));
test('Unicode code points / empty output / multimodal text only',()=>{
  assert.equal(R.points('a🐼猫\n'),4);
  assert.equal(R.points('a\u0300'),2);
  const r=data(cc({output:[{type:'text',text:'a🍎'},{type:'image',data:'private'},{type:'text',text:'测试'}]}));
  assert.equal(r.events[0].chars,4);assert.equal(r.stats.partial,1);
  assert.equal(data(cc({output:{type:'image'}})).stats.unreadable,1);
  assert.equal(data(cc({output:''})).events[0].chars,0);
});
test('IDs pair out of order inside a file',()=>{
  const a=cc({output:'🐼'}),b=cc({id:'b',step:'b',output:'xyz'});
  const r=data([a[1],b[0],b[1],a[0]]);
  assert.deepEqual(r.events.map(e=>e.chars).sort(),[1,3]);
});
test('Parallel tools share the same Claude message ID and model step',()=>{
  const a=cc({cmd:'git diff'}),b=cc({id:'b',cmd:'git diff'});a[0].message.content.push(b[0].message.content[0]);
  const s=data([a[0],b[1],a[1]]);
  assert.equal(C.summarize(s.events,'step').units,1);assert.equal(s.events[1].index,1);
});
test('Streaming duplicates and repeated result UUIDs are deduplicated',()=>{
  const f=cc();const s=data([f[0],f[0],f[1],f[1]]);
  assert.equal(s.events.length,1);assert.equal(s.stats.duplicate,2);
});
test('Main and sidechain calls are separated',()=>{
  const s=data([...cc(),...cc({agent:true})]);
  assert.equal(s.events.length,2);
  assert.equal(C.choices(s,{role:'main'}).filtered.length,1);
  assert.equal(C.choices(s,{role:'all'}).filtered.length,2);
  assert.equal(C.choices(s,{role:'sub'}).filtered.length,1);
});
test('Subagent files are recognized without a role in the lines',()=>{
  const s=data({rows:cc(),agentFile:true});assert.equal(s.events[0].child,true);
});
test('Unequal identifiers, ambiguity and partial files are not guessed',()=>{
  let a=cc();a[1].message.content[0].tool_use_id='no';
  assert.equal(data(a).stats.unpaired,1);
  let b=cc(),c=cc({step:'b'});assert.equal(data([b[0],c[0],c[1]]).stats.ambiguous,2);
  assert.equal(data({rows:cc(),error:true}).events.length,0);
});
test('No pairing across separate files or sessions',()=>{
  const a=cc(),b=cc({sid:'b'});
  assert.equal(data([a[0]],[a[1]]).events.length,0);assert.equal(data([a[0],b[1]]).events.length,0);
});
test('Repeated files and A/B overlap count only once',()=>{
  const s=data({slot:'A',rows:cc()},{slot:'B',rows:cc()});
  assert.equal(s.events.length,1);assert.equal(s.stats.duplicate,1);assert.equal(s.stats.overlap,1);assert.equal(gate(C.run(s),20),2);
});
test('Only shell content is counted, never metadata or user text',()=>{
  const f=cc({output:'A'});f[0].message.content.push({type:'text',text:'unrelated'});
  f[1].toolUseResult={stdout:'huge'};let s=data([...f,...cc({id:'read',tool:'Read'})]);
  assert.equal(s.events[0].chars,1);assert.equal(s.events.length,1);assert.equal(s.stats.ignoredTools,1);
});
test('Codex output formats and Bash names',()=>{
  assert.equal(data(cx({output:{content_items:[{type:'input_text',text:'123'}]}})).events[0].chars,3);
  assert.equal(data(cx({output:[{type:'output_text',text:'1234'}]})).events[0].chars,4);
  assert.equal(data(cx({name:'shell_command',output:'Process exited with code 1\nOutput:\nno'})).events[0].failed,true);
  assert.equal(data(cx({sub:true})).events[0].child,true);assert.equal(data(cc({tool:'PowerShell'})).events[0].family,'test');
});
test('Old local_shell_call argv and call IDs work',()=>{
  const a=cx();a[2].payload={type:'local_shell_call',call_id:'cx',action:{type:'exec',command:['bash','-lc','git diff']}};
  const s=data(a);assert.equal(s.events.length,1);assert.equal(s.events[0].family,'diff');
});
test('Codex event_msg output mirrored alongside response_item is not double counted',()=>{
  const a=cx();a.push({type:'event_msg',payload:{type:'exec_command_end',call_id:'cx',aggregated_output:'result'}});
  assert.equal(data(a).events.length,1);
});
test('A benchmark cut and role groups never mix providers',()=>{
  const d=data(cc(),cx());assert.equal(C.choices(d,{src:'cx'}).filtered.length,1);assert.equal(C.choices(d,{src:'cc'}).filtered.length,1);
});
test('Exact match uses full argument string, model, role, directory and tool name',()=>{
  assert.equal(pair({},{version:'2.2.0'}).result.match.matches,1);
  for(let changes of [{cwd:'/other'},{cmd:'npm test '},{model:'other-model'},{tool:'PowerShell'},{cwd:''},{model:''}]){
    assert.equal(pair({},changes).result.match.matches,0);
  }
  assert.equal(pair({cwd:''},{cwd:''}).result.match.matches,0);
  const d=data({slot:'A',rows:cx({sid:'1'})},{slot:'B',rows:cx({sid:'2',workdir:'/tmp'})});
  assert.equal(C.run(d).result.match.matches,0);
});
test('Partial or malformed log lines are counted and valid data survives',()=>{
  const s=data([null,'','no','["bad"]',...cc()]);
  assert.equal(s.stats.malformed,2);assert.equal(s.stats.oversize,1);assert.equal(s.events.length,1);
});
test('Streaming UTF-8, BOM, CRLF, skipped huge line, incomplete final line',async()=>{
  const rows=[],bytes=Buffer.from('\ufeff猫😌\r\n123456789012345\nlast');
  const parts=Array.from(bytes,(_,i)=>bytes.subarray(i,i+1));
  await R.readLines(parts,(s,p)=>rows.push([s,p]),12);
  assert.deepEqual(rows.map(r=>r[0]),['猫😌\r',null,'last']);
  assert.equal(bytes.subarray(rows[2][1].offset).toString(),'last');
  assert.equal(rows[0][1].bytes,11);
});
test('Invalid UTF-8 is not accepted as a valid record',async()=>{
  const coll=R.createCollector(),f=coll.begin(0);await R.readLines([Buffer.from([255,10])],f.read);f.finish();
  assert.equal(coll.data().stats.malformed,1);
});
test('Version numbers sort numerically. UTC split includes exact pivot in B',()=>{
  const s=data(cc({version:'2.1.9'}),cc({version:'2.1.10',sid:'s2',time:'2026-12-05T12:00:00Z'}));
  const selection=C.choices(s);assert.equal(selection.options.left,'2.1.9');assert.equal(selection.options.right,'2.1.10');
  const v=C.choices(s,{mode:'time',pivot:Date.parse('2026-12-05T12:00:00Z')});assert.equal(v.B.length,1);assert.equal(v.A.length,1);
});
test('ASCII and PowerShell reference cases have three different known answers',()=>{
  assert.equal(P.file.length,36864);
  assert.deepEqual(P.cases.map(x=>x.rows.length),[16,96,384]);
  for(let c of P.cases){
    for(let cmd of [c.sh,c.ps]){
      const d=data(cc({cmd,tool:cmd===c.sh?'Bash':'PowerShell',output:c.rows.join('\r\n')}));
      assert.equal(d.events[0].probe.seen,c.rows.length);assert.equal(d.events[0].probe.extra,0);
    }
  }
});
test('Missing, duplicated, and wrong control lines are separately detectable',()=>{
  const f=P.cases[0],v=f.rows.slice(1);v.push(v[0],P.cases[2].rows[42],f.rows[0].slice(0,-1));
  const x=P.check('head',P.collect(v.join('\n')));assert.equal(x.seen,15);assert.equal(x.extra,2);
  assert.equal(P.identify(f.sh+' && echo 1'),null);
});
test('Quick repeats are scoped to session and command, not every subsequent call',()=>{
  const r=data(cc(),cc({step:'b',id:'b',time:'2026-12-05T11:03:00Z'}),cc({step:'c',id:'c',time:'2026-12-05T11:06:01Z'}),cc({sid:'ss'}));
  assert.equal(C.summarize(r.events).repeated,1);
});
test('Median and nearest-rank P90 include zero-length text',()=>{
  const s=data(...Array.from({length:10},(_,i)=>cc({sid:'s'+i,output:'a'.repeat(i)})));
  const a=C.summarize(s.events);assert.equal(a.n,10);assert.equal(a.median,4.5);assert.equal(a.p90,8);
  const v=pair({output:''},{output:'abcd'}).result;assert.equal(v.frac,null);assert.equal(v.delta,4);
});
test('Manual groups disallow double counting, classify a changed input as unmatched',()=>{
  const s=pair({cmd:'npm test',output:'a'},{cmd:'npm test --silent',output:'ab'}).result;
  assert.equal(s.parts.mix,1);assert.equal(s.match.level,'none');
});
test('Only the single-observation side is described, not a fictitious change',()=>{
  const r=C.run(data({slot:'A',rows:cc()}));assert.equal(r.result.delta,null);assert.equal(r.result.frac,null);
  assert.equal(C.cleanReport(r).components,null);assert.equal(gate(r),2);
});
test('Commands and secrets never enter reports, labels, Markdown or CSV',()=>{
  const input={cwd:'/Users/private/private-id',model:'<script>private-model',cmd:'echo private-secret $(#test)',version:'1.2.3-private-build',output:'private-password'};
  const r=pair(input,input);
  const out=[JSON.stringify(C.cleanReport(r)),T.exportCSV(r),T.exportMarkdown(r),T.exportMarkdown(r,false,true)];
  for(const v of out){assert(!/private|<script>|Users|2026-12-05|offset/.test(v))}
  assert.equal(r.result.a.versions[0],'?');
});
test('Sample flag is retained after import and clear in all exports',()=>{
  const run=C.run(S.example());assert.equal(C.cleanReport(run).example,true);assert.match(T.exportMarkdown(run),/合成示例/);assert.match(T.exportCSV(run),/synthetic/);
});
test('Algebraic identity, reversal and scale over 500 deterministic random cohorts',()=>{
  let seed=117;const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  function gen(){return Array.from({length:1+Math.floor(40*rand())},(_,i)=>({session:i%6,step:i,command:Math.floor(rand()*8),
    project:rand()>.1?1:0,model:'x',family:'test',chars:Math.floor(rand()*1e5),time:0,explicitStep:true}))}
  const near=(x,y)=>assert(Math.abs(x-y)<1e-6);
  for(let i=0;i<500;i++){
    const a=gen(),b=gen(),basis=i%2?'step':'session';const f=C.compare(a,b,basis),back=C.compare(b,a,basis);
    near(f.parts.size+f.parts.rate+f.parts.mix,f.delta);near(f.delta,-back.delta);
    for(const k of ['size','rate','mix'])near(f.parts[k],-back.parts[k]);
    near(C.sum(f.commands,x=>x.delta),f.delta);near(C.sum(f.families,x=>x.delta),f.delta);
  }
});
test('Diagnostic guard distinguishes noisy observations, a rise and a retest',()=>{
  assert.equal(gate(C.run(S.example('sparse')),25),2);
  assert.equal(gate(C.run(S.example('probe')),25),3);
  assert.equal(gate(C.run(S.example('rise')),25),3);
  assert.equal(gate(C.run(S.example('rise'),{left:'B',right:'C'}),25),0);
  assert.equal(gate(C.run(S.example('batch')),25),0);
  assert.equal(gate(C.run(S.example('batch'),{basis:'step'}),25),3);
});

test('A single version without separable timestamps stays available for a one-sided report',()=>{
  for(const t of [null,'bad ISO','2026-12-04T00:00:00Z']){
    const v=C.run(data(cc({time:t}),cc({time:t,sid:'other'})));
    assert.equal(v.selection.options.mode,'single');assert.equal(v.result.a.n,0);assert.equal(v.result.b.n,2);
    assert.equal(v.result.delta,null);assert.deepEqual(v.alerts,['noSplit']);
    assert.equal(C.cleanReport(v).groups.b,'all');
  }
});
test('The auto time split advances past a repeated earliest timestamp',()=>{
  const d=data(cc(),cc({sid:'2'}),cc({sid:'3'}),cc({sid:'4',time:'2026-12-06T00:00:00Z'}));
  const s=C.choices(d);assert.equal(s.options.mode,'time');assert.equal(s.A.length,3);assert.equal(s.B.length,1);
});
test('Manual B to C and swaps keep their original group labels in every export',()=>{
  const run=C.run(S.example('rise'),{left:'B',right:'C'});
  assert.deepEqual(C.cleanReport(run).groups,{a:'B',b:'C'});
  assert.match(T.exportMarkdown(run),/A ← B \/ B ← C/);
  assert.match(T.exportCSV(run),/,manual,B,C,/);
  const swapped=C.run(S.example(),{left:'C',right:'B'});
  assert.equal(swapped.result.delta,-run.result.delta);
});
test('Reasons for non-pairing and both coverage denominators agree with totals',()=>{
  for(const [other,cause] of [[{cwd:''},'missing'],[{cwd:'/other'},'context'],[{model:'gpt-5.5'},'context'],[{cmd:'npm test --verbose'},'different']]){
    const v=pair({},other).result;
    const b=v.commands.find(row=>row.b.n);
    assert.equal(b.reason,cause);assert.equal(v.match.unmatched[cause].b,1);
    assert.equal(v.match.charsCoverageB,0);assert.equal(v.match.coverageB,0);
  }
  const m=C.run(S.example('rise')).result.match;
  assert.equal(m.matchedA+Object.values(m.unmatched).reduce((a,v)=>a+v.a,0),54);
  assert.ok(m.charsCoverageB>m.coverageB);
});
test('A changed max_output_tokens is called out without exposing values or breaking exact pairs',()=>{
  const x=cx({sid:'1'}),y=cx({sid:'2'});
  for(const [rows,cap] of [[x,1315153],[y,3444056]]){
    const p=rows[2].payload;
    p.arguments=JSON.stringify({...JSON.parse(p.arguments),max_output_tokens:cap});
  }
  const v=C.run(data({slot:'A',rows:x},{slot:'B',rows:y}));
  assert.equal(v.result.match.matches,1);assert.equal(v.result.match.changedCaps,1);
  assert.ok(v.alerts.includes('caps'));
  for (const str of [JSON.stringify(C.cleanReport(v)),T.exportMarkdown(v),T.exportCSV(v)])assert.doesNotMatch(str,/1315153|3444056/);
});
test('Likely partial previews and still-running shells are flagged, not silently expanded',()=>{
  const v=pair({output:'<persisted-output>\npreview\n'},{output:'Process running with session ID 6444\nOutput:\nabc'});
  assert.equal(v.result.a.shortened,1);assert.equal(v.result.b.running,1);
  assert.ok(v.alerts.includes('running'));assert.ok(v.alerts.includes('shortened'));
  for(const s of ['Warning: truncated output','a… 1224 tokens truncated …b','[Truncated]','Output truncated by user']){
    assert.equal(R.measure(s).shortened,true);
  }
  assert.equal(R.measure('The normal result is quite long').shortened,false);
});
test('Informational file fallback warning when session IDs are absent',()=>{
  const a=cc();for(const v of a)delete v.sessionId;
  const s=C.run(data(a));assert.ok(s.alerts.includes('session'));assert.equal(s.stats.missingSession,1);
});
test('Many matching short calls cannot hide low text coverage from a huge new return',()=>{
  const d=S.example('rise');const v=d.events.find(e=>e.slot==='B'&&e.family==='build');
  v.chars=1e7;
  const r=C.run(d);
  assert.equal(r.result.match.level,'usable');assert.ok(r.alerts.includes('lowChars'));assert.equal(gate(r,1),2);
});
test('When a negative outlier is largest in absolute value, investigate a positive family for a rise',()=>{
  const r={both:true,delta:5,families:[{family:'read',delta:-13},{family:'test',delta:11},{family:'diff',delta:7}]};
  assert.equal(T.priorityFamily(r).family,'test');
});

test('Acceptance is optional, bounded, numeric, and separate from shell status',()=>{
  for(const x of ['',',','1/0,1/1','3/2,2/2','0/0,0/0','2/2,1/2 hello','a/b,c/d','1/1,7/1','-1/2,2/2','1/2,1/1000000',null])assert.equal(C.parseOutcomes(x),null);
  for(const [value,state] of [['0/15,0/15','zero'],['3/3,2/3','lower'],['1/2,1/2','partial'],['1/1,3/3','unequal'],['4/4,4/4','passed']]){
    const v=C.parseOutcomes(value);assert.equal(v.origin,'manual');assert.equal(v.state,state);
  }
  assert.equal(C.cleanReport(C.run(S.example())).outcomes,null);
});
test('An overall shorter result can still be an unsuccessful task or an incomplete control',()=>{
  const d=S.example(),o={left:'B',right:'C',outcomes:'6/6,3/6'};
  const v=C.run(d,o);assert(v.result.frac<0);
  assert.equal(gate(v,25),3);assert.match(T.verdict(v.result),/通过率下降/);
  for(const s of [T.exportMarkdown(v),T.issueSummary(v)])assert.match(s,/6\/6 → B 3\/6/);
  assert.equal(gate(C.run(d,{...o,outcomes:'0/6,5/6'}),25),2);
  assert.equal(gate(C.run(d,{...o,outcomes:'6/6,6/6'}),25),0);
  assert.equal(gate(C.run(S.example('probe'),{outcomes:'6/6,6/6'}),25),3);
});
test('Support summaries also omit raw content and only the largest return is located for each side',()=>{
  const d=data({slot:'A',rows:cc({sid:'z',cwd:'/SECRET',cmd:'SECRET'})},{slot:'B',rows:[...cc({sid:'b',cwd:'/SECRET',cmd:'SECRET',output:'z'}),...cc({sid:'b',cwd:'/SECRET',cmd:'SECRET',output:'long SECRET',id:'r',step:'s2'})]});
  const v=C.run(d,{outcomes:'2/2,2/2'});
  assert.equal(v.result.commands[0].refs[1].line,3);
  for(const s of [T.issueSummary(v),T.issueSummary(v,false,true)])assert.doesNotMatch(s,/SECRET|2026-12-05|offset/);
});

test('Truncation map groups recurring holes with an explicit stride and no raw text',()=>{
  const v=C.run(S.example('probe'));
  const q=v.result.probe.b.find(x=>x.id==='full');
  assert.deepEqual(q.gaps,[{start:17,end:368,stride:1,count:6}]);
  assert.match(T.exportMarkdown(v),/17–368 · 6\/6/);
  const c=P.cases.find(c=>c.id==='filter');
  const one=P.check('filter',P.collect(c.rows.slice(3).join('\n')));
  const two=P.check('filter',P.collect(c.rows.slice(2).join('\n')));
  const [out]=P.summarize([{probe:one},{probe:two}]);
  assert.deepEqual(out.gaps,[{start:4,end:8,stride:4,count:2},{start:12,end:12,stride:4,count:1}]);
  assert.equal(out.missing,5);assert.equal(out.seen,187);
  assert.doesNotMatch(JSON.stringify(C.cleanReport(v)),/sample=|EDv1-/);
});

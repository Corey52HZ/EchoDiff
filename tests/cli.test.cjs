'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {spawnSync}=require('node:child_process');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const root=path.resolve(__dirname,'..'), cp=(...parts)=>path.join(root,...parts);
const cli=(...args)=>spawnSync(process.execPath,[cp('cli.cjs'),...args],{cwd:root,encoding:'utf8',timeout:15000});
const parse=res=>{assert.equal(res.status,0,res.stderr);return JSON.parse(res.stdout)};
const ordinary=['--before','samples/ClaudeCode/A-before','--after','samples/ClaudeCode/B-after'];
const P=require('../src/probe.js');
test('Help and sample output work without installation',()=>{
  for(const arg of [[],['--help']])assert.match(cli(...arg).stdout,/EchoDiff/);
  const out=cli('--demo','rise','--lang','en');
  assert.equal(out.status,0);assert.match(out.stdout,/Synthetic example/);assert.match(out.stdout,/160.9%/);
});
test('Generated control file is byte-identical to --probe and has unique rows',()=>{
  assert.equal(cli('--probe').stdout,P.file);
  assert.equal(fs.readFileSync(cp('samples',P.filename),'utf8'),P.file);
  assert.equal(new Set(P.file.trimEnd().split('\n')).size,384);
});
test('Three fixed reference commands produce the promised rows on POSIX',{skip:process.platform==='win32'},()=>{
  // Only fixed programs and arguments run in the packaged synthetic directory. No shell interpolation.
  const commands=[['head','-n','16',P.filename],['grep',' KEEP ',P.filename],['cat',P.filename]];
  for(const [i,[bin,...args]] of commands.entries()){
    const res=spawnSync(bin,args,{cwd:cp('samples'),shell:false,encoding:'utf8'});
    assert.equal(res.status,0);assert.equal(res.stdout,P.cases[i].rows.join('\n')+'\n');
    const c=P.check(P.cases[i].id,P.collect(res.stdout));assert.equal(c.seen,c.expected);assert.equal(c.extra,0);
  }
});
test('Folder traversal, single file input and summaries are consistent',()=>{
  const m=parse(cli(...ordinary,'--format','json'));
  assert.equal(m.a.chars,77445);assert.equal(m.b.chars,202090);assert.equal(m.matched.matches,5);assert.equal(m.example,true);
  const a=parse(cli('--before','samples/ClaudeCode/A-before/ClaudeCode-1-1.jsonl','--after','samples/ClaudeCode/B-after/ClaudeCode-2-1.jsonl','--format','json'));
  assert.equal(a.a.sessions,1);assert.equal(a.b.sessions,1);assert.equal(a.matched.level,'thin');
  const cs=cli(...ordinary,'--format','csv');
  assert.equal(cs.status,0);const rows=cs.stdout.trim().split('\r\n');
  assert.equal(rows.length,m.commands.length+1);assert.ok(rows.every(r=>r.split(',').length===rows[0].split(',').length));
});
test('Auto version and UTC grouping choose distinct non-empty sides',()=>{
  const a=parse(cli('--auto','samples/Codex','--left','0.1.0','--right','0.2.0','--format','json'));
  assert.equal(a.provider,'cx');assert.equal(a.mode,'version');assert.equal(a.a.chars,77445);assert.equal(a.b.chars,202090);
  const b=parse(cli('--auto','samples/ClaudeCode/A-before','--auto','samples/ClaudeCode/B-after','--at','2026-12-09T00:00:00Z','--format','json'));
  assert.equal(b.mode,'time');assert.equal(b.delta,a.delta);assert.doesNotMatch(JSON.stringify(b),/2026-12-09/);
});
test('Automation guard distinguishes insufficient data, growth, batching, missing control rows and recovery',()=>{
  for(const [run,expected] of [[ordinary,3],[['--demo','sparse'],2],[['--demo','batch'],0],[['--demo','batch','--basis','step'],3],
    [['--before','samples/Control/A-before','--after','samples/Control/B-after'],3],
    [['--before','samples/Control/A-before','--after','samples/Control/C-retest'],0],
    [['--before','samples/Control/B-after','--after','samples/Control/C-retest'],2]]){
    const res=cli(...run,'--fail-above','25','--format','json');
    assert.equal(res.status,expected,res.stderr);assert.equal(JSON.parse(res.stdout).format,'EchoDiff/1');
  }
});
test('Mixed sources need an explicit provider and unknown filters never produce a false pass',()=>{
  const args=['--auto','samples/ClaudeCode','--auto','samples/Codex'];
  assert.equal(cli(...args).status,2);
  const cx=parse(cli(...args,'--provider','cx','--format','json'));assert.equal(cx.provider,'cx');
  for(const values of [['--model','NONEXISTENT'],['--provider','cx'],['--format','html'],['--fail-above','NaN'],['--fail-above','-4']]){
    assert.equal(cli(...ordinary,...values).status,2);
  }
});
test('Errors do not disclose paths, arbitrary options or log content',()=>{
  for(const args of [['--auto','__secret_path_never_exists__'],['--format'],['--auto','samples','--at','2026-12-01'],['--auto','samples','--left','0.1.0','--right','0.1.0'],['--demo','rise','--before','secret'],['--secret','bad']]){
    const res=cli(...args);assert.equal(res.status,2);assert.equal(res.stdout,'');assert.doesNotMatch(res.stderr,/secret|Users|\\.jsonl|\\.cjs:/i);
  }
});
test('HTML build is reproducible and contains no network script or CDN',()=>{
  const temp=fs.mkdtempSync(path.join(os.tmpdir(),'echodiff-check-'));
  const out=path.join(temp,'test.html');
  try{
    require('../build.cjs')(out);const html=fs.readFileSync(out,'utf8');
    assert.equal(html,fs.readFileSync(cp('EchoDiff.html'),'utf8'));
    const license=fs.readFileSync(cp('LICENSE'),'utf8').trimEnd();
    assert.equal(require('../package.json').license,'MIT');
    assert.match(license,/^MIT License\n\nCopyright \(c\) \d{4} .+/);
    assert.ok(html.includes('<!--\n'+license+'\n-->'));
    assert.match(html,/connect-src 'none'/);
    assert.doesNotMatch(html,/<script[^>]+src=|<link[^>]+href="https?:|<img[^>]+src="https?:/i);
  }finally{if(fs.existsSync(out))fs.unlinkSync(out);fs.rmdirSync(temp);}
});

test('Issue summaries and manual outcomes are available from the CLI',()=>{
  const o=cli('--demo','batch','--outcomes','3/3,2/3','--format','issue','--lang','en','--fail-above','25');
  assert.equal(o.status,3);assert.match(o.stdout,/3\/3 → B 2\/3/);assert.match(o.stdout,/Synthetic example/);
  assert.equal(cli('--demo','batch','--outcomes','0/15,0/15','--fail-above','25').status,3);
  assert.equal(cli('--demo','batch','--outcomes','3/3,3/3','--fail-above','25').status,0);
  assert.equal(cli('--demo','batch','--outcomes','8/3,3/3').status,2);
});

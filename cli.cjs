#!/usr/bin/env node
/* EchoDiff CLI — no network, telemetry, or shell invocation. Node 18+ */
'use strict';
const fs=require('node:fs'), path=require('node:path');
const reader=require('./src/engine.js'),compare=require('./src/compare.js'),report=require('./src/report.js');
const help='EchoDiff 1.0 · local shell output comparison\n\n'+
'node cli.cjs --before A --after B [--provider cc|cx] [--format md|json|csv|issue]\n'+
'node cli.cjs --auto FOLDER [--left VERSION --right VERSION | --at 2026-12-15T00:00:00Z]\n'+
'node cli.cjs --demo rise|batch|sparse|probe [--lang en|zh] [--basis session|step]\n'+
'node cli.cjs --probe > echodiff-check.txt\n\n'+
'--before, --after, --auto may be repeated. Files or folders must be explicit.\n'+
'--role main|sub|all   Default main. --model LABEL   --surface CLI|Desktop|SDK|"VS Code"\n'+
'--outcomes 3/3,2/3   Manually entered passed/attempted for A,B using the same task suite.\n'+
'--fail-above N        Exit 3 for growth above N percent, incomplete B probe,\n'+
'                      a lower B pass rate or zero accepted B tasks.\n'+
'                      Exit 2 if results cannot support that check. No guard by default.\n'+
'Reports go to stdout. Only .jsonl and .ndjson files are included. Symlinks are skipped.\n';
function parseArgs(args) {
  let opt={paths:{A:[],B:[],auto:[]},format:'md',lang:'zh',role:'main',basis:'session'};
  for(let i=0;i<args.length;i++) {
    const arg=args[i];
    if(arg==='--help'||arg==='-h'){opt.help=true;continue}
    if(arg==='--probe'){opt.probe=true;continue}
    const value=args[++i];
    if(!value||value.startsWith('--')) throw Error('missing value');
    if(['--before','--after','--auto'].includes(arg))opt.paths[({'--before':'A','--after':'B','--auto':'auto'})[arg]].push(value);
    else if(['--provider','--basis','--model','--role','--format','--lang','--at','--left','--right','--surface','--demo','--fail-above','--outcomes'].includes(arg))opt[arg.slice(2)]=value;
    else throw Error('bad option');
  }
  if(opt.help||opt.probe)return opt;
  const enums={format:['md','json','csv','issue'],lang:['zh','en'],provider:['cc','cx'],basis:['session','step'],role:['main','sub','all'],demo:['rise','batch','sparse','probe']};
  for(const [k,list] of Object.entries(enums))if(opt[k]&&!list.includes(opt[k]))throw Error('invalid '+k);
  if(opt.outcomes&&!compare.parseOutcomes(opt.outcomes))throw Error('invalid outcomes');
  const {A,B,auto}=opt.paths;
  if(opt.demo?(A.length+B.length+auto.length>0):auto.length?(A.length+B.length>0):(!A.length||!B.length))throw Error('Choose one comparison mode');
  if(opt.at&&(!auto.length||!/(Z|[+-]\d\d:\d\d)$/i.test(opt.at)||!Number.isFinite(Date.parse(opt.at))||opt.left||opt.right))throw Error('Use --at with explicit timezone and --auto');
  if((opt.left||opt.right)&&(!auto.length||!opt.left||!opt.right||opt.left===opt.right))throw Error('Two different versions required');
  if(opt['fail-above']!==undefined&&!/^\d{1,6}(\.\d+)?$/.test(opt['fail-above']))throw Error('Non-negative percentage required');
  return opt;
}
function* files(p) {
  const stat=fs.lstatSync(p);
  if(stat.isSymbolicLink())return;
  if(stat.isDirectory()){
    for(const name of fs.readdirSync(p).sort())yield* files(path.join(p,name));
  } else if(stat.isFile()&&/\.(?:jsonl|ndjson)$/i.test(p))yield p;
}
async function scan(options){
  if(options.demo)return require('./src/samples.js').example(options.demo);
  const collector=reader.createCollector();let i=0;
  for(const slot of ['A','B','auto']) for(const dir of options.paths[slot]){
    for(const p of files(dir)){
      const f=collector.begin(i++,slot,/[/\\]subagents[/\\]/i.test(p)||/^agent-.*\.jsonl$/i.test(path.basename(p)));
      try{await reader.readLines(fs.createReadStream(p,{highWaterMark:1024*512}),f.read)}
      catch{f.finish(true);continue}
      f.finish();
    }
  }
  return collector.data();
}
function gate(run,threshold){
  const r=run.result;
  if(!r.both)return 2;
  if(threshold==null)return 0;
  if(r.probe.badB||r.outcomes?.state==='lower'||r.outcomes?.b.passed===0)return 3;
  if(r.outcomes&&r.outcomes.state!=='passed')return 2;
  if(r.match.level!=='usable'||r.frac==null||r.probe.badA||run.alerts.some(x=>['duplicate','data','model','surface','project','overlapSession','mixed','meta','probePartial','time','caps','running','shortened','lowChars','session'].includes(x))
     ||(r.basis==='step'&&run.alerts.includes('approx')))return 2;
  return r.frac*100>Number(threshold)+1e-9?3:0;
}
async function main(args){
  const options=parseArgs(args);
  if(options.help||!args.length){process.stdout.write(help);return 0}
  if(options.probe){process.stdout.write(globalThis.EchoProbe.file);return 0}
  const data=await scan(options);
  const active=new Set(data.events.map(x=>x.src));
  if(!options.provider&&active.size>1&&!options.demo)throw Error('Specify provider');
  const r=compare.run(data,{outcomes:options.outcomes,src:options.provider,role:options.role,basis:options.basis,model:options.model,surface:options.surface,
    mode:options.at?'time':undefined,pivot:options.at?Date.parse(options.at):null,left:options.left,right:options.right});
  if(!data.events.length)throw Error('no shell results');
  const o=r.selection.options;
  for(const k of ['model','surface','left','right','provider'])if(options[k]&&o[k==='provider'?'src':k]!==options[k])throw Error('filter not found');
  const demo=!!options.demo;
  const out=options.format==='issue'?report.issueSummary(r,demo,options.lang==='en'):options.format==='md'?report.exportMarkdown(r,demo,options.lang==='en'):options.format==='csv'?report.exportCSV(r,demo):JSON.stringify(compare.cleanReport(r,demo),null,2)+'\n';
  process.stdout.write(out);
  const rc=gate(r,options['fail-above']);
  if(rc===2)process.stderr.write('Insufficient or non-comparable evidence. Review scan details.\n');
  if(rc===3)process.stderr.write('Review required: threshold exceeded, control output incomplete or acceptance regressed.\n');
  return rc;
}
if(require.main===module){
  if(process.argv.length<=2)process.stdout.write(help);
  else main(process.argv.slice(2)).then(code=>{process.exitCode=code}).catch(err=>{
    const allowed=['missing value','bad option','invalid ','Choose one comparison mode','Use --at','Two different versions','Non-negative percentage','Specify provider','no shell results','filter not found'];
    const message=allowed.some(x=>err.message.startsWith(x))?err.message:'Cannot read selected sources';
    process.stderr.write('EchoDiff: '+message+'. See --help. No log content was printed.\n');process.exitCode=2;
  });
}
module.exports={parseArgs,scan,gate,main};

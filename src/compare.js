/* EchoDiff — pure cohort selection and additive decomposition. */
'use strict';
(function(root){
  const keys=root.EchoReader.familyKeys;
  const sum=(a,fn=x=>x)=>a.reduce((n,x)=>n+fn(x),0);
  const share=(x,n)=>n?x/n:null;
  const ratio=(x,y)=>y>0?x/y:null;
  const change=(a,b)=>a>0?(b-a)/a:null;
  const uniq=(rows,fn)=>Array.from(new Set(rows.map(fn)));
  function versionCompare(a,b) {
    return a.localeCompare(b,'en',{numeric:true,sensitivity:'base'});
  }
  function choices(data,c={}) {
    const providers=uniq(data.events,e=>e.src).sort();
    let src=providers.includes(c.src)?c.src:providers[0]||'cc';
    const byProvider=data.events.filter(e=>e.src===src);
    const models=uniq(byProvider,e=>e.model).sort();
    const projects=uniq(byProvider,e=>e.project).sort((a,b)=>a-b);
    const surfaces=uniq(byProvider,e=>e.surface).sort();
    let role=c.role||'main';
    if(!c.role&&byProvider.length&&byProvider.every(e=>e.child))role='sub';
    const model=models.includes(c.model)?c.model:'*';
    const project=projects.some(x=>String(x)===String(c.project))?String(c.project):'*';
    const surface=surfaces.includes(c.surface)?c.surface:'*';
    let filtered=byProvider.filter(e=>
      (role==='all'||(role==='sub')===e.child)&&
      (model==='*'||model===e.model)&&(project==='*'||project===String(e.project))&&
      (surface==='*'||e.surface===surface));
    const versions=uniq(filtered,e=>e.version).filter(v=>v!=='?').sort(versionCompare);
    const manual=data.files.some(f=>f.slot!=='auto');
    const slots=manual?['A','B','C'].filter(k=>filtered.some(e=>e.slot===k)):[];
    const times=filtered.map(e=>e.time).filter(x=>x!==null).sort((a,b)=>a-b);
    const canSplit=times.length>1&&times[0]!==times.at(-1);
    const median=times[Math.floor(times.length/2)];
    const defaultTime=!canSplit?null:median>times[0]?median:times.find(t=>t>times[0]);
    const autoVersion=versions.length>1;
    const requestedTime=c.mode==='time'&&(canSplit||Number.isFinite(c.pivot));
    const mode=manual?'manual':requestedTime?'time':autoVersion?'version':canSplit?'time':'single';
    let left=versions.includes(c.left)?c.left:versions.at(-2);
    let right=versions.includes(c.right)?c.right:versions.at(-1);
    if(mode==='manual'){
      left=['A','B','C'].includes(c.left)?c.left:'A';
      right=['A','B','C'].includes(c.right)?c.right:'B';
    }
    if(mode==='single') {left=undefined;right=undefined;}
    if((mode==='version'||mode==='manual')&&left===right) right=(mode==='manual'?['A','B','C']:versions).find(v=>v!==left);
    let pivot=Number.isFinite(c.pivot)?c.pivot:defaultTime;
    const basis=c.basis==='step'?'step':'session';
    const A=[],B=[];
    for(const e of filtered) {
      if(mode==='single'){B.push(e);continue}
      if(mode==='time') {
        if(pivot===null||e.time===null)continue;
        (e.time<pivot?A:B).push(e);
      } else{
        const v=mode==='manual'?e.slot:e.version;
        if(v===left) A.push(e);else if(v===right)B.push(e);
      }
    }
    return {providers,models,projects,surfaces,versions,slots,filtered,A,B,canSplit,
      options:{src,role,model,project,surface,mode,left,right,pivot,basis},earliest:times.at(0),latest:times.at(-1)};
  }
  function scalar(rows,units) {
    const values=rows.map(e=>e.chars).sort((a,b)=>a-b), n=values.length;
    const chars=sum(values);
    const median=n?(values[(n-1)>>1]+values[n>>1])/2:null;
    const p90=n?values[Math.ceil(n*.9)-1]:null;
    return {n,chars,mean:share(chars,n),median,p90,perUnit:share(chars,units),rate:share(n,units),
      big:rows.filter(e=>e.chars>10000).length,failed:rows.filter(e=>e.failed).length,
      shortened:rows.filter(e=>e.shortened).length,running:rows.filter(e=>e.running).length};
  }
  function summarize(rows,basis='session'){
    const sessions=uniq(rows,e=>e.session).length, steps=uniq(rows,e=>e.step).length;
    const units=basis==='step'?steps:sessions;
    let repeated=0, timed=0;
    const recent=new Map();
    let first=null,last=null;
    for(const e of rows.filter(e=>e.time!==null).sort((a,b)=>a.time-b.time)){
      const k=e.session+'-'+e.command;
      if(recent.has(k)&&e.time-recent.get(k)<=180000)repeated++;
      recent.set(k,e.time);
      if(first===null)first=e.time;
      last=e.time;timed++;
    }
    return {...scalar(rows,units),units,sessions,steps,perStep:share(rows.length,steps),
      chained:rows.filter(e=>e.chained).length,bounded:rows.filter(e=>e.bounded).length,
      modelSet:uniq(rows,e=>e.model).sort(),versions:uniq(rows,e=>e.version).sort(versionCompare),
      surfaceSet:uniq(rows,e=>e.surface).sort(),projects:uniq(rows,e=>e.project).length,
      approxSteps:rows.filter(e=>!e.explicitStep).length,repeated,timed,first,last};
  }
  function compare(A,B,basis='session') {
    const a=summarize(A,basis), b=summarize(B,basis);
    const both=!!(a.n&&b.n);
    const all=new Map();
    function group(side,rows){
      for(const e of rows) {
        // Missing project or model: retain the volume, but never claim an exact match.
        const id=(e.project && e.model!=='?' ? 'common-' : side+'-')+e.command;
        if(!all.has(id))all.set(id,{family:e.family,A:[],B:[],known:!!(e.project&&e.model!=='?')});
        all.get(id)[side].push(e);
      }
    }
    group('A',A);group('B',B);
    const literal=e=>e.literal??e.command;
    const literalsA=new Set(A.map(literal)),literalsB=new Set(B.map(literal));
    const unmatched={missing:{a:0,b:0},context:{a:0,b:0},different:{a:0,b:0}};
    const capSet=rows=>uniq(rows,e=>e.outputCap??'default').sort().join(',');
    const commands=[];
    let matches=0, changedCaps=0, robust=0, matchedA=0,matchedB=0,inc=0,dec=0,size=0,rate=0,extra=0,gone=0;
    let serial=0,matchedCharsA=0,matchedCharsB=0;
    for(const row of all.values()) {
      const x=scalar(row.A,a.units),y=scalar(row.B,b.units);
      const matched=!!(x.n&&y.n);
      const capChanged=matched&&capSet(row.A)!==capSet(row.B);
      if(capChanged)changedCaps++;
      const reason=matched?'matched':!row.known?'missing':
        (x.n?literalsB.has(literal(row.A[0])):literalsA.has(literal(row.B[0])))?'context':'different';
      if(!matched){unmatched[reason].a+=x.n;unmatched[reason].b+=y.n;}
      let sizePart=0,ratePart=0,mixPart=0;
      if(both){
        if(matched){
          matches++;matchedA+=x.n;matchedB+=y.n;matchedCharsA+=x.chars;matchedCharsB+=y.chars;
          if(x.n>=3&&y.n>=3)robust++;
          if(y.mean>x.mean)inc++;if(y.mean<x.mean)dec++;
          // Symmetric two-factor identity: Δ(r*m) = avg(r)*Δm + avg(m)*Δr.
          sizePart=(x.rate+y.rate)*(y.mean-x.mean)/2;
          ratePart=(x.mean+y.mean)*(y.rate-x.rate)/2;
          size+=sizePart;rate+=ratePart;
        }else{
          mixPart=y.perUnit-x.perUnit;extra+=y.perUnit;gone-=x.perUnit;
        }
      }
      commands.push({id:'C'+String(++serial).padStart(2,'0'),family:row.family,a:x,b:y,
        matched,reason,capChanged,known:row.known,size:sizePart,rate:ratePart,mix:mixPart,
        delta:both?y.perUnit-x.perUnit:null,
        refs:[row.A,row.B].map(side=>side.reduce((max,current)=>!max||current.chars>max.chars?current:max,undefined))});
    }
    commands.sort((x,y)=>Math.abs(y.delta??y.a.chars+y.b.chars)-Math.abs(x.delta??x.a.chars+x.b.chars));
    const families=keys.map(family=>{
      const x=scalar(A.filter(e=>e.family===family),a.units);
      const y=scalar(B.filter(e=>e.family===family),b.units);
      const sub=commands.filter(e=>e.family===family);
      return {family,a:x,b:y,delta:both?y.perUnit-x.perUnit:null,size:sum(sub,e=>e.size),rate:sum(sub,e=>e.rate),mix:sum(sub,e=>e.mix),matches:sub.filter(e=>e.matched).length};
    }).filter(f=>f.a.n+f.b.n>0).sort((x,y)=>both ?
      Math.abs(y.delta)-Math.abs(x.delta) : y.a.chars+y.b.chars-x.a.chars-x.b.chars);
    const coverageA=share(matchedA,a.n),coverageB=share(matchedB,b.n);
    const charsCoverageA=share(matchedCharsA,a.chars),charsCoverageB=share(matchedCharsB,b.chars);
    const covered=Math.min(coverageA||0,coverageB||0);
    const enough=robust>=3 && covered>=.5 && a.sessions>=3 && b.sessions>=3;
    const newSessions=new Set(B.map(e=>e.session));
    const overlap=uniq(A,e=>e.session).filter(x=>newSessions.has(x)).length;
    const parts={size,rate,mix:extra+gone};
    const delta=both?b.perUnit-a.perUnit:null, frac=both?change(a.perUnit,b.perUnit):null;
    const top=Object.keys(parts).sort((x,y)=>delta>=0?parts[y]-parts[x]:parts[x]-parts[y])[0];
    const probe={a:root.EchoProbe.summarize(A),b:root.EchoProbe.summarize(B)};
    probe.present=!!(probe.a.length||probe.b.length);
    probe.incomplete=probe.present&&(probe.a.length!==3||probe.b.length!==3);
    probe.badA=probe.a.some(x=>x.complete!==x.n);
    probe.badB=probe.b.some(x=>x.complete!==x.n);
    return {a,b,both,basis,delta,frac,parts,extra,gone,top,families,commands,overlap,probe,
      match:{matches,robust,matchedA,matchedB,matchedCharsA,matchedCharsB,coverageA,coverageB,charsCoverageA,charsCoverageB,unmatched,changedCaps,inc,dec,
        level:!both?'single':!matches?'none':enough?'usable':'thin'}};
  }
  // A manual success criterion is separate from exit status and observed shell size.
  function parseOutcomes(text){
    const m=typeof text==='string'&&text.match(/^(\d{1,6})\/(\d{1,6}),(\d{1,6})\/(\d{1,6})$/);
    if(!m)return null;
    const a={passed:Number(m[1]),total:Number(m[2])},b={passed:Number(m[3]),total:Number(m[4])};
    if([a,b].some(x=>!x.total||x.passed>x.total))return null;
    const state=!a.passed||!b.passed?'zero':b.passed*a.total<a.passed*b.total?'lower':
      (a.passed!==a.total||b.passed!==b.total)?'partial':a.total!==b.total?'unequal':'passed';
    return {origin:'manual',a,b,state};
  }
  function run(data,config={}){
    const selection=choices(data,config);
    const result=compare(selection.A,selection.B,selection.options.basis);
    const {a,b}=result;
    const outcomes=result.both?parseOutcomes(config.outcomes):null;
    const alerts=[];
    if(outcomes){
      result.outcomes=outcomes;
      if(outcomes.state!=='passed')alerts.push('outcome_'+outcomes.state);
    }
    if(result.probe.badB)alerts.push('probeLoss');
    if(result.probe.badA)alerts.push('probeBase');
    if(result.probe.incomplete)alerts.push('probePartial');
    if(result.both&&result.match.changedCaps)alerts.push('caps');
    if(a.running||b.running)alerts.push('running');
    if((a.shortened||b.shortened)&&!result.probe.present)alerts.push('shortened');
    if(selection.options.mode==='single')alerts.push('noSplit');
    if(!result.both){if(selection.options.mode!=='single')alerts.push('single');}
    else if(result.match.level!=='usable')alerts.push(result.match.level);
    else if(Math.min(result.match.charsCoverageA??1,result.match.charsCoverageB??1)<.5)alerts.push('lowChars');
    if(result.both&&result.overlap)alerts.push('overlapSession');
    if(result.both&& (a.modelSet.join()!==b.modelSet.join()||a.modelSet.length>1||b.modelSet.length>1))alerts.push('model');
    if(result.both&& (a.surfaceSet.join()!==b.surfaceSet.join()||a.surfaceSet.length>1||b.surfaceSet.length>1))alerts.push('surface');
    if(selection.options.role==='all')alerts.push('mixed');
    if(result.both&& (a.projects>1||b.projects>1||selection.A[0].project!==selection.B[0].project))alerts.push('project');
    if(a.approxSteps||b.approxSteps) alerts.push('approx');
    if(data.stats.overlap)alerts.push('duplicate');
    if(data.stats.oversize||data.stats.failedFiles||data.stats.malformed||data.stats.unpaired||data.stats.unreadable||data.stats.ambiguous||data.stats.partial||data.stats.missingCommand)alerts.push('data');
    if(data.stats.missingMeta)alerts.push('meta');
    if(data.stats.missingSession)alerts.push('session');
    if(selection.options.mode==='time'&&data.stats.missingTime)alerts.push('time');
    if(result.both&&a.timed&&b.timed&&b.repeated/b.timed-a.repeated/a.timed>=.1)alerts.push('repeat');
    return {result,selection,alerts,stats:data.stats};
  }
  // Explicit allow list: absolute times, filenames, offsets, commands and paths stay out of all exports.
  function safeSummary(summary) {
    const {first,last,...keep}=summary;
    return keep;
  }
  function cleanReport(run,example=false){
    const {result:r,selection:s,alerts,stats}=run;
    const groups=s.options.mode==='manual'?{a:s.options.left,b:s.options.right}:
      s.options.mode==='version'?{a:s.options.left,b:s.options.right}:
      s.options.mode==='time'?{a:'before',b:'after'}:{a:null,b:'all'};
    return {format:'EchoDiff/1',example:!!example||stats.syntheticFiles>0,provider:s.options.src,mode:s.options.mode,groups,basis:r.basis,
      filters:{model:s.options.model,scope:s.options.role,surface:s.options.surface,project:s.options.project==='*'?'all':'selected'},
      unit:'Unicode code points of textual shell results',a:safeSummary(r.a),b:safeSummary(r.b),
      delta:r.delta,relative:r.frac,components:r.both?r.parts:null,added:r.extra,removed:r.gone,matched:r.match,
      overlappingSessions:r.overlap,families:r.families,probe:r.probe,outcomes:r.outcomes||null,
      commands:r.commands.map(({refs,...v})=>v),alerts,scan:stats};
  }
  root.EchoCompare={parseOutcomes,choices,summarize,compare,run,cleanReport,change,ratio,share,sum};
  if(typeof module!=='undefined')module.exports=root.EchoCompare;
})(globalThis);

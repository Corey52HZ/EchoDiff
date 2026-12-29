/* A reproducible, non-executable ASCII fixture. No command in this file is run. */
'use strict';
(function (root) {
  const filename='echodiff-check.txt', full=384;
  const lines=Array.from({length:full},(_,i)=>{
    const n=i+1, id=String(n).padStart(4,'0');
    const text='EDv1-'+id+(n%4===0?' KEEP ':' DATA ')+'sample='+String((n*733)%10007).padStart(5,'0')+' | fixture row '+id+' | ';
    return text.padEnd(84,'-')+' | end:'+id;
  });
  const file=lines.join('\n')+'\n';
  const cases=[
    {id:'head',sh:'head -n 16 '+filename,ps:'Get-Content -LiteralPath .\\'+filename+' -TotalCount 16',rows:lines.slice(0,16)},
    {id:'filter',sh:"grep ' KEEP ' "+filename,ps:'Get-Content -LiteralPath .\\'+filename+' | Where-Object { $_ -like "* KEEP *" }',rows:lines.filter((_,i)=>i%4===3)},
    {id:'full',sh:'cat '+filename,ps:'Get-Content -LiteralPath .\\'+filename,rows:lines}
  ];
  for(const c of cases)c.expected=new Set(c.rows.map(x=>Number(x.slice(5,9))));
  function identify(s) {
    if(!s.includes(filename))return null;
    const v=s.trim();
    const c=cases.find(x=>x.sh===v||x.ps===v);
    return c?.id||null;
  }
  function collect(s,existing=null){
    if(!s.includes('EDv1-'))return existing;
    let map=existing||new Map();
    for(const m of s.matchAll(/EDv1-(\d{4}) /g)){
      const n=Number(m[1]);
      if(n>=1&&n<=full&&s.startsWith(lines[n-1],m.index))map.set(n,(map.get(n)||0)+1);
    }
    return map;
  }
  function check(id,counts){
    const c=cases.find(x=>x.id===id);if(!c)return null;
    let seen=0,extra=0;
    if(counts) for(const [n,v] of counts){
      if(c.expected.has(n)){seen++;extra+=v-1}
      else extra+=v;
    }
    const missingRows=[];
    for(const n of c.expected)if(!counts?.has(n))missingRows.push(n);
    return {id,expected:c.rows.length,seen,extra,missingRows};
  }
  function summarize(rows){
    const out=cases.map(c=>({id:c.id,expected:c.rows.length,n:0,complete:0,seen:0,missing:0,extra:0,failed:0,freq:new Map()}));
    for(const e of rows)if(e.probe){
      const x=out.find(c=>c.id===e.probe.id);
      x.n++;x.seen+=e.probe.seen;x.extra+=e.probe.extra;x.missing+=x.expected-e.probe.seen;
      if(e.probe.seen===x.expected&&!e.probe.extra&&!e.failed)x.complete++;
      if(e.failed)x.failed++;
      for(const n of e.probe.missingRows)x.freq.set(n,(x.freq.get(n)||0)+1);
    }
    return out.filter(x=>x.n).map(({freq,...summary})=>{
      const stride=summary.id==='filter'?4:1;
      const gaps=[];
      for(const [row,count] of [...freq].sort((a,b)=>a[0]-b[0])){
        const last=gaps.at(-1);
        if(last&&last.end+stride===row&&last.count===count)last.end=row;
        else gaps.push({start:row,end:row,stride,count});
      }
      return {...summary,gaps};
    });
  }
  const gapText=g=>String(g.start)+(g.start===g.end?'':'–'+g.end+(g.stride===4?' (×4)':''));
  root.EchoProbe={filename,file,cases,identify,collect,check,summarize,gapText};
  if(typeof module!=='undefined')module.exports=root.EchoProbe;
})(globalThis);

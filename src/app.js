'use strict';
(()=>{
  const R=globalThis.EchoReport,C=globalThis.EchoCompare,Reader=globalThis.EchoReader;
  const $=id=>document.getElementById(id);
  const {num,pc,delta,signed,agent}=R;
  const e=s=>String(s??'').replace(/[&<>"']/g,a=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[a]));
  const paths={
    shield:'<path d="M12 3 4 6v5c0 5 3 8 8 10 5-2 8-5 8-10V6Z"/><path d="m8.5 12 2 2 5-5"/>',
    lang:'<path d="M2 5h12M8 2v3M4 8c2 5 6 7 8 8M12 5c-1 5-5 10-10 12M13 21l4-12h1l4 12m-7-4h5"/>',
    help:'<circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 1 1 4.5 2.6Q12 12.4 12 14m0 3v.1"/>',
    info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-9v.15"/>',
    down:'<path d="m6 9 6 6 6-6"/>',right:'<path d="m9 6 6 6-6 6"/>',left:'<path d="m15 6-6 6 6 6"/>',
    arrow:'<path d="M4 12h16m-6-6 6 6-6 6"/>',swap:'<path d="M3 8h17l-4-4M21 16H4l4 4"/>',
    download:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/>',
    upload:'<path d="M12 15V3M7 8l5-5 5 5M4 15v5h16v-5"/>',
    tune:'<path d="M3 7h5m4 0h9M3 17h10m4 0h4"/><circle cx="10" cy="7" r="2.5"/><circle cx="15" cy="17" r="2.5"/>',
    plus:'<path d="M5 12h14M12 5v14"/>',close:'<path d="M6 6l12 12M6 18 18 6"/>',
    folder:'<path d="M3 19V5a1 1 0 0 1 1-1h5l3 3h8a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1Z"/><path d="M3 10h18"/>',
    file:'<path d="M6 3h8l5 5v13H5V3h1Zm8 0v6h5M9 13h6M9 17h4"/>',
    local:'<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8m-4-4v4m-5-10 3 2 6-5"/>',
    table:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M3 14h18M10 9v11"/>',
    check:'<path d="m4 12 5 5L20 6"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    expand:'<path d="M8 4H4v4m12-4h4v4M4 16v4h4m12-4v4h-4"/>',
    eye:'<path d="M2 12q10-15 20 0-10 15-20 0Z"/><circle cx="12" cy="12" r="3"/>',
    lens:'<circle cx="10.5" cy="10.5" r="6.8"/><path d="m16 16 5 5"/>',
    copy:'<rect x="8" y="8" width="12" height="13" rx="2"/><path d="M16 5V3H3v13h2"/>',
    chart:'<path d="M4 19V5m0 14h16M8 15V9m5 6V5m5 10v-4"/>',
    layers:'<path d="m3 7 9-4 9 4-9 4-9-4Zm0 5 9 4 9-4M3 17l9 4 9-4"/>',
    clear:'<path d="M3 6h18m-12 0V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7"/>',
    reset:'<path d="M3 11a9 9 0 1 1 3 8M3 4v7h7"/>',
    split:'<path d="M4 4h6v16H4zM14 4h6v6h-6zM14 14h6v6h-6z"/>',
    test:'<path d="M8 3h8M10 3v6L4 19a1.5 1.5 0 0 0 1.5 2h13a1.5 1.5 0 0 0 1.5-2L14 9V3M7.5 14h9"/>',
    diff:'<circle cx="6" cy="5" r="2.5"/><circle cx="18" cy="18" r="2.5"/><circle cx="6" cy="18" r="2.5"/><path d="M6 8v7m12 0v-4q0-6-6-6m0 0 3-3m-3 3 3 3"/>',
    logs:'<path d="M3 6h18M3 12h12M3 18h16"/>',read:'<path d="M3 5q5-2 9 1 4-3 9-1v15q-5-2-9 1-4-3-9-1ZM12 6v14"/>',
    build:'<path d="m14 6 4-4 3 3-4 4M4 20a2 2 0 0 1 0-3l7-7a6 6 0 0 1 6-8l-4 4 4 4 4-4a6 6 0 0 1-8 6l-6 8a2 2 0 0 1-3 0Z"/>',
    data:'<ellipse cx="12" cy="6" rx="8" ry="3"/><path d="M4 6v12c0 4 16 4 16 0V6M4 12c0 4 16 4 16 0"/>',
    other:'<rect x="3" y="4" width="18" height="16" rx="3"/><path d="m7 9 3 3-3 3m6 0h4"/>'
  };
  paths.search=paths.lens;paths.list=paths.folder;
  const icon=(name,size=17)=>'<svg aria-hidden="true" class="ico" width="'+size+'" height="'+size+'" viewBox="0 0 24 24">'+(paths[name]||paths.other)+'</svg>';
  const logo='<div class="logo"><svg width="28" height="28" viewBox="0 0 32 32" fill="none" aria-hidden="true"><path d="M5 14v5m5-12v18m6-13v8m6-12v16m5-11v6" stroke="white" stroke-width="3.2" stroke-linecap="round"/><path d="M22 8v5m5 0v2" stroke="#a6ffe8" stroke-width="3.2" stroke-linecap="round"/></svg></div>';
  const initial=location.hash.slice(1);
  let en=false,example=['rise','probe','batch','sparse'].includes(initial)?initial:'rise',inputs=[],data=EchoSamples.example(example),config={},run,
    filters=false, family='*', match='all', order='delta',page=0,chartKey='',job=null,form=null,toastTimer,
    rawRows=[],copyText='',focusCommand='',planFamily='',exportKind='md',acceptance=null;
  const t=(z,b)=>en?b:z;
  const wf=name=>R.family(name,en);
  const opt=(k,v,val)=>'<option value="'+e(k)+'"'+(String(k)===String(val)?' selected':'')+'>'+e(v)+'</option>';
  const select=(id,label,list,val,css='')=>'<span class="sel '+css+'"><select aria-label="'+e(label)+'" id="'+id+'">'+list.map(([k,v])=>opt(k,v,val)).join('')+'</select>'+icon('down',15)+'</span>';
  function btn(action,txt,ico,css='',value='',attr=''){
    return '<button type="button" class="'+css+'" data-do="'+action+'" data-value="'+e(value)+'" '+attr+'>'+(ico?icon(ico,css.includes('mini')?15:17):'')+(txt?'<span>'+e(txt)+'</span>':'')+'</button>';
  }
  const ib=(a,name,title,v='',css='iconbtn')=>btn(a,'',name,css,v,'title="'+e(title)+'" aria-label="'+e(title)+'"');
  const seg=(action,list,v)=>'<div class="seg">'+list.map(([k,label])=>btn(action,label,'',k===v?'active':'',k,'aria-pressed="'+(k===v)+'"')).join('')+'</div>';
  const info=(title)=>ib('method','info',title,'','inline mute');
  const count=(n,zh,enWord)=>num(n)+t(' '+zh,' '+enWord);
  const shortDate=ms=>Number.isFinite(ms)?new Date(ms).toISOString().slice(0,16).replace('T',' '):'—';
  const shorten=(s,k=26)=>s.length>k?s.slice(0,k-1)+'…':s;
  const fmtSize=b=>b>=1048576?num(b/1048576,1)+' MiB':num(b/1024,1)+' KiB';
  const providerList=()=>[['cc','Claude Code'],['cx','Codex']];
  const hasFilters=o=>o.model!=='*'||o.project!=='*'||o.surface!=='*'||o.role!=='main';
  const showUnit=()=>R.unit(run.selection.options.src,run.result.basis,en);
  const slotLabel=k=>({A:t('基准组','Baseline'),B:t('对照组','Comparison'),C:t('复测组','Retest')})[k]||'—';
  function head(){
    document.documentElement.lang=en?'en':'zh-CN';
    document.title='EchoDiff · '+t('回声尺','Shell output comparison');
    $('head').innerHTML='<div class="between wrap"><div class="brand">'+logo+'EchoDiff<small>'+t('回声尺','Local analysis')+'</small></div><div class="nav row">'+
      btn('privacy',t('仅本机处理','Local only'),'shield','inline privacy')+'<span class="divider"></span>'+
      btn('lang',en?'中文':'EN','lang','inline language')+btn('help',t('使用说明','Guide'),'help','inline help','','aria-label="'+t('使用说明','Guide')+'"')+
      btn('export',t('导出报告','Export'),'download','btn','',(!run.result.a.n&&!run.result.b.n?'disabled ':'')+'aria-label="'+t('导出报告','Export report')+'"')+'</div></div>';
  }
  function title(){
    const options=[['rise',t('示例 · 输出增长','Demo · Growth')],['batch',t('示例 · 合并步骤','Demo · Batching')],['sparse',t('示例 · 样本不足','Demo · Sparse')],['probe',t('示例 · 输出截断','Demo · Truncation')]];
    return '<div class="between title"><div><div class="row g12"><h1>'+t('终端输出对比','Shell output comparison')+'</h1>'+
      (example||run.stats.syntheticFiles?'<span class="tag lilac">'+t('合成示例','Synthetic')+'</span>':inputs.length?'<span class="tag green">'+count(inputs.length,'个文件','files')+'</span>':'')+'</div><p class="sub">'+
      t('找出哪些命令让上下文变长，复测调整后的效果。','See which commands add the most text. Retest after changing your setup.')+'</p></div><div class="row">'+
      (example?select('sample',t('载入示例','Sample'),options,example,'scenario'):btn('demo',t('查看示例','Try demo'),'chart','btn large'))+
      btn('probe',t('固定样本','Control test'),'test','btn large')+btn('import',t('导入日志','Import logs'),'upload','btn primary large')+'</div></div>';
  }
  function slot(side,vals){
    const s=run.selection,o=s.options, v=o[side?'right':'left'];
    let label='';
    if(o.mode==='manual'){
      const names=(example?['A','B','C']:['A','B','C'].filter(k=>['A','B'].includes(k)||s.slots.includes(k))).map(k=>[k,slotLabel(k)]);
      label=select(side?'right':'left',t('文件组','File group')+(side?' B':' A'),names,v,'plain');
    }else if(o.mode==='version')label=select(side?'right':'left',t('版本','Version')+(side?' B':' A'),s.versions.map(k=>[k,'v'+k]),v,'plain');
    else if(o.mode==='single')label='<strong>'+t(side?'全部结果':'未分组',side?'All results':'No baseline')+'</strong>';
    else label='<button class="inline" data-do="pivot"><strong>'+t(side?'分界后':'分界前',side?'After':'Before')+'</strong>'+icon('clock',14)+'</button>';
    const version=o.mode!=='version'&&vals.versions.length&&vals.versions[0]!=='?' ?
      (vals.versions.length===1?'v'+vals.versions[0]:count(vals.versions.length,'个版本','versions')):'';
    return '<div class="slot"><span class="letter '+(side?'b':'')+'">'+(side?'B':'A')+'</span><div class="grow">'+label+
      '<small class="over">'+(version?'<span>'+e(version)+' · </span>':'')+'<span>'+e(count(vals.sessions,'个会话',vals.sessions===1?'session':'sessions'))+' · '+e(count(vals.n,'次执行','calls'))+'</span></small></div></div>';
  }
  function controls(){
    const s=run.selection,o=s.options,r=run.result;
    const provider=s.providers.length>1?select('provider',t('客户端','Provider'),s.providers.map(p=>[p,agent(p)]),o.src,'plain'):'<strong>'+agent(o.src)+'</strong>';
    const formFields=(id,name,list,val)=>'<label class="field">'+name+select(id,name,list,val)+'</label>';
    const all=t('全部','All'), both=t('包含子代理','All agents'), model=t('模型','Model');
    return '<section class="compare box">'+provider+'<span class="divider high"></span>'+slot(0,r.a)+
      (['time','single'].includes(o.mode)?icon('arrow',18):ib('swap','swap',t('交换两组','Swap sides'),'','iconbtn swap'))+slot(1,r.b)+
      '<div class="row control-right">'+seg('basis',[['session',t('按会话','Session')],['step',o.src==='cc'?t('按模型回复','Reply'):t('按用户轮次','Turn')]],o.basis)+
      btn('filter',t('筛选','Filter')+(hasFilters(o)?' •':''),'tune','btn','','aria-expanded="'+filters+'"')+'</div></section>'+
      (!['manual','single'].includes(o.mode)?'<div class="between notice info"><div class="row g6">'+icon(o.mode==='time'?'clock':'layers',16)+'<span>'+
       (o.mode==='time'?t('按 UTC 时间切分','Split at UTC')+' · '+shortDate(o.pivot)+' UTC':t('按日志版本号对比','Comparing recorded versions'))+'</span></div><div class="row">'+
       (s.versions.length>1&&o.mode==='time'?btn('by-version',t('改为按版本','Use versions')):'')+(s.canSplit?btn('pivot',o.mode==='time'?t('调整时间','Edit time'):t('改为按时间','Split by time')):'')+'</div></div>':'')+
      (filters?'<div class="box filters">'+formFields('model',model,[['*',all],...s.models.map(x=>[x,x==='?'?t('未知','Unknown'):x])],o.model)+
       formFields('project',t('工作目录','Directory'),[['*',all],...s.projects.map((p,i)=>[p,p?t('项目 ','Project ')+(i+1):t('未知','Unknown')])],o.project)+
       formFields('surface',t('运行端','Client'),[['*',all],...s.surfaces.map(x=>[x,x==='?'?t('未知','Unknown'):x])],o.surface)+
       formFields('role',t('会话范围','Role'),[['main',t('仅主会话','Main only')],['sub',t('仅子代理','Subagents')],['all',both]],o.role)+
       btn('reset-filter',t('重置','Reset'),'reset','btn')+'</div>':'');
  }
  function warning(){
    if(!run.alerts.length)return '';
    const k=run.alerts[0];
    return '<div class="notice between"><span class="inline">'+icon('info',16)+e(R.word(R.warnings[k],en))+'</span>'+
      btn('quality',t('查看明细','Details')+(run.alerts.length>1?' · '+run.alerts.length:''))+'</div>';
  }
  function metric(title,a,b,desc,d=0,main=false){
    const change=a>0&&b!=null?C.change(a,b):null;
    const text=change===null?'':'<span class="chip '+(change>.0005?'up':change<-.0005?'down':'')+'">'+delta(change)+'</span>';
    return '<div class="metric"><div class="metric-label">'+e(title)+info(desc)+'</div><div class="metric-primary"><span class="metric-value">'+num(b,d)+'</span>'+text+
      '</div><div class="metric-foot num">A <span>'+num(a,d)+'</span>'+icon('arrow',14)+' B <span>'+num(b,d)+'</span></div></div>';
  }
  function metrics(){
    const {a,b}=run.result;
    const step=run.selection.options.src==='cc'?t('模型回复','reply'):t('用户轮次','turn');
    return '<section class="metrics box">'+metric(t('字符 / ','Chars / ')+showUnit(),a.perUnit,b.perUnit,t('各组终端结果字符总量除以对应的活跃单位数。','Characters of shell results per active unit.'),0,true)+
      metric(t('每次执行字符数','Chars per call'),a.mean,b.mean,t('所有配对成功的终端结果的平均字符数。','Mean text length of joined shell results.'))+
      metric(t('执行次数 / ','Calls / ')+step,a.perStep,b.perStep,t('只计算含完整终端结果的步骤。','Only steps with shell results count.'),2)+
      metric(t('单次输出 P90','P90 characters'),a.p90,b.p90,t('将结果从小到大排序，取第 90 百分位的字符数。','Nearest-rank 90th percentile result length.'))+'</section>';
  }
  function chartInfo(key){
    const v=run.result.families.find(x=>x.family===key)||run.result.families[0];
    if(!v)return '';
    return '<b>'+wf(v.family)+'</b><span class="inline"><span class="dot"></span>A '+num(v.a.perUnit)+'</span>'+
      '<span class="inline"><span class="dot b"></span>B '+num(v.b.perUnit)+'</span><span>Δ '+signed(v.delta)+'</span>';
  }
  function chart(){
    const {families}=run.result;
    const o=run.selection.options;
    const label=(k,side)=>o.mode==='manual'?({A:t('基准','Base'),B:t('对照','Compare'),C:t('复测','Retest')})[k]:
      o.mode==='time'?(side?t('分界后','After'):t('分界前','Before')):t('组','');
    const max=Math.max(1,...families.map(v=>Math.max(v.a.perUnit||0,v.b.perUnit||0)));
    const bar=(value,extra='')=>'<div class="track '+extra+'">'+(value?'<span class="inkbar" style="width:'+Math.max(.6,value/max*100)+'%"></span>':'')+'</div>';
    return '<section class="chart box"><div class="between"><div><h2>'+t('各类命令的输出量','Output by command family')+'</h2>'+
      '<p class="sub">'+t('字符 / ','Characters / ')+showUnit()+t(' · 按变化绝对值排序',' · Ranked by absolute change')+'</p></div><div class="legend"><span class="inline"><span class="dot"></span>A '+label(o.left,0)+'</span><span class="inline"><span class="dot b"></span>B '+label(o.right,1)+'</span></div></div>'+
      '<div class="chartrows">'+families.map(v=>{
        const label=wf(v.family)+' A '+num(v.a.perUnit)+' B '+num(v.b.perUnit)+' Δ '+signed(v.delta);
        return '<button data-do="bar" data-value="'+v.family+'" class="bar-row '+(family===v.family?'active':'')+'" title="'+e(label)+'" aria-label="'+e(label)+'" aria-pressed="'+(family===v.family)+'">'+
          '<span class="fam">'+icon(v.family,17)+wf(v.family)+'</span><div class="tracks">'+bar(v.a.perUnit)+bar(v.b.perUnit,'b')+'</div>'+
          '<span class="diff '+(v.delta>0?'up':v.delta<0?'down':'')+'">'+(v.delta===null?num(v.a.perUnit??v.b.perUnit):signed(v.delta))+icon('right',14)+'</span></button>';
      }).join('')+'</div><div class="between chartfoot"><div id="chartinfo" class="chartinfo">'+chartInfo(family)+'</div>'+
      '<button class="inline link" data-do="jump">'+t('命令明细','Details')+icon('arrow',15)+'</button></div></section>';
  }
  function analysis(){
    const r=run.result, m=r.match;
    const colors={size:'#aeb1ff',rate:'#66dbbc',mix:'#f2be80'};
    const parts=Object.entries(r.parts),total=C.sum(parts,p=>Math.abs(p[1]));
    return '<section class="analysis"><div class="between"><span class="minihead inline">'+icon('split',16)+t('变化拆分','Change breakdown')+'</span>'+
      ib('method','info',t('如何计算','Calculation'),'','ihelp')+'</div><h2>'+R.verdict(r,en)+'</h2><p class="sub">'+
      (r.both?t('每','Per ')+showUnit()+' '+signed(r.delta)+t(' 字符',' chars')+' · '+t('匹配 ','Matched ')+m.matches+t(' 条命令',' commands'):t('添加不同的对照样本后再比较。','Add another set of logs.'))+'</p>'+
      '<div class="parts">'+(r.both?'<div class="anbar" title="'+t('颜色表示各项变化的绝对值占比','Colors show absolute contributions')+'">'+
       parts.map(([k,v])=>v&&total?'<i style="flex:'+Math.abs(v)/total+' 1 0;background:'+colors[k]+'"></i>':'').join('')+'</div>'+
       parts.map(([k,v])=>'<div class="partline"><span class="inline"><span class="dot" style="background:'+colors[k]+'"></span>'+R.partName(k,en)+'</span><b>'+signed(v)+'</b></div>').join(''):'')+'</div>'+
      '<div class="action"><h4>'+t('建议先做','Try first')+'</h4><p>'+R.recommendation(r,en)+'</p><div class="between">'+
      '<button class="inline" data-do="plan">'+t('查看复测方案','Retest plan')+icon('arrow',15)+'</button>'+
      (run.selection.slots.includes('C')?'<button data-do="retest">'+t('对比复测组','Use retest')+'</button>':'')+'</div></div></section>';
  }
  function getRows(){
    let rows=run.result.commands.filter(c=>(family==='*'||c.family===family)&&(match==='all'||(match==='paired')===c.matched));
    if(order==='b')rows.sort((x,y)=>(y.b.mean??-1)-(x.b.mean??-1));
    if(order==='a')rows.sort((x,y)=>(y.a.mean??-1)-(x.a.mean??-1));
    if(order==='count')rows.sort((x,y)=>y.a.n+y.b.n-x.a.n-x.b.n);
    return rows;
  }
  function table(){
    const rows=getRows(), n=Math.max(1,Math.ceil(rows.length/8));
    page=Math.min(page,n-1);
    const pick=select('family',t('命令类别','Family'),[['*',t('全部类别','All families')],...run.result.families.map(c=>[c.family,wf(c.family)])],family);
    const sortbtn=(id,label)=>'<button data-do="sort" data-value="'+id+'">'+label+(order===id?' ↓':'')+'</button>';
    return '<div class="between mb"><div><h2>'+t('命令明细','Command details')+' <span class="tag">'+num(rows.length)+'</span></h2>'+
      '<p class="sub">'+t('严格匹配覆盖率','Exact match coverage')+' A '+pc(run.result.match.coverageA)+' / B '+pc(run.result.match.coverageB)+' · '+t('命令已用编号代替','Commands are identified by local IDs')+'</p></div>'+
      '<div class="row tools">'+seg('match',[['all',t('全部','All')],['paired',t('相同命令','Matched')],['other',t('未配对','Unmatched')]],match)+pick+'</div></div>'+
      '<div class="scroller"><table><thead><tr><th>ID</th><th>'+t('命令类别','Family')+'</th><th>'+t('匹配情况','Match')+'</th><th>'+sortbtn('count',t('执行次数 A → B','Calls A → B'))+'</th><th>'+sortbtn('a',t('A 均值','A mean'))+'</th><th>'+sortbtn('b',t('B 均值','B mean'))+'</th><th>'+sortbtn('delta','Δ / '+showUnit())+'</th><th>'+t('详情','Inspect')+'</th></tr></thead>'+
      '<tbody>'+rows.slice(page*8,page*8+8).map(c=>'<tr><td><button class="mono link" data-do="row" data-value="'+c.id+'">'+c.id+'</button></td>'+
        '<td><span class="fam">'+icon(c.family,15)+wf(c.family)+'</span></td><td><span class="tag '+(c.matched?'green':'')+'">'+(c.matched?t('严格匹配','Exact'):!c.known?t('信息不全','Unknown'):c.a.n?t('仅 A','Only A'):t('仅 B','Only B'))+'</span></td>'+
        '<td>'+c.a.n+' → '+c.b.n+'</td><td>'+num(c.a.mean)+'</td><td>'+num(c.b.mean)+'</td><td class="'+(c.delta>0?'up':c.delta<0?'down':'')+'">'+signed(c.delta)+'</td><td>'+
        ib('row','eye',t('查看 ','Inspect ')+c.id,c.id)+'</td></tr>').join('')+'</tbody></table></div>'+
        (!rows.length?'<div class="empty">'+t('没有符合筛选条件的命令。','No matching commands.')+' '+btn('allrows',t('清除筛选','Clear filters'),'','link')+'</div>':'')+
        '<div class="between pager"><span class="small">'+t('均值为单次执行的字符数。Δ 按所选单位计算。','Means are characters per call. Δ uses the selected unit.')+'</span>'+
        (n>1?'<div class="row g8">'+btn('page',t('上页','Prev'),'left','btn mini','-1',page===0?'disabled':'')+'<span class="small">'+(page+1)+' / '+n+'</span>'+btn('page',t('下页','Next'),'right','btn mini','1',page===n-1?'disabled':'')+'</div>':'')+'</div>';
  }
  function refreshTable(){
    if($('details'))$('details').innerHTML=table();
    document.querySelectorAll('.bar-row').forEach(v=>{v.classList.toggle('active',v.dataset.value===family);v.setAttribute('aria-pressed',v.dataset.value===family)});
    if($('chartinfo'))$('chartinfo').innerHTML=chartInfo(family);
  }
  const reviewKey=opts=>JSON.stringify(['src','role','model','project','surface','mode','left','right','pivot'].map(k=>opts[k]));
  function render(){
    if(acceptance&&acceptance.key!==reviewKey(config))acceptance=null;
    run=C.run(data,{...config,outcomes:acceptance?.text});config={...run.selection.options,userCutoff:config.userCutoff&&run.selection.options.mode==='time'};
    head();
    const ready=run.result.a.n||run.result.b.n;
    $('app').innerHTML=title()+(data.events.length?controls():'')+
      (ready?warning()+(run.result.outcomes?'<div class="between notice info"><span>'+R.outcomeText(run.result.outcomes,en)+'</span>'+btn('acceptance',t('修改验收','Edit results'))+'</div>':'')+probeResults()+metrics()+'<div class="dashboard">'+chart()+analysis()+'</div><section id="details" class="tablebox box">'+table()+'</section>':
      '<div class="box empty">'+logo+'<h2>'+(data.events.length?t('当前筛选没有结果','No matching results'):t('从一份会话日志开始','Start with a transcript'))+'</h2>'+
      '<p>'+t('选择 Claude Code 或 Codex 的原始 JSONL 日志。可以一次选择多个文件，所有计算都在此浏览器完成。','Choose local Claude Code or Codex JSONL files. Everything stays in this browser.')+'</p>'+
      (data.events.length?btn('reset-filter',t('还原筛选','Reset filters'),'reset','btn')+' ':'')+btn('import',t('选择日志','Choose logs'),'upload','btn primary')+'</div>');
    $('foot').innerHTML='<div class="footerline between"><span class="inline">'+icon('shield',16)+
      t('仅统计日志中的终端文本。字符数不能直接换算成额度或费用。','Recorded shell text only. Characters do not translate directly to quota or cost.')+'</span>'+
      '<div class="row g16">'+btn('quality',t('扫描明细','Scan details'),'chart','inline')+btn('method',t('计算口径','Method'),'info','inline')+
      (inputs.length?btn('clear',t('清空本次数据','Clear data'),'clear','inline'):'')+'</div></div>';
  }
  function resetRows(){family='*';match='all';page=0;order='delta';}
  function loadExample(v){
    clearTimeout(toastTimer);$('toast').className='';
    acceptance=null;inputs=[];example=v||'rise';data=EchoSamples.example(example);config={};filters=false;resetRows();render();
  }
  function status(message){
    if($('modal').open&&$('inline-status')){$('inline-status').textContent=message;return}
    $('toast').textContent=message;$('toast').className='on';clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').className='',3200);
  }
  function modal(title,contents,buttons='',wide=false){
    const d=$('modal');
    d.className=wide?'wide':'';
    d.innerHTML='<div class="modalhead between"><h2 id="modal-title">'+e(title)+'</h2>'+ib('close','close',t('关闭','Close'))+'</div><div class="modalbody">'+contents+
      '</div><div class="modalfoot"><span id="inline-status" role="status" aria-live="polite"></span>'+(buttons||btn('close',t('知道了','Close'),'','btn primary'))+'</div>';
    if(!d.open)d.showModal();d.scrollTop=0;
  }
  function dismiss(){
    cancelScan();
    $('modal').close();$('modal').innerHTML='';form=null;rawRows=[];copyText='';focusCommand='';planFamily='';
  }
  const section=(title,body)=>'<h3>'+title+'</h3><p>'+body+'</p>';
  function help(){
    const start=t('1. 找到日志','1. Locate your logs'),pick=t('2. 选择分组','2. Choose groups'),check=t('3. 阅读结果','3. Read the results');
    modal(t('快速上手','Quick start'),'<div class="dialogtext">'+section(start,
      t('在 Finder 按 ⇧⌘G，或在资源管理器的地址栏输入目录。只需选择相关会话的 .jsonl 文件。','Use ⇧⌘G in Finder, or paste a path in Explorer. Select only the relevant .jsonl files.'))+pathsHelp()+
      section(pick,t('自动分组优先取版本号最高的两个版本，也可以按 UTC 时间切分。手动分组适合对比重复任务，把修改前、修改后、复测分别放入 A、B、C。','Auto picks the two highest version numbers. You can split by UTC time instead. For repeatable tasks, manually put baseline, change and retest logs in A, B and C.'))+
      section(check,t('先限定同一运行端、目录和模型，再看每个会话的字符变化。点击柱形条筛选命令，点击明细里的眼睛查看统计。原命令默认隐藏。','Filter to one client, directory and model. Select a bar to filter the list, then inspect a command. Raw commands are hidden by default.'))+
      '<p>'+t('本工具支持 Claude Code 的 Bash、PowerShell 和 Codex 的 exec_command、shell 等终端调用。只含聊天、Read、MCP 或网页操作的记录可能没有可用结果。','Supports Bash, PowerShell and Codex exec_command or shell calls. Chats, file tools, MCP or browser actions alone may yield no results.')+'</p></div>',
      btn('method',t('计算口径','Method'),'info','btn')+btn('import',t('导入日志','Import logs'),'upload','btn primary'));
  }
  function pathsHelp(){
    return '<div class="mt small">macOS / Linux</div>'+['~/.claude/projects/','~/.codex/sessions/'].map((s,i)=>'<div class="path between"><div><b>'+(i?'Codex':'Claude Code')+'</b> <code>'+s+'</code></div>'+ib('copy-path','copy',t('复制目录','Copy path'),s)+'</div>').join('')+
      '<div class="small">Windows · <code>%USERPROFILE%\\.claude\\projects\\</code> · <code>%USERPROFILE%\\.codex\\sessions\\</code></div>';
  }
  function method(){
    modal(t('如何读这份对比','How this works'),'<div class="dialogtext">'+
      section(t('范围与分母','Scope and denominators'),t('只计同一文件内能通过调用 ID 配对的终端命令与返回结果，按命令发起时的版本和时间分组。以 Unicode 码点统计终端结果中的文本，保留空格、换行、状态前缀，不计图片、思考、提示词或其他工具。它无法反映实际账单、成功率或完整上下文。','Counts textual shell results joined to calls in the same file. Version and time come from the call. Counts Unicode code points including whitespace and status prefixes. Excludes images, prompts, reasoning and other tools. This does not measure a bill, success rate or full context.'))+
      '<p>'+t('分母仅为含有效结果的会话，或含有效结果的模型回复（Claude Code）和用户轮次（Codex）。两种客户端不混算。缺步骤 ID 时根据行或轮次边界估算。P90 按排序后向上取整的第 90 百分位计算。','Only sessions with results count. The other unit is an active assistant response for Claude Code or a user turn for Codex. Providers stay separate. Missing IDs use row or turn boundaries. P90 uses nearest rank.')+'</p>'+
      section(t('什么算相同命令','Exact matching'),t('需要同一客户端类型、记录的项目目录、模型、主/子代理角色、工具名、显式工作目录和完全相同的命令参数串。缺目录或模型的记录只能汇总。分类用命令中的标记推测，组合命令可能分错类。相同文本也可能因代码、环境和文件内容不同而产生不同结果。','Matches require the same provider, recorded project, model, agent role, tool, explicit workdir and literal command. Missing project or model contributes to totals only. Family labels use heuristics. Identical text can still return different output as code and inputs change.'))+
      section(t('变化如何拆分','Decomposition'),t('对每条相同命令，令 r = 执行次数 ÷ 活跃单位数，m = 平均输出字符数。','For each matched command, r = executions per active unit and m = average result length.'))+
      '<ul><li>'+t('返回量变化','Size effect')+' = (mB − mA) × (rA + rB) / 2</li><li>'+t('频次变化','Frequency effect')+' = (rB − rA) × (mA + mB) / 2</li><li>'+t('未配对命令 = 仅 B 的单位输出 − 仅 A 的单位输出','Unmatched mix = B-only text per unit − A-only text per unit')+'</li></ul>'+
      '<p>'+t('三项相加等于总差，显示时有四舍五入。彩条按绝对贡献长度分配。差异最大的项提示优先排查方向，不能证明原因。','The three effects add up to the total, subject to rounding. Segment widths show absolute contributions. A large effect identifies a lead, not a cause.')+'</p>'+
      section(t('样本提示与重复执行','Evidence and repeat calls'),t('提示规则要求两边各有 3 个活跃会话，3 条不同的相同命令在两侧各出现至少 3 次，并且相同命令覆盖两侧各至少 50% 的有效调用。这是经验下限，不代表统计显著。重复指同一会话里 180 秒内再跑同一命令，可能是正常轮询。错误仅识别日志中的明确标记。','A descriptive guard requires 3 active sessions per side, 3 common commands each seen 3+ times per side, and at least 50% exact coverage on both sides. This is not statistical significance. Repeats are identical commands within 180 seconds in the same session. Polling may be intended. Failure counts rely on explicit markers.'))+
      '</div>',btn('privacy',t('隐私说明','Privacy'),'shield','btn')+btn('close',t('知道了','Close'),'','btn primary'),true);
  }
  function privacy(){
    modal(t('日志如何处理','Privacy'),'<div class="dialogtext">'+section(t('本机处理','On your device'),t('只读取你在本页选择的文件。计算不依赖账号、网络或外部 API，不执行日志里的命令，也不会修改原始文件。解析期间会暂时在内存中使用命令原文和项目路径来对齐两组数据。','Only chosen files are read. No accounts or external services. The tool never runs recorded commands or edits source files. Raw commands and paths are used transiently in memory for matching.'))+
      section(t('查看与清理','Access and clearing'),t('页面保留文件引用，方便你在命令详情里主动查看原文。日志可能含凭据，请勿在投屏或录屏时展开。刷新、关闭页面或点击页尾的清空按钮将移除本页引用。没有写入本地存储。','The page holds file references for optional local inspection. Avoid revealing commands when sharing your screen. Reload, close or clear data to release references. No local storage is used.'))+
      section(t('分享前检查','Check before sharing'),t('导出不含原始命令、会话 ID、目录、文件名、消息正文或时间戳。报告含版本、模型类别、数字指标和命令类别等摘要，请在分享前预览。你主动下载或复制的内容需要自行管理。','Reports omit literal commands, IDs from logs, paths, names of files, messages and exact times. Versions, model labels, metrics and families may be sensitive. Preview before sharing and manage downloaded files or clipboard history yourself.'))+'</div>');
  }
  function quality(){
    const p=run.result;
    modal(t('扫描明细','Scan details'),'<div class="dialogtext"><div class="panel">'+
      t('本次导入中有 ','This import contains ')+num(data.events.length)+t(' 条有效终端调用。当前两组共显示 ',' valid shell results. Selected groups show ')+num(p.a.n+p.b.n)+t(' 条。其余可能属于其他版本、客户端、时间段或被筛选排除。','. Others may be outside the selected groups or filters.')+'</div>'+
      (run.alerts.length?'<ul>'+run.alerts.map(k=>'<li>'+R.word(R.warnings[k],en)+'</li>').join('')+'</ul>':'')+
      '<h3>'+t('可比性','Comparability')+'</h3><dl class="kv">'+[
        [t('重复样本足够的命令','3+ observations per side'),p.match.robust],
        [t('跨组会话','Shared sessions'),p.overlap],
        [t('匹配调用 A / B','Matched calls A / B'),p.match.matchedA+' / '+p.match.matchedB],
        [t('调用覆盖率 A / B','Call coverage A / B'),pc(p.match.coverageA)+' / '+pc(p.match.coverageB)],
        [t('字符覆盖率 A / B','Text coverage A / B'),pc(p.match.charsCoverageA)+' / '+pc(p.match.charsCoverageB)],
        ...Object.entries(p.match.unmatched).map(([key,x])=>[R.reasonLabel(key,en)+' · A / B',x.a+' / '+x.b]),
        [t('输出上限不同的相同命令','Matched commands with different caps'),p.match.changedCaps],
        [t('截断或外存提示 A / B','Truncation or stored markers A / B'),p.a.shortened+' / '+p.b.shortened],
        [t('仍在运行提示 A / B','Still running A / B'),p.a.running+' / '+p.b.running]
      ].map(x=>'<div><dt>'+x[0]+'</dt><dd>'+x[1]+'</dd></div>').join('')+'</dl>'+
      '<h3>'+t('导入统计 · 所有文件','Import statistics · all files')+'</h3><dl class="kv">'+Object.entries(run.stats).map(([k,v])=>'<div><dt>'+R.word(R.scanLabels[k],en)+'</dt><dd>'+num(v)+'</dd></div>').join('')+'</dl>'+
      '<p class="small">'+t('按文件内的调用 ID 连接结果，跨文件按会话与调用标识去重。孤立输出不单独计数。网页单行上限 16 MiB。','Calls and results are joined within each file. Session and call identifiers remove duplicates across files. Orphan outputs are ignored. Line limit is 16 MiB.')+'</p></div>',
      btn('method',t('计算口径','Method'),'info','btn')+btn('close',t('完成','Done'),'','btn primary'),true);
  }
  function inspect(id){
    const r=run.result, row=r.commands.find(q=>q.id===id);if(!row)return;
    focusCommand=id;rawRows=row.refs;
    const metrics=[[t('执行次数','Executions'),'n'],[t('总字符数','Total characters'),'chars'],[t('单次均值','Mean per call'),'mean'],[t('单次中位数','Median'),'median'],['P90','p90'],[t('错误标记','Failure flags'),'failed'],[t('截断或外存提示','Truncation or stored markers'),'shortened'],[t('仍在运行提示','Still running'),'running'],[t('字符 / ','Chars / ')+showUnit(),'perUnit']];
    modal(id+' · '+wf(row.family),'<div class="dialogtext"><p>'+e(row.matched?t('两侧命令严格匹配。以下为该命令在两组中的所有可见执行。','Exact match. All included calls for this command are summarized below.'):R.reasonLabel(row.reason,en)+t('。不可断定单次输出发生变化。','. This does not demonstrate a change per execution.'))+'</p>'+(row.capChanged?'<p class="panel">'+R.word(R.warnings.caps,en)+'</p>':'')+
      '<div class="scroller mt mb"><table class="plainTable"><thead><tr><th>'+t('指标','Measure')+'</th><th>A</th><th>B</th><th>Δ</th></tr></thead><tbody>'+
      metrics.map(([k,key])=>'<tr><td>'+k+'</td><td>'+num(row.a[key],1)+'</td><td>'+num(row.b[key],1)+'</td><td>'+(row.a[key]===null||row.b[key]===null?'—':signed(row.b[key]-row.a[key],1))+'</td></tr>').join('')+
      '</tbody></table></div><p class="small">'+t('下方定位到两侧各自最长的一次输出。查看原命令可能暴露敏感信息，导出不含原文或位置。','The references below point to the largest return on each side. Revealing a command may expose sensitive text. Text and locations are omitted from exports.')+'</p>'+
      rawRows.map((q,i)=>q?'<div class="path between"><span class="small">'+(i?'B':'A')+' · '+t('文件 ','File ')+(q.file+1)+' · '+t('第 ','Line ')+q.line+t(' 行','')+' · '+num(q.chars)+t(' 字符',' chars')+'</span>'+btn('reveal',t('本机查看原命令','Reveal locally'),'eye','btn mini',String(i))+'</div><div id="raw'+i+'"></div>':'').join('')+'</div>',
      btn('plan',t('此类命令的复测方案','Retest this family'),'reset','btn',row.family)+btn('close',t('关闭','Close'),'','btn primary'));
  }
  async function reveal(i,button){
    const place=$('raw'+i);if(!place)return;
    if(place.firstChild){place.textContent='';button.querySelector('span').textContent=t('本机查看原命令','Reveal locally');return}
    const q=rawRows[i];let command='',name='';
    try{
      if(example){
        const a=EchoSamples.makeTrial(example,q.src,Math.floor(q.file%18/6),q.file%6)[q.line-1];
        command=Reader.commandAt(a,q.index);name=t('示例文件','Sample file');
      } else {
        const f=inputs[q.file].file;
        const s=await f.slice(q.offset,q.offset+q.bytes).text();
        command=Reader.commandAt(JSON.parse(s),q.index);
        name=f.name;
      }
      if(!place.isConnected)return;
      if(!command)throw Error();
      const pre=document.createElement('pre');pre.className='reveal';
      pre.textContent=name+' · L'+q.line+'\n'+command.slice(0,4000)+(command.length>4000?'\n…':'');
      place.replaceChildren(pre);
      button.querySelector('span').textContent=t('隐藏','Hide');
    }catch{status(t('文件已变化或无法读取，请重新导入。','Source changed. Reimport the file.'))}
  }
  function plan(key){
    const r=run.result,s=run.selection;
    key=key||R.priorityFamily(r)?.family||'other';planFamily=key;
    const checks=[
      t('固定仓库提交、模型、运行端、任务和验收标准。每次只改一项。','Fix commit, model, client, task and acceptance criteria. Change one factor at a time.'),
      t('两侧各用至少 3 个独立会话，在同一目录重复 3 条相同的只读命令。','For each side, use at least 3 independent sessions in the same directory and repeat 3 identical read-only commands.'),
      t('检查任务通过、缺失的诊断、错误和重跑。保留完整结果以供复查。','Check task success, missing diagnostics, errors and reruns. Retain full results.'),
      t('将新日志放入复测组 C，比较 B 与 C。再看 A 与 C 是否恢复。','Import retest logs into C. Compare B to C, then A to C.')
    ];
    copyText=t('复测','Retest')+' · '+wf(key)+'\n'+R.advice(key,en)+'\n\n'+checks.map(c=>'- [ ] '+c).join('\n')+
      '\n\n'+t('验收参考（可自行调整）','Suggested acceptance test')+'\n'+
      t('同样的任务继续通过。按会话的终端输出降低至少 20%，出错比例和 3 分钟内重复比例不升高。不要直接把字符降幅当作节省的费用。','Same task passes. Shell text per active session falls by at least 20%, with no increase in failure or three-minute repeat rates. This does not measure money saved.');
    let pairs=s.slots.includes('C')?'<div class="row mt wraprow">'+btn('retest',t('对照组 → 复测组','Comparison → retest'),'arrow','btn mini')+btn('recover',t('基准组 → 复测组','Baseline → retest'),'arrow','btn mini')+'</div>':'';
    const a=r.a,b=r.b;
    const rep=v=>v.timed?pc(v.repeated/v.timed):'—';
    modal(t('复测方案','Retest plan')+' · '+wf(key),'<div class="dialogtext"><div class="panel">'+R.advice(key,en)+'</div><h3>'+t('本次对比','Current comparison')+'</h3>'+
      '<div class="scroller"><table class="plainTable"><thead><tr><th>'+t('检查项','Checks')+'</th><th>A</th><th>B</th></tr></thead><tbody>'+
      [[t('字符 / 会话','Characters per session'),a.sessions?num(a.chars/a.sessions):'—',b.sessions?num(b.chars/b.sessions):'—'],
       [t('错误标记比例','Failure flag rate'),pc(C.share(a.failed,a.n)),pc(C.share(b.failed,b.n))],
       [t('3 分钟内重复比例','Repeats within 3 min'),rep(a),rep(b)]].map(([l,x,y])=>'<tr><td>'+l+'</td><td>'+x+'</td><td>'+y+'</td></tr>').join('')+'</tbody></table></div>'+
       (r.both?'<div class="between wraprow outcome"><span>'+R.outcomeText(r.outcomes,en)+'</span>'+btn('acceptance',r.outcomes?t('修改验收','Edit results'):t('记录任务通过数','Record task results'),'check','btn mini')+'</div>':'')+
       '<h3>'+t('建议步骤','Steps')+'</h3>'+checks.map(c=>'<label class="check"><input type="checkbox"><span>'+c+'</span></label>').join('')+
       '<p class="small">'+t('建议让相同任务继续通过，每会话字符量降低至少 20%，错误与重复比例不升高。任务是否通过需要人工确认。','Aim for the same tasks to pass, 20% less text per session and no increase in retries or failures. Verify success manually.')+'</p>'+pairs+'</div>',
       btn('probe',t('固定样本','Control test'),'test','btn')+btn('copy',t('复制清单','Copy checklist'),'copy','btn')+btn('add-c',t('导入复测日志','Import retest'),'upload','btn primary'));
  }
  function acceptanceDialog(){
    const o=run.result.outcomes;
    const field=side=>'<label class="field">'+e(side.toUpperCase()+' · '+t('通过 / 尝试','Passed / attempted'))+
       '<input class="counts" type="text" id="passed-'+side+'" value="'+(o?R.formatCounts(o[side]):'')+'" placeholder="3/3" maxlength="13" spellcheck="false" autocomplete="off"></label>';
    modal(t('记录任务通过数','Record task results'),'<div class="dialogtext"><p>'+
      t('请按同一套任务和验收标准填写，使用“通过数/尝试数”。例如做 6 次、通过 5 次，请填 5/6。命令成功退出不等于任务达到要求。','Use the same tasks and criteria on both sides. Enter passed/attempted, e.g. 5/6. A clean shell exit does not prove task success.')+
      '</p><div class="counts-grid">'+field('a')+field('b')+'</div><p class="small">'+
      t('这是当前对比的手工记录，只写入 Markdown 和 JSON。切换组、改变数据筛选或重新导入会清除，网页不持久保存。','Manual data for this comparison only. Included in Markdown and JSON. Cleared on group or data filter changes or reimport. No persistent storage.')+'</p></div>',
      (o?btn('clear-acceptance',t('删除记录','Remove'),'clear','btn'):'')+btn('plan',t('取消','Cancel'),'','btn',planFamily)+btn('apply-acceptance',t('保存到本次报告','Apply to this report'),'check','btn primary'));
  }
  function setAcceptance(clear=false){
    if(clear)acceptance=null;
    else {
      const text=$('passed-a').value.trim()+','+$('passed-b').value.trim();
      if(!C.parseOutcomes(text)){status(t('请填写如 3/3 的整数比值。尝试数必须大于零，通过数不能超过尝试数。','Use whole counts like 3/3. Attempts must be positive and at least the passed count.'));return}
      acceptance={key:reviewKey(config),text};
    }
    dismiss();render();
    status(clear?t('验收记录已删除','Task results removed'):R.outcomeText(run.result.outcomes,en));
  }
  function exportDialog(kind='md'){
    exportKind=kind;
    copyText=kind==='issue'?R.issueSummary(run,!!example,en):R.exportMarkdown(run,!!example,en);
    modal(t('预览与导出','Preview & export'),'<div class="mb">'+seg('export-kind',[['md',t('完整报告','Full report')],['issue',t('工单摘要','Issue summary')]],kind)+'</div><p class="sub mb">'+t('仅包含汇总数据和本次编号。请确认版本、模型与统计量适合分享。Markdown 仅列变化最大的 10 条命令，CSV 和 JSON 含全部编号。','Aggregated data and temporary IDs only. Review versions, models and metrics before sharing. Markdown shows up to 10 commands. CSV and JSON include all IDs.')+'</p><pre id="preview">'+e(copyText)+'</pre><p class="small mt">'+
      t('复制与 Markdown 使用当前预览。JSON 为完整对比，CSV 仅含逐命令数据。排序和类别筛选不影响导出。','Copy and Markdown use this preview. JSON contains the full report, CSV only command rows. Table view filters do not affect exports.')+'</p>',
      btn('copy',t('复制','Copy'),'copy','btn')+btn('save','CSV','table','btn','csv')+btn('save','JSON','file','btn','json')+btn('save','Markdown','download','btn primary','md'),true);
  }
  function save(ext){
    const str=ext==='json'?JSON.stringify(C.cleanReport(run,!!example),null,2):ext==='csv'?R.exportCSV(run,!!example):copyText;
    const blob=new Blob([str],{type:({md:'text/markdown',json:'application/json',csv:'text/csv'})[ext]+';charset=utf-8'});
    const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;
    a.download='EchoDiff-'+(ext==='md'&&exportKind==='issue'?'issue-':'')+(example||run.stats.syntheticFiles?'demo-':'')+run.selection.options.src+'-'+run.result.basis+'.'+ext;
    document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
    status(t('已生成 ','Generated ')+ext.toUpperCase());
  }
  async function copy(text){
    try{await navigator.clipboard.writeText(text);status(t('已复制','Copied'));return}catch{}
    const tmp=document.createElement('textarea');tmp.value=text;tmp.readOnly=true;
    ($('modal').open?$('modal').querySelector('.modalbody'):document.body).appendChild(tmp);
    tmp.select();let ok=false;
    try{ok=document.execCommand('copy')}catch{}
    if(ok){tmp.remove();status(t('已复制','Copied'))}
    else{tmp.style.width='100%';tmp.rows=4;tmp.scrollIntoView();status(t('请手动复制选中的内容','Copy the selection manually'))}
  }
  function pivotDialog(){
    const s=run.selection;
    const value=Number.isFinite(s.options.pivot)?new Date(s.options.pivot).toISOString().slice(0,23):'';
    modal(t('按时间分组','Split by time'),'<p class="sub mb">'+t('按命令发起时间切分。分界点以前为 A，等于或晚于分界点为 B。全部使用 UTC。','A contains calls before this instant. Calls at or after it go to B. All times in UTC.')+'</p>'+
      '<label class="field">'+t('分界时间 · UTC','Cutoff · UTC')+'<input id="pivot" type="datetime-local" step="0.001" value="'+e(value)+'"></label>'+
      '<p class="small mt">'+t('日志范围','Range')+' · '+shortDate(s.earliest)+' → '+shortDate(s.latest)+' UTC</p>',
      btn('close',t('取消','Cancel'),'','btn')+btn('apply-pivot',t('应用','Apply'),'check','btn primary'));
  }
  function probeDialog(os='sh'){
    const commands=EchoProbe.cases.map(x=>x[os]).join('\n');
    copyText=t('请在当前目录执行以下 3 条只读命令。每条单独调用一次终端工具，保持命令文字完全一致。不要合并、改写、截断或在回复里重复打印结果。结束后只说明三条是否成功。','In the current directory, run these three read-only commands, one shell tool call per line. Preserve each command exactly. Do not combine, rewrite, truncate or repeat the output in your answer. Report only whether all three succeeded.')+'\n\n'+commands;
    modal(t('固定样本复测','Controlled retest'),'<div class="dialogtext"><p>'+t('当两份日志里没有足够的相同命令时，用这份固定答案的文本测试。它能发现输出缺行或重复，不能推断服务端行为。','When exact matches are scarce, test with a text file whose contents are known. Detect missing or repeated rows without guessing what the server did.')+'</p>'+
      '<h3>'+t('1. 准备一份只读样本','1. Get the plain-text fixture')+'</h3><p>'+
      t('下载 36 KiB 的纯文本文件，放在空的测试目录中，保留原文件名。两组都用同一目录，文件内容不变。','Save the 36 KiB plain-text file in an empty test folder. Keep the original name and use the same folder and unchanged file on both sides.')+'</p>'+
      '<div class="between path wraprow"><code>'+EchoProbe.filename+'</code>'+btn('probe-file',t('下载样本','Save fixture'),'download','btn mini')+'</div>'+
      '<h3>'+t('2. 分别测试两种设置','2. Test two configurations')+'</h3><div class="mt mb">'+seg('probe-os',[['sh','macOS / Linux'],['ps','PowerShell']],os)+'</div>'+
      '<p>'+t('在测试目录打开编程助手，使用下面的任务，各组建议重复 3 个独立会话。只在你选择运行时才可能消耗助手额度。本页面不会代你执行任何命令。','In the test directory, use the task below in your coding assistant. Try 3 separate sessions per side. Running this yourself may consume plan usage. EchoDiff never runs commands.')+'</p>'+
      '<pre class="mt mb">'+e(copyText)+'</pre><h3>'+t('3. 检查预期行数','3. Check expected rows')+'</h3><p>'+
      t('手动导入两组会话，按原样识别的命令会自动显示检测结果。前三个检查分别应保留 16、96、384 行。缺失可能来自截断、执行失败、客户端记录格式或过滤规则。先查原始运行结果。','Manually import both groups. Exact probe commands are automatically detected. Expect 16, 96 and 384 intact rows. Missing rows may reflect truncation, command failure, logging format or filters. Verify the original run.')+'</p></div>',
      btn('probe-demo',t('看截断示例','See demo'),'chart','btn')+btn('copy',t('复制任务','Copy task'),'copy','btn')+btn('import',t('导入日志','Import logs'),'upload','btn primary'),true);
  }
  function saveProbe(){
    const u=URL.createObjectURL(new Blob([EchoProbe.file],{type:'text/plain;charset=utf-8'}));
    const a=document.createElement('a');a.href=u;a.download=EchoProbe.filename;
    document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),30000);
    status(t('已生成样本','Fixture generated'));
  }
  function gapMap(){
    const p=run.result.probe;
    const section=(c,i)=>{
      const block=(w,n=0,total=1)=>{
        if(!w)return '';
        const cls=!n?'intact':n===total?'absent':'partial';
        return '<span class="'+cls+'" style="flex:'+w+' 1 0"></span>';
      };
      const line=(side,k)=>{
        const x=p[side].find(v=>v.id===c.id);
        if(!x)return '<p class="small">'+k+' · '+t('没有记录','No records')+'</p>';
        const stride=c.id==='filter'?4:1;let bar='',cur=stride;
        for(const g of x.gaps){
          bar+=block((g.start-cur)/stride)+block((g.end-g.start)/stride+1,g.count,x.n);
          cur=g.end+stride;
        }
        bar+=block((x.expected*stride+stride-cur)/stride);
        const issues=x.gaps.map(g=>'<li>'+t('文件行号 ','File rows ')+EchoProbe.gapText(g)+t('，缺失 ',' · missing in ')+g.count+'/'+x.n+t(' 次',' runs')+'</li>').join('');
        return '<div class="control-map"><div class="gauge"><b>'+k+'</b><div class="marks" aria-hidden="true">'+bar+'</div><span>'+num(x.seen)+' / '+num(x.n*x.expected)+'</span></div>'+
         (issues?'<ul class="gaps">'+issues+'</ul>':'')+
         (x.failed||x.extra?'<p class="small">'+t('错误标记 ','Failure flags ')+x.failed+' · '+t('多余样本行 ','Extra rows ')+x.extra+'</p>':'')+'</div>';
      };
      return '<section><h3>'+[t('短输出','Short output'),t('筛选结果','Filtered rows'),t('完整文件','Full file')][i]+' · '+c.rows.length+t(' 行 / 次',' rows per run')+'</h3>'+line('a','A')+line('b','B')+'</section>';
    };
    modal(t('固定样本 · 缺行位置','Control · missing rows'),'<div class="dialogtext">'+
      '<p>'+t('按样本文件中的行号排列。每段宽度对应应返回的行数。筛选任务只检查 4 的倍数行，用 ×4 标注。','Position follows the fixture file. Segment widths count expected rows. Filtered ranges marked ×4 include only multiples of four.')+'</p>'+
      '<div class="keyline"><span><i class="intact"></i>'+t('每次保留','Always present')+'</span><span><i class="partial"></i>'+t('偶尔缺失','Sometimes missing')+'</span><span><i class="absent"></i>'+t('始终缺失','Always missing')+'</span></div>'+
      EchoProbe.cases.map(section).join('')+'<p class="small mt">'+t('缺失表示没有找到完整的已知内容。格式变换、命令失败和日志截断都可能造成缺失。多余行与退出错误另列。','A missing row means the intact fixture text was not found. Formatting, failures and logging limits can all cause this. Extras and failures are separate.')+'</p></div>',
      btn('probe',t('测试方法','How it works'),'test','btn')+btn('close',t('完成','Done'),'','btn primary'),true);
  }
  function probeResults(){
    const p=run.result.probe;
    if(!p.present)return '';
    const pct=(id,k)=>{
      const q=p[k].find(x=>x.id===id);
      if(!q)return '—';
      return '<b class="'+(q.complete===q.n?'good':'bad')+'">'+num(q.seen)+' / '+num(q.expected*q.n)+'</b>'+(q.extra?' (+'+num(q.extra)+')':'')+(q.failed?' !':'');
    };
    return '<section class="box probe-summary"><div class="between"><h3>'+t('固定样本完整性','Control integrity')+'</h3><div class="row wraprow">'+btn('gap-map',t('查看缺行位置','Missing rows'),'chart','btn mini')+btn('probe',t('测试方法','How it works'),'test','link inline')+'</div></div><div class="probes">'+EchoProbe.cases.map((c,i)=>'<div><b>'+[t('短输出','Short'),t('筛选结果','Filtered'),t('完整文件','Full output')][i]+'</b><small>A '+pct(c.id,'a')+' · B '+pct(c.id,'b')+'</small></div>').join('')+'</div><p class="small">'+t('识别到的完整样本行 / 预期总行数。括号内是额外行数，! 表示有错误标记。仅核对示例行内容，不验证行序。','Intact fixture rows / expected rows across runs. Parentheses indicate extras, ! indicates failure flags. Order is not checked.')+'</p></section>';
  }
  function startImport(retest=false){
    const existing=!example&&inputs.length, manual=run.selection.options.mode==='manual';
    form={mode:retest||existing&&manual?'manual':'auto',auto:[],A:[],B:[],C:[],showC:retest,message:'',retest};
    if(existing){
      for(const x of inputs)form[x.slot].push(x.file);
      if(form.C.length)form.showC=true;
      if(retest&&!manual){
        const a=new Set(run.selection.A.map(v=>v.file)),b=new Set(run.selection.B.map(v=>v.file));
        if([...a].some(i=>b.has(i)))form.message=t('原有文件横跨两组，请手动选择独立的基准和对照文件。','Files overlap both sides. Choose separate baseline and comparison files.');
        else{
          form.A=inputs.filter((x,i)=>a.has(i)).map(x=>x.file);
          form.B=inputs.filter((x,i)=>b.has(i)).map(x=>x.file);
          form.message=t('已按当前对比带入源文件。手动模式使用整份文件，若需按时间切分请使用自动模式。','Current source files preselected. Manual groups use whole files, not time filters.');
        }
      }
    }else if(retest)form.message=t('为避免混用示例和真实日志，请准备自己的 A、B、C 三组文件。','Demo and real data stay separate. Please pick your own A, B and C files.');
    importView();
  }
  function dropBox(k,caption){
    const arr=form[k];
    return '<div class="drop '+(k==='auto'||k==='C'?'full ':'')+(arr.length?'set':'')+'" data-drop="'+k+'">'+
      (arr.length?ib('remove-files','clear',t('移除此组','Remove group'),k,'iconbtn remove'):'')+
      icon(arr.length?'check':'upload',24)+'<h3>'+caption+'</h3><p class="small">'+(arr.length?count(arr.length,'个文件','files')+' · '+fmtSize(arr.reduce((n,f)=>n+f.size,0)):t('拖放 .jsonl 文件到这里','Drop .jsonl files here'))+'</p>'+
      '<div class="row">'+btn('filepick',arr.length?t('添加文件','Add files'):t('选择文件','Select files'),'file','btn mini',k)+
      btn('dirpick',t('选择文件夹','Folder'),'folder','btn mini',k)+'</div>'+
      '<input id="pick-'+k+'" aria-label="'+caption+'" type="file" class="hide" accept=".jsonl,.ndjson" multiple data-group="'+k+'">'+
      '<input id="dir-'+k+'" aria-label="'+caption+' '+t('文件夹','folder')+'" type="file" class="hide" webkitdirectory multiple data-group="'+k+'"></div>';
  }
  function importView(){
    const auto=form.mode==='auto';
    const ready=auto?form.auto.length:form.A.length&&form.B.length;
    modal(t('导入本地日志','Import local logs'),
      '<div class="between wraprow mb">'+seg('mode',[['auto',t('自动分组','Auto group')],['manual',t('手动分组','Manual groups')]],form.mode)+
      '<span class="inline small">'+icon('shield',15)+t('只读 · 不上传','Read only · No uploads')+'</span></div>'+
      '<p class="sub">'+(auto?t('选择一个或多个文件。默认比较版本号最高的两个版本。若只有一个版本，自动以时间中位点切分，可调整。','Select one or more files. The two highest versions are compared. When only one version is present, split at the median timestamp and adjust as needed.'):
      t('分别放入修改前后的日志，可追加复测组。请使用同一模型、同一工作目录和相近任务，每侧最好至少 3 个独立会话。','Pick separate before and after files. Keep model, working directory and task alike. Aim for 3 or more sessions per side.'))+'</p>'+
      '<div class="dropgrid">'+(auto?dropBox('auto',t('Claude Code 或 Codex','Claude Code or Codex')):
        dropBox('A','A · '+slotLabel('A'))+dropBox('B','B · '+slotLabel('B'))+(form.showC?dropBox('C','C · '+slotLabel('C')):''))+'</div>'+
      (!auto&&!form.showC?btn('show-c',t('添加复测组 C','Add retest group C'),'plus','inline link'):'')+
      (form.message?'<div class="filewarn">'+e(form.message)+'</div>':'')+
      '<details class="dialogtext mt" '+(ready?'':'open')+'><summary>'+t('在哪里找到会话文件？','Where are the files?')+'</summary>'+pathsHelp()+
      '<p class="small mt">'+t('终端记录需包含命令和返回结果。文件夹选择仅分析 .jsonl 和 .ndjson。浏览器可能把选择目录称为上传。本页没有网络请求。','Records need calls with results. Only .jsonl and .ndjson are read. A browser folder prompt may say “upload”. This file does not send any network requests.')+'</p></details>',
      btn('clear-form',t('重选','Reset'),'reset','btn ghost')+btn('close',t('取消','Cancel'),'','btn')+
      btn('scan',t('开始对比','Compare'),'arrow','btn primary','',ready?'':'disabled'),true);
  }
  function addFiles(slot,files){
    if(!form)return;
    let skipped=0;
    const seen=new Set(form[slot].map(f=>[f.webkitRelativePath||f.name,f.size,f.lastModified].join('|')));
    for(const f of files){
      const tag=[f.webkitRelativePath||f.name,f.size,f.lastModified].join('|');
      if(!/\.(jsonl|ndjson)$/i.test(f.name)||!f.size||seen.has(tag)){skipped++;continue}
      seen.add(tag);form[slot].push(f);
    }
    form.message=skipped?t('已跳过 '+skipped+' 个空文件、同组重复项或不支持的文件。导入目录请使用“选择文件夹”。','Skipped '+skipped+' empty, duplicated or unsupported items. Use Folder to choose a directory.'):'';
    importView();
  }
  function cancelScan(){
    if(job){job.stopped=true;job.worker?.terminate();if(job.url)URL.revokeObjectURL(job.url);job=null}
  }
  function startScan(){
    if(!form)return;
    const auto=form.mode==='auto',list=(auto?['auto']:['A','B','C']).flatMap(slot=>form[slot].map(file=>({file,slot})));
    if(!list.length)return;
    const j=job={stopped:false,worker:null,url:null};
    modal(t('在本机分析','Analyzing locally'),'<div class="row mb">'+icon('local',24)+
      '<span class="sub">'+t('读取、去重并匹配终端调用…','Reading and pairing shell calls…')+'</span></div><progress id="scanbar" max="1" value="0"></progress>'+
      '<div id="scanlabel" class="small mt">'+count(list.length,'个文件','files')+'</div>',
      btn('cancel-scan',t('取消分析','Cancel'),'close','btn'));
    const progress=p=>{
      if(job!==j||j.stopped)return;
      $('scanbar').value=p.total?p.done/p.total:0;
      $('scanlabel').textContent=p.i+' / '+p.n+' · '+fmtSize(p.done)+' / '+fmtSize(p.total);
    };
    function fail(){
      if(job!==j)return;
      cancelScan();form.message=t('读取未完成，原对比已保留。请确认文件权限，或缩小选择范围再试。','Import failed. Previous comparison kept. Check file access or try a smaller batch.');importView();
    }
    function finish(d){
      if(job!==j||j.stopped)return;
      cancelScan();
      const counts={};for(const ev of d.events)counts[ev.slot]=(counts[ev.slot]||0)+1;
      if(!d.events.length||!auto&&(!counts.A||!counts.B||form.C.length&&!counts.C)){
        const no=auto?'':(['A','B','C'].filter(k=>form[k].length&&!counts[k]).join(', ')+' · ');
        form.message=no+t('未找到有效的终端结果。请检查是否有配对的 Bash / PowerShell / exec_command 调用，以及不同组是否用了相同文件。','No valid shell results. Check for paired Bash, PowerShell or exec_command calls and avoid importing the same file on both sides.')+
          t(' 未配对 ',' Missing ')+d.stats.unpaired+t('，重复 ', ', duplicates ')+d.stats.duplicate+t('，坏行 ', ', invalid ')+d.stats.malformed+t('，超长 ', ', oversized ')+d.stats.oversize+t('，读取失败 ', ', failed ')+d.stats.failedFiles+'.';
        importView();return;
      }
      const old=config, retest=form.retest&&counts.C;
      const compatible=['cc','cx'].find(src=>auto?d.events.some(v=>v.src===src):
        d.events.some(v=>v.slot===(retest?'B':'A')&&v.src===src)&&d.events.some(v=>v.slot===(retest?'C':'B')&&v.src===src));
      if(!compatible){
        form.message=t('两组没有共同的客户端。请为每组都选择 Claude Code，或都选择 Codex。','No common provider. Choose the same client on both sides.');importView();return;
      }
      const preserved=!!inputs.length&&old.src&&d.events.some(v=>v.src===old.src)&&
        (auto||['A','B',...(retest?['C']:[])].every(k=>d.events.some(v=>v.slot===k&&v.src===old.src)));
      acceptance=null;inputs=list;data=d;example='';config={src:preserved?old.src:compatible,basis:'session',left:retest?'B':'A',right:retest?'C':'B'};
      filters=false;resetRows();dismiss();render();status(count(d.events.length,'条终端结果已导入','shell results imported'));
    }
    const fallback=()=>{
      if(job!==j||j.stopped||j.fallback)return;
      j.fallback=true;j.worker?.terminate();
      scanLocal(list,progress,()=>j.stopped).then(finish).catch(fail);
    };
    try{
      const blob=new Blob([$('probe').textContent,'\n',$('reader').textContent,'\n',$('worker').textContent],{type:'text/javascript'});
      j.url=URL.createObjectURL(blob);j.worker=new Worker(j.url);
      j.worker.onmessage=({data:m})=>{if(m.progress)progress(m.progress);else if(m.data)finish(m.data);else fail()};
      j.worker.onerror=evt=>{evt.preventDefault();fallback()};
      j.worker.postMessage(list);
    }catch{fallback()}
  }
  function compareRetest(recovery=false){
    dismiss();
    if(!run.selection.slots.includes('C'))return startImport(true);
    config.left=recovery?'A':'B';config.right='C';resetRows();render();
  }
  function changeSelection(k,v){
    if(k==='provider'){config={src:v,basis:config.basis};filters=false}
    else if(k==='left'||k==='right'){
      const other=k==='left'?'right':'left';
      if(config[other]===v)config[other]=config[k];
      config[k]=v;
    }else {
      config[k]=v;
      if(config.mode==='time'&&!config.userCutoff)delete config.pivot;
    }
    resetRows();render();
  }
  document.addEventListener('change',evt=>{
    const el=evt.target,v=el.value,k=el.id;
    if(el.dataset.group)return addFiles(el.dataset.group,Array.from(el.files));
    if(k==='sample')return loadExample(v);
    if(k==='family'){family=v;page=0;refreshTable();return}
    if(['model','project','surface','role','provider','left','right'].includes(k))changeSelection(k,v);
  });
  document.addEventListener('click',evt=>{
    const b=evt.target.closest('button[data-do]');if(!b||b.disabled)return;
    const v=b.dataset.value;
    switch(b.dataset.do){
      case 'lang':en=!en;render();break;
      case 'privacy':privacy();break;
      case 'help':help();break;
      case 'method':method();break;
      case 'probe':probeDialog(v||'sh');break;
      case 'probe-os':probeDialog(v);break;
      case 'probe-file':saveProbe();break;
      case 'gap-map':gapMap();break;
      case 'probe-demo':dismiss();loadExample('probe');break;
      case 'quality':quality();break;
      case 'close':dismiss();break;
      case 'demo':loadExample('rise');break;
      case 'basis':changeSelection('basis',v);break;
      case 'swap': [config.left,config.right]=[config.right,config.left];resetRows();render();break;
      case 'filter':filters=!filters;render();break;
      case 'reset-filter':config={src:config.src,basis:config.basis};resetRows();render();break;
      case 'bar':family=family===v?'*':v;match='all';page=0;refreshTable();break;
      case 'match':match=v;page=0;refreshTable();break;
      case 'allrows':resetRows();refreshTable();break;
      case 'sort':order=v;page=0;refreshTable();break;
      case 'page':page+=Number(v);refreshTable();break;
      case 'jump':$('details')?.scrollIntoView({block:'nearest'});break;
      case 'row':inspect(v);break;
      case 'reveal':reveal(+v,b);break;
      case 'plan':plan(v);break;
      case 'retest':compareRetest(false);break;
      case 'recover':compareRetest(true);break;
      case 'add-c':startImport(true);break;
      case 'export':exportDialog();break;
      case 'export-kind':exportDialog(v);break;
      case 'acceptance':acceptanceDialog();break;
      case 'apply-acceptance':setAcceptance();break;
      case 'clear-acceptance':setAcceptance(true);break;
      case 'save':save(v);break;
      case 'copy':copy(copyText);break;
      case 'copy-path':copy(v);break;
      case 'pivot':pivotDialog();break;
      case 'by-version':config.mode='version';delete config.left;delete config.right;delete config.pivot;resetRows();render();break;
      case 'apply-pivot':{
        const p=Date.parse($('pivot').value+'Z');
        if(!Number.isFinite(p)||p<=run.selection.earliest||p>run.selection.latest){status(t('请选取日志范围内的分界点，两侧都需要结果。','Pick an instant with results on both sides.'));break}
        config.mode='time';config.pivot=p;config.userCutoff=true;dismiss();resetRows();render();break;
      }
      case 'import':startImport();break;
      case 'show-c':form.showC=true;importView();break;
      case 'mode':form.mode=v;form.message='';importView();break;
      case 'clear-form':form={mode:form.mode,auto:[],A:[],B:[],C:[],showC:false,message:'',retest:false};importView();break;
      case 'filepick':$('pick-'+v).click();break;
      case 'dirpick':$('dir-'+v).click();break;
      case 'remove-files':form[v]=[];form.message='';importView();break;
      case 'scan':startScan();break;
      case 'cancel-scan':cancelScan();importView();break;
      case 'clear':acceptance=null;inputs=[];example='';data=Reader.createCollector().data();config={};filters=false;resetRows();dismiss();render();break;
    }
  });
  for(const type of ['mouseover','focusin'])document.addEventListener(type,evt=>{
    const b=evt.target.closest?.('.bar-row');
    if(b&&$('chartinfo'))$('chartinfo').innerHTML=chartInfo(b.dataset.value);
  });
  document.addEventListener('mouseout',evt=>{
    if(evt.target.closest?.('.bar-row')&&$('chartinfo')&&!evt.relatedTarget?.closest?.('.bar-row'))$('chartinfo').innerHTML=chartInfo(family);
  });
  for(const type of ['dragenter','dragover','dragleave','drop'])document.addEventListener(type,evt=>{
    const d=evt.target.closest?.('[data-drop]');
    if(type==='drop'||type==='dragover')evt.preventDefault();
    if(d){
      if(type==='dragenter'||type==='dragover')d.classList.add('active');else d.classList.remove('active');
      if(type==='drop')addFiles(d.dataset.drop,Array.from(evt.dataTransfer.files));
    }else if(type==='drop'&&!$('modal').open){
      startImport();form.mode='auto';form.auto=[];addFiles('auto',Array.from(evt.dataTransfer.files));
    }
  });
  $('modal').addEventListener('cancel',evt=>{evt.preventDefault();dismiss()});
  $('modal').addEventListener('click',evt=>{
    if(evt.target!==$('modal'))return;
    const b=evt.target.getBoundingClientRect();
    if(evt.clientX<b.left||evt.clientX>b.right||evt.clientY<b.top||evt.clientY>b.bottom)dismiss();
  });
  render();
})();

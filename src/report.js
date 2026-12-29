/* Presentation helpers accept only redacted summaries. No log text is interpolated. */
'use strict';
(function(root){
  const families={
    test:['测试','Tests'],diff:['Git 变更','Git changes'],logs:['日志','Logs'],search:['代码搜索','Search'],
    read:['读取文件','File reads'],build:['构建与检查','Build & lint'],list:['目录列表','File lists'],data:['数据查询','Queries'],other:['其他命令','Other']
  };
  const advices={
    test:['先显示失败用例、首个错误和摘要。成功时只给总数。保留完整测试结果供按需查看，不要截掉退出码。','Show failing tests, the first error and the summary. On success, return counts. Keep the full log available and preserve exit status.'],
    diff:['先看变更统计，再按文件查看相关差异。不要重复输出整个补丁。提交前仍需检查完整变更。','Start with a diff summary, then inspect changes per file. Avoid repeating a full patch. Review the complete diff before committing.'],
    logs:['限定时间和服务范围，先查看有关联的日志段。如缺少上下文，按需扩展并保留完整错误链。','Limit logs to the service and time range. Expand the relevant section on demand, keeping the entire error chain.'],
    search:['先限定目录、文件类型和关键词，再查看匹配行附近的内容。标明未显示的结果，避免误判没有匹配。','Limit search scope by folder, file type and term. Inspect the surrounding lines only where needed and flag omitted hits.'],
    read:['优先读取符号或指定行段。已经读取且未变化的文件只引用位置，需要复核时再完整读取。','Read the symbol or relevant line range first. Refer back to unchanged files and fetch the full text when needed.'],
    build:['保留失败阶段、首个诊断和退出码。成功构建只回传摘要，完整日志留作复核。','Preserve the failing stage, first diagnostic and exit code. Summarize successful builds and retain full logs for review.'],
    list:['列目录时先限制深度，排除依赖和产物目录。说明排除了哪些内容，必要时再展开。','Limit directory depth and skip dependencies and artifacts first. Name the exclusions and expand when necessary.'],
    data:['查询时先选择任务所需字段与行数，标明分页或截断。不要丢掉错误信息。','Start with just the fields and rows the task needs. Mark pagination or truncation. Preserve errors.'],
    other:['先检查增长最大的命令，确认是否反复输出同一内容。只缩短可恢复的冗长部分，保留诊断和退出状态。','Inspect the largest change for repeated output. Only shorten recoverable text and preserve diagnostics and exit status.']
  };
  const warnings={
    outcome_zero:['至少一组没有任务通过验收。不能把更短的输出视为改进。','At least one group passed no tasks. Shorter output is not evidence of an improvement.'],
    outcome_lower:['B 组的任务通过率更低。先排查失败原因。','Fewer tasks passed proportionally in B. Investigate failures first.'],
    outcome_partial:['包含未通过的任务。请单独复核成功样本与失败样本。','Some tasks failed. Review passing and failing runs separately.'],
    outcome_unequal:['两侧手填的尝试总数不同，请确认任务组成可比。','The two manual task totals differ. Confirm that the task mix is comparable.'],
    noSplit:['没有两个可分开的时间点或版本。已将可用结果列入 B，手动分组后可比较。','No distinct times or versions. Valid results are in B. Use manual groups to compare.'],
    session:['部分记录缺少会话 ID，以文件边界代替。跨文件去重可能不完整。','Missing session IDs use file boundaries. Duplicate exports may be overcounted.'],
    caps:['相同命令的 max_output_tokens 设置不同，请先核对输出上限。','Identical commands have different max_output_tokens settings. Check output caps first.'],
    running:['有命令返回时仍在运行。未合并后续 write_stdin 输出，首段可能不完整。','Some commands were still running. Later write_stdin results are excluded. The initial text may be partial.'],
    shortened:['检测到截断或外存提示。请核对日志，短文本可能只是预览。','A truncation or persisted-output marker was found. Short text may be a preview. Check the source.'],
    lowChars:['相同命令覆盖了多数调用，但有一侧覆盖的字符少于一半。先检查未配对的大输出。','Matched calls cover less than half of the text on one side. Check large unmatched outputs.'],
    probeBase:['固定样本在 A 组已有缺失或报错，不能把 A 当作完整基准。','Control A already has missing rows, duplicates or failures. It is not a complete baseline.'],
    probeLoss:['B 组固定样本有缺行、重复或错误，先核对完整性。','Group B has missing, duplicated or failed probe rows. Verify integrity first.'],
    probePartial:['有固定样本命令未识别或未运行。请检查三条命令都按原样执行。','Some probe commands were absent. Check that all three ran exactly as written.'],
    single:['仅一组有结果，不能判断变化。','Only one group has results. No change can be inferred.'],
    none:['没有严格匹配的命令。只能描述任务组合的变化。','No exact matches. Only the change in work mix is observable.'],
    thin:['相同命令覆盖不足或会话数偏少，结论只适合定位线索。','Sparse matches or too few sessions. Treat the result as a lead.'],
    overlapSession:['存在横跨两组的会话。按会话统计时，每组只计算该组内的片段。','Some sessions cross groups. Each side counts only its own portion of a session.'],
    model:['模型不同或混用。可用筛选器锁定同一模型。','Different or mixed models. Filter to one model to compare like with like.'],
    surface:['运行端不同或混用。请排除终端与编辑器的差异。','Different or mixed clients. Control for editor versus terminal.'],
    project:['工作目录不同或混用，建议限定同一项目。','Mixed working directories. Filter to one project.'],
    mixed:['含子代理。父子会话里的重复上下文可能影响结果。','Subagents included. Replayed parent context may affect the comparison.'],
    approx:['部分记录没有明确的步骤 ID，使用本地记录边界估算步骤。','Missing step IDs. Some steps use local record boundaries.'],
    duplicate:['两组中存在重复调用。按导入顺序仅保留第一次。','Calls overlap across groups. Only the first imported copy was counted.'],
    data:['有不完整、不可读或未配对的记录，详见扫描明细。','Some records were partial, unreadable or unpaired. Check scan details.'],
    meta:['缺少项目或模型的记录只进入汇总，不参与严格匹配。','Rows missing a project or model enter totals only, never exact matches.'],
    time:['没有时间戳的记录已从时间对比中排除。','Time comparison omits records without timestamps.'],
    repeat:['短时间内重复执行的占比上升。检查是否因输出截断而重跑。','Quick repeats rose. Check whether missing output caused reruns.']
  };
  const scanLabels={
    files:['文件','Files'],syntheticFiles:['含合成样本的文件','Files with synthetic data'],failedFiles:['读取失败','Unreadable files'],emptyFiles:['未找到可用结果的文件','Files without usable results'],
    lines:['日志行','Lines'],malformed:['无效 JSON / UTF-8','Invalid JSON / UTF-8'],oversize:['超过 16 MiB 的行','Lines over 16 MiB'],
    unreadable:['没有文本的结果','Non-text results'],duplicate:['重复调用或事件','Duplicate calls or records'],overlap:['其中跨组重复','Duplicates across sides'],
    ignoredTools:['非终端工具','Non-shell calls'],missingCommand:['缺少命令或调用 ID','Missing command or ID'],
    unpaired:['找不到对应结果的命令','Calls missing results'],ambiguous:['调用 ID 冲突','Ambiguous call IDs'],partial:['仅取文字的混合输出','Mixed outputs, text only'],
    unrecognized:['无法识别的文件','Unknown files'],missingMeta:['项目或模型缺失','Missing project or model'],missingTime:['时间戳缺失','Missing timestamps'],missingSession:['会话 ID 缺失','Missing session IDs']
  };
  const word=(v,en=false)=>v[en?1:0];
  const family=(id,en=false)=>word(families[id]||families.other,en);
  const advice=(id,en=false)=>word(advices[id]||advices.other,en);
  const num=(v,d=0)=>v===null||v===undefined||!Number.isFinite(v)?'—':v.toLocaleString('en-US',{maximumFractionDigits:d});
  const pc=(v,d=1)=>v==null||!Number.isFinite(v)?'—':num(v*100,d)+'%';
  const signed=(v,d=0)=>v==null?'—':(v>0?'+':'')+num(v,d);
  const delta=v=>v==null?'—':(v>0?'+':'')+pc(v);
  const agent=v=>v==='cc'?'Claude Code':'Codex';
  function unit(provider,basis,en=false){
    if(basis==='step')return provider==='cc'?word(['模型回复','active reply'],en):word(['用户轮次','active turn'],en);
    return word(['会话','active session'],en);
  }
  const partName=(k,en=false)=>word({
    size:['同一命令返回量','Output size'],rate:['同一命令执行频次','Frequency'],mix:['未配对命令','Unmatched mix']
  }[k],en);
  function verdict(r,en=false){
    const t=(a,b)=>en?b:a;
    if(r.outcomes?.state==='zero')return t('至少一组没有通过的任务','At least one side passed no tasks');
    if(r.outcomes?.state==='lower')return t('任务通过率下降','Task pass rate fell');
    if(r.probe?.badB)return t('固定样本的输出不完整','The control output is incomplete');
    if(!r.both)return t('还需要另一组日志','Add a second group');
    if(r.match.level==='none')return t('先补充相同命令','No overlapping commands');
    if(r.match.level==='thin')return t('可比样本偏少','Sparse overlap');
    if(Math.abs(r.frac||0)<.01 && r.delta===0)return t('两组平均输出持平','Average output is unchanged');
    if(r.frac!==null&&Math.abs(r.frac)<.05)return t('两组平均输出接近','Similar average output');
    if(r.top==='mix')return t('差异主要来自未配对命令','Unmatched calls dominate');
    if(r.top==='rate')return r.delta>0?t('相同命令执行得更频繁','More calls per unit'):t('相同命令执行次数减少','Fewer calls per unit');
    return r.delta>0?t('相同命令返回了更多文字','The same commands return more text'):t('相同命令返回了更少文字','The same commands return less text');
  }
  const reasonLabel=(id,en=false)=>word({
    matched:['严格匹配','Exact match'],missing:['本侧缺项目或模型','Missing project or model'],
    context:['命令相同，运行条件不同或不全','Same text, different or missing context'],
    different:['另一侧未见相同命令与工具','No matching tool and command text']
  }[id]||['未配对','Unmatched'],en);
  function priorityFamily(r) {
    return (r.both&&r.delta>0?r.families.find(v=>v.delta>0):null)||r.families[0];
  }
  function recommendation(r,en=false){
    const t=(a,b)=>en?b:a;
    const f=priorityFamily(r);
    if(r.outcomes&&r.outcomes.state!=='passed')return word(warnings['outcome_'+r.outcomes.state],en);
    if(r.probe?.badB)return t('检查退出状态、文件内容和截断提示。行数无法对上时，不能把更短的输出视为优化。','Check exit status, the input file and truncation messages. Missing rows invalidate a claim of savings.');
    if(!r.both)return t('选择两个不同的时间段、版本或文件组，最好各含至少 3 个会话。','Choose two versions, times or file groups, ideally with at least 3 sessions each.');
    if(r.probe?.badA)return t('先确认哪个环境下保留了全部已知行，再用完整的一组作为基准。','Use a run with all expected rows as baseline before estimating any change.');
    if(r.match.changedCaps)return t('相同命令使用了不同的输出上限。先统一 max_output_tokens，复测后再做判断。','Keep max_output_tokens constant and retest before interpreting the difference.');
    if(r.a.running||r.b.running)return t('先核对仍在运行的进程。后续读取没有计入总量，建议用能一次返回的短任务复测。','Review still-running processes. Later reads are excluded. Retest with a short command that finishes in one call.');
    if(r.a.shortened||r.b.shortened)return t('检查被截断或另存的结果。用固定样本验证内容是否保留。','Review previews or stored output. Verify completeness with the control fixture.');
    if(!r.match.matches&&(r.match.unmatched.context.a||r.match.unmatched.context.b))return t('两侧有相同命令，但运行条件不匹配。核对模型、目录、角色和 workdir 后再测。','Command text overlaps. Check the model, folder, role and explicit workdir before retesting.');
    if(r.match.level!=='usable')return t('在同一目录下固定模型与任务，各采集至少 3 个会话，保留 3 条以上完全相同的命令。','Keep the folder, model and task fixed. Collect 3+ sessions per side with at least 3 identical commands.');
    if(r.delta===0&&r.b.perStep>r.a.perStep)return t('每个步骤执行了更多命令，但会话总量没变。检查批处理，先别调低输出上限。','More calls per step, same total per session. Check batching before lowering caps.');
    if(r.frac!==null&&Math.abs(r.frac)<.05)return t('整体差异小。复核尾部大输出和错误标记，暂时保持原配置。','The overall difference is small. Check large outliers and errors before changing settings.');
    if(r.delta<0)return t('先确认任务通过、错误没有增加、无需更多重跑，再保留改动。','Keep the change only if tasks still pass and errors and reruns stay under control.');
    if(r.top==='rate')return t('先排查短时间重跑和失败后的重复尝试，确认是否缺了必要的返回信息。','Check quick repeats after failures and whether the agent lost information it needed.');
    if(r.top==='mix')return t('两侧命令组合发生变化。固定任务后再测，不能据此归因于版本升级。','The workload changed. Retest the same task before blaming the version.');
    return advice(f?.family,en);
  }
  const formatCounts=o=>o.passed+'/'+o.total;
  function outcomeText(o,en=false){
    if(!o)return word(['未手动记录任务结果','Task acceptance not provided'],en);
    const label=word(['任务验收（手填）','Task acceptance (manual)'],en);
    return label+' · A '+formatCounts(o.a)+' → B '+formatCounts(o.b);
  }
  function issueSummary(run,example=false,en=false){
    const t=(a,b)=>en?b:a,p=root.EchoCompare.cleanReport(run,example),r=run.result;
    const u=unit(p.provider,p.basis,en);
    const out=['## '+agent(p.provider)+' · '+t('终端返回量核对','Shell result comparison')];
    if(p.example)out.push('> '+t('合成示例，请勿作为真实故障提交。','Synthetic example. Do not file as a real incident.'));
    const side=(k,v,g)=>'- '+k+' ('+(g||'—')+') · '+(v.versions.join(', ')||'—')+' · '+(v.modelSet.join(', ')||'—')+' · '+(v.surfaceSet.join(', ')||'—')+' · '+v.sessions+t(' 个活跃会话，',' sessions, ')+v.n+t(' 次执行',' calls');
    out.push('',side('A',p.a,p.groups.a),side('B',p.b,p.groups.b),
      '- '+t('字符 / ','Chars per ')+u+' · '+num(p.a.perUnit,1)+' → '+num(p.b.perUnit,1)+' ('+delta(p.relative)+')',
      '- '+t('单次中位数','Median per call')+' · '+num(p.a.median,1)+' → '+num(p.b.median,1)+' · P90 '+num(p.a.p90)+' → '+num(p.b.p90),
      '- '+t('严格配对命令','Exact matches')+' · '+p.matched.matches+' · '+t('调用覆盖率','Call coverage')+' '+pc(p.matched.coverageA)+' / '+pc(p.matched.coverageB),
      '- '+t('日志错误标记','Error flags')+' '+p.a.failed+' → '+p.b.failed+' · '+outcomeText(p.outcomes,en));
    if(r.both)out.push('- '+Object.entries(p.components).map(([k,v])=>partName(k,en)+' '+signed(v,1)).join(' · '));
    if(r.probe.present){
      const show=side=>side.map(x=>x.id+' '+x.complete+'/'+x.n).join(', ')||'—';
      out.push('- '+t('固定样本完整次数','Intact control runs')+' · A '+show(p.probe.a)+' → B '+show(p.probe.b));
    }
    if(p.alerts.length)out.push('',...p.alerts.map(k=>'- '+word(warnings[k],en)));
    out.push('',t('以上仅为本机终端日志中已配对的结果字符数。任务内容、版本和外部环境可能不同，数据不足以判断扣费或因果关系。','These are text lengths of paired local shell results. Tasks, releases and environments may differ. The data cannot establish causation or billing errors.'),
      t('请协助确认返回格式、输出上限或调用分组是否变化。我可以用固定样本复测。','Could you check for changes to output formatting, caps or call batching? I can retest with fixed inputs.'));
    return out.join('\n')+'\n';
  }
  function exportMarkdown(run,example=false,en=false){
    const t=(a,b)=>en?b:a,p=root.EchoCompare.cleanReport(run,example),r=run.result;
    const u=unit(p.provider,p.basis,en);
    const out=['# EchoDiff · '+t('终端输出对比','Shell output comparison')+' · '+agent(p.provider)];
    if(p.example)out.push('',t('> 合成示例。以下数字不代表真实产品版本的表现。','> Synthetic example. These figures do not describe real client releases.'));
    out.push('',t('**观察** ','**Observation** ')+verdict(r,en),t('**下一步** ','**Next step** ')+recommendation(r,en),'',
      t('分组','Grouping')+' · '+p.mode+' · A ← '+(p.groups.a||'—')+' / B ← '+p.groups.b+' / '+t('范围','Scope')+' · '+p.filters.scope+' / '+t('工作目录','Directory')+' · '+p.filters.project,
      t('按含完整终端结果的','Per ')+u+t('计。数值按日志中的 Unicode 字符统计，未折算成 token、金额或订阅额度。','. Recorded Unicode characters, not tokens, money or subscription quota.'),'',
      '| '+t('指标','Measure')+' | A | B |','|---|---:|---:|');
    for(const [label,key,d] of [
      [t('活跃会话','Active sessions'),'sessions'],[t('命令结果','Shell results'),'n'],
      [t('总字符','Total characters'),'chars'],[t('字符 / ','Chars / ')+u,'perUnit',1],
      [t('每次执行平均字符','Characters per result'),'mean',1],[t('中位数','Median'),'median',1],['P90','p90'],
      [t('平均命令数 / 步骤','Calls per active step'),'perStep',2],[t('超过 10,000 字符','Over 10,000 chars'),'big'],
      [t('错误标记','Failure flags'),'failed'],[t('截断或外存提示','Truncation or stored markers'),'shortened'],
      [t('仍在运行提示','Still-running markers'),'running'],[t('3 分钟内重复','Repeats within 3 min'),'repeated'],
      [t('含组合符号','Chained markers'),'chained'],[t('带限量标记','Bounded markers'),'bounded']
    ])out.push('| '+label+' | '+num(p.a[key],d)+' | '+num(p.b[key],d)+' |');
    for(const [label,key] of [[t('版本','Version'),'versions'],[t('模型','Models'),'modelSet'],[t('运行端','Client'),'surfaceSet']])out.push('| '+label+' | '+(p.a[key].join(', ')||'—')+' | '+(p.b[key].join(', ')||'—')+' |');
    if(r.outcomes)out.push('',outcomeText(r.outcomes,en));
    if(r.probe.present){
      out.push('','## '+t('固定样本完整性','Control integrity'),'',
        '| '+t('组','Group')+' | '+t('测试','Case')+' | '+t('完整次数 / 总次数','Intact / runs')+' | '+t('缺少行','Missing')+' | '+t('多余行','Extra')+' |','|---|---|---:|---:|---:|');
      for(const k of ['a','b'])for(const x of r.probe[k])out.push('| '+[k.toUpperCase(),x.id,x.complete+' / '+x.n,x.missing,x.extra].join(' | ')+' |');
      const missing=[];
      for(const k of ['a','b'])for(const x of r.probe[k])for(const g of x.gaps)
        missing.push('- '+k.toUpperCase()+' · '+x.id+' · '+root.EchoProbe.gapText(g)+' · '+g.count+'/'+x.n);
      if(missing.length){
        out.push('',t('缺失行号 · 缺失次数 / 总次数。×4 只计四的倍数行。','Missing rows · affected runs / total. ×4 includes only multiples of four.'),'',...missing.slice(0,15));
        if(missing.length>15)out.push(t('以上仅列前 15 段。完整结果见 JSON。','Only the first 15 ranges are shown. See JSON for all ranges.'));
      }
    }
    if(r.both){
      out.push('','## '+t('变化拆分','Change breakdown'),'',
        t('每','Per ')+u+' · '+signed(r.delta,1)+' ('+delta(r.frac)+')',
        t('相同命令','Matched commands')+' '+r.match.matches+' · '+t('覆盖率','Coverage')+' A '+pc(r.match.coverageA)+' / B '+pc(r.match.coverageB),
        t('相同命令的字符覆盖率','Matched text coverage')+' A '+pc(r.match.charsCoverageA)+' / B '+pc(r.match.charsCoverageB),'');
      for(const [k,x] of Object.entries(r.match.unmatched))if(x.a+x.b)out.push('- '+reasonLabel(k,en)+' · A '+x.a+' / B '+x.b);
      if(r.match.changedCaps)out.push('- '+t('输出上限不同的相同命令','Matching commands with different caps')+' '+r.match.changedCaps);
      for(const [k,v] of Object.entries(r.parts))out.push('- '+partName(k,en)+' '+signed(v,1));
      out.push('',t('相同命令按工作目录、模型、主/子代理身份、工具、命令原文和显式工作目录配对。每项变化拆为均量变化 × 平均频次与频次变化 × 平均量。未配对项仅记净差。','Exact pairs require matching directory, model, role, tool, literal command and explicit workdir. Size and frequency deltas are weighted by the opposite factor’s mean. Unmatched records contribute their net difference.'));
    }
    out.push('','## '+t('按类别 · 字符 / ','By family · chars / ')+u,'','| '+t('类别','Family')+' | A | B | Δ |','|---|---:|---:|---:|');
    for(const v of p.families)out.push('| '+family(v.family,en)+' | '+num(v.a.perUnit,1)+' | '+num(v.b.perUnit,1)+' | '+signed(v.delta,1)+' |');
    out.push('','## '+t('变化最大的命令（最多 10 项）','Largest changes (up to 10)'),'','| ID | '+t('类别','Family')+' | A n | B n | A '+t('均值','mean')+' | B '+t('均值','mean')+' | Δ / '+u+' |','|---|---|---:|---:|---:|---:|---:|');
    for(const v of p.commands.slice(0,10))out.push('| '+[v.id,family(v.family,en),v.a.n,v.b.n,num(v.a.mean,1),num(v.b.mean,1),signed(v.delta,1)].join(' | ')+' |');
    out.push('','## '+t('局限与复测','Limits and replication'),'',
      '- '+t('同一命令也会受仓库内容和任务难度影响。只能观察关联，不能确认升级、计费或模型行为的因果关系。','Repository state and task difficulty may change. Observational data cannot establish a cause or a billing error.'),
      '- '+t('固定同一提交、任务、模型与运行端。每次只改一个选项，同时检查通过率、退出状态和重跑。','Fix the commit, task, model and client. Change one variable at a time. Check pass rate, exit status and repeats.'));
    for(const k of run.alerts)out.push('- '+word(warnings[k],en));
    out.push('','## '+t('扫描明细（全部导入文件）','Scan details (all imports)'),'');
    for(const [k,v] of Object.entries(p.scan))if(v)out.push('- '+word(scanLabels[k],en)+' '+v);
    return out.join('\n')+'\n';
  }
  function exportCSV(run,example=false){
    const {commands,basis,provider,groups,mode,example:demo}=root.EchoCompare.cleanReport(run,example);
    return ['source,provider,basis,id,family,strict_match,a_calls,b_calls,a_chars,b_chars,a_mean,b_mean,a_median,b_median,a_p90,b_p90,a_per_unit,b_per_unit,delta_per_unit,size_effect,frequency_effect,unmatched_effect,mode,source_a,source_b,match_reason,cap_changed,a_shortened,b_shortened,a_running,b_running',
      ...commands.map(c=>[demo?'synthetic':'import',provider,basis,c.id,c.family,Number(c.matched),c.a.n,c.b.n,c.a.chars,c.b.chars,c.a.mean,c.b.mean,c.a.median,c.b.median,c.a.p90,c.b.p90,c.a.perUnit,c.b.perUnit,c.delta,c.size,c.rate,c.mix,mode,groups.a,groups.b,c.reason,Number(c.capChanged),c.a.shortened,c.b.shortened,c.a.running,c.b.running].map(x=>typeof x==='number'?Math.round(x*1000)/1000:x??'').join(','))
    ].join('\r\n')+'\r\n';
  }
  root.EchoReport={formatCounts,outcomeText,issueSummary,family,advice,reasonLabel,priorityFamily,word,warnings,scanLabels,num,pc,signed,delta,agent,unit,partName,verdict,recommendation,exportMarkdown,exportCSV};
  if(typeof module!=='undefined')module.exports=root.EchoReport;
})(globalThis);

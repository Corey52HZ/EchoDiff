/* EchoDiff — local, inert transcript reader. Shared by the browser worker and Node. */
'use strict';
(function (root) {
  const Probe=root.EchoProbe||(typeof require==='function'?require('./probe.js'):null);
  const MAX_LINE = 16 * 1024 * 1024;
  const nil = v => v === undefined || v === null;
  const str = v => typeof v === 'string' ? v : '';
  const record = v => v && typeof v === 'object' && !Array.isArray(v);
  const key = (...parts) => JSON.stringify(parts);
  const isChild = p => p.isSidechain === true || !!p.agentId || !!p.isSubagent;
  const familyKeys = ['test','diff','logs','search','read','build','list','data','other'];
  const compact = x => str(x).trim();
  const cleanVersion = x => /^v?\d{1,5}\.\d{1,5}(?:\.\d{1,6})?(?:[-.](?:alpha|beta|rc)[.\d-]{0,12})?$/i.test(compact(x)) ? compact(x).replace(/^v/i,'') : '?';
  const projectPath = s => compact(s).replace(/\\/g,'/').replace(/\/+$/,'') || (s==='/'?'/':'');
  function points(s) {
    let n=0;
    for (let i=0;i<s.length;i++,n++) {
      let c=s.charCodeAt(i);
      if (c>=0xd800 && c<0xdc00 && i+1<s.length && (s.charCodeAt(i+1)&0xfc00)===0xdc00) i++;
    }
    return n;
  }
  function modelLabel(value, id) {
    const s=compact(value).toLowerCase();
    if (!s) return '?';
    // No untrusted identifiers are echoed. Only known model name shapes survive.
    if (/^(?:claude-(?:sonnet|opus|haiku|fable)(?:-\d{1,8}){1,4}|gpt-\d{1,2}(?:\.\d{1,2})?(?:-(?:codex|mini|pro|astra|sol|terra|nano|max|high|low)){0,3}|o[1-9](?:-mini)?)$/.test(s)) return s;
    return 'M'+String(id).padStart(2,'0');
  }
  function surface(s) {
    if (/vscode/i.test(str(s))) return 'VS Code';
    if (/desktop|claude[-_]?ai|chatgpt/i.test(str(s))) return 'Desktop';
    if (/^(?:claude-)?(?:cli|tty|codex_cli_rs|terminal|tui|exec)$/i.test(str(s))) return 'CLI';
    if (/sdk/i.test(str(s))) return 'SDK';
    return '?';
  }
  // Intentionally a rough taxonomy, never a shell parser or evaluator.
  function classify(command) {
    let s = command.slice(0,32768).toLowerCase();
    const chained = /&&|\|\||;|\n\s*\S/.test(s);
    const bounded = /(?:^|[\s|;])(head|tail|select-object|select-string)(?:\s|$)|--(?:max-count|stat|shortstat|name-only|quiet|oneline|brief|quiet|files-with-matches)\b|-(?:totalcount|first|last)\s+\d|\b(?:rg|grep)\s+-m\s*\d/.test(s);
    s=s.replace(/^\s*(?:cd|set-location)\s+[^;&\n]+(?:&&|;)\s*/,'');
    let family='other';
    if (/(?:^|[\s/\\;&|"'])(?:pytest|jest|vitest|mocha|playwright|rspec|ctest|phpunit|xcodebuild test|unittest)(?:[.\s]|$)|\b(?:(?:npm|pnpm|yarn|bun)(?: run)?|go|cargo|dotnet|make|swift|gradle)\s+(?:test|check)(?:\b|:)|\bnode\s+--test\b/.test(s)) family='test';
    else if (/\bgit\s+(?:-[^\s]+\s+[^\s]+\s+)*(diff|show|status|log|blame)\b|(?:^|\s)diff\s/.test(s)) family='diff';
    else if (/\b(?:kubectl\s+logs|docker(?: compose)?\s+logs|journalctl|tail|systemctl\s+status|dmesg)\b/.test(s)) family='logs';
    else if (/(?:^|[\s/\\;&|])(rg|grep|egrep|ag|select-string|ack|git grep|findstr)\s/.test(s)) family='search';
    else if (/(?:^|[\s/\\;&|])(cat|sed|bat|awk|head|less|more|nl|get-content|wc|cut|type)\s/.test(s)) family='read';
    else if (/\b(?:tsc|vite|eslint|make|ninja|cmake|gradle|mvn|xcodebuild|gcc|clang|webpack|golangci-lint|tslint|ruff|mypy)\b|\b(?:go|npm|yarn|pnpm|bun|cargo|dotnet)(?: run)? (?:build|lint|install)\b/.test(s)) family='build';
    else if (/(?:^|[\s/\\;&|])(ls|dir|find|tree|du|fd|get-childitem|git ls-files)(?:\s|$)/.test(s)) family='list';
    else if (/(?:^|[\s/\\;&|])(curl|wget|http|jq|sqlite3|psql|gh|mysql)(?:\s|$)/.test(s)) family='data';
    return {family,chained,bounded};
  }
  function asCommand(tool,input) {
    if (!/^(bash|powershell|pwsh|exec_command|shell|shell_command|local_shell|shellcommand|run_shell_command|terminal)$/i.test(str(tool))) return null;
    let obj=input;
    if (typeof obj==='string') {
      try { obj=JSON.parse(obj); } catch { return null; }
    }
    if (record(obj?.action)) obj=obj.action;
    if (!record(obj)) return null;
    const raw=obj.command ?? obj.cmd ?? obj.script;
    const command=Array.isArray(raw) && raw.every(s=>typeof s==='string')?raw.join(' '):str(raw);
    if (!command.trim()) return null;
    return {command, exact:JSON.stringify(raw), workdir:projectPath(obj.workdir||obj.cwd), tool:tool.toLowerCase(),
      outputCap:Number.isSafeInteger(obj.max_output_tokens)&&obj.max_output_tokens>=0?obj.max_output_tokens:null};
  }
  function commandAt(obj,index) {
    if (obj?.type==='assistant') {
      let t=obj.message?.content?.[index];
      return asCommand(t?.name,t?.input)?.command||'';
    }
    let p=obj?.payload||{};
    return asCommand(p.name||(p.type==='local_shell_call'?'local_shell':''),p.arguments??p.input??p.action)?.command||'';
  }
  // Count only actual recorded textual content, excluding images, binary data and tool metadata.
  function measure(value) {
    let chars=0, pieces=0, nontext=false,markers=null,shortened=false,running=false;
    const add=v=>{
      if (typeof v==='string') {
        chars+=points(v);pieces++;markers=Probe.collect(v,markers);
        // These are visible log markers, never proof of the cause or size of missing text.
        const edges=v.length<=4096?v:v.slice(0,2048)+'\n'+v.slice(-2048);
        if(/<persisted-output>|\[(?:output )?truncated\]|(?:^|\n)\s*(?:warning: )?(?:output (?:has been )?truncated|truncated output)\b|\b(?:tokens?|lines?) truncated\b|\btruncated \d+ (?:tokens?|lines?)\b|… \+\d+ lines \(ctrl\+o/i.test(edges))shortened=true;
        if(/(?:^|\n)Process running with session ID \d+\b/.test(v.slice(0,512)))running=true;
      }
      else if (record(v) && typeof v.text==='string' && (!v.type || ['text','output_text','input_text'].includes(v.type))) add(v.text);
      else nontext=true;
    };
    if (record(value)) value=value.content_items??value.content??value;
    if(Array.isArray(value)) {
      if(!value.length) pieces++;
      for(const v of value)add(v);
    } else add(value);
    return {chars, nontext, readable:pieces>0,markers,shortened,running};
  }
  function createCollector() {
    const events=[], files=[], interned=new Map(), processed=new Map();
    const stats={files:0,syntheticFiles:0,failedFiles:0,emptyFiles:0,lines:0,malformed:0,oversize:0,unreadable:0,duplicate:0,overlap:0,
      ignoredTools:0,missingCommand:0,unpaired:0,ambiguous:0,partial:0,unrecognized:0,missingMeta:0,missingTime:0,missingSession:0};
    let serial=0;
    function code(domain,raw) {
      let map=interned.get(domain); if(!map) interned.set(domain,map=new Map());
      if(!map.has(raw))map.set(raw,++serial);
      return map.get(raw);
    }
    function begin(fileId,slot='auto',agentFile=false) {
      stats.files++;
      let meta={},turn={},cxSeq=0;
      const calls=new Map(), results=new Map(), seenCalls=new Set(),seenResults=new Set();
      const file={id:fileId,slot,events:0,lines:0,valid:0};files.push(file);
      const see = (m,k,v)=>{if(!m.has(k))m.set(k,[]);m.get(k).push(v)};
      function onCall(src,session,id,step,tool,input,info,location) {
        if(!str(id)) { stats.missingCommand++;return; }
        const idkey=key(src,session,id,step);
        if(seenCalls.has(idkey)){ stats.duplicate++;return; }
        seenCalls.add(idkey);
        const c=asCommand(tool,input);
        if(!c){
          if(/^(?:bash|powershell|exec_command|shell|shell_command|local_shell|pwsh)$/i.test(str(tool))) stats.missingCommand++;
          else stats.ignoredTools++;
          return;
        }
        const project=projectPath(info.cwd);
        const model=compact(info.model);
        const mod=code('model',model);
        const proj=project?code('project',project):0;
        const time=typeof info.timestamp==='string'?Date.parse(info.timestamp):NaN;
        const literal=code('literal',key(src,c.tool,c.exact));
        const command=code('command',key(proj,mod,info.child,c.workdir,literal));
        const s=code('session',key(src,session,info.child));
        see(calls,key(src,session,id),{
          uid: key(src,session,id,src==='cx'?'':step),
          src,slot,file:fileId, ...location, version:cleanVersion(info.version),surface:surface(info.surface),
          model:modelLabel(model,mod), modelKey:mod,project:proj,child:!!info.child,command,literal,outputCap:c.outputCap,missingSession:!!info.missingSession, session:s,
          step:code('step',key(s,step)), explicitStep:!!info.explicitStep,
          time:Number.isFinite(time)?time:null,probeId:Probe.identify(c.command),...classify(c.command)
        });
      }
      function onResult(src,session,id,value,failed,unique) {
        if (!str(id))return;
        const k=key(src,session,id);
        if(unique) {
          const u=key(k,unique);
          if(seenResults.has(u)) {stats.duplicate++;return}
          seenResults.add(u);
        }
        see(results,k,{...measure(value),failed});
      }
      function read(line,pos={}) {
        file.lines++; stats.lines++;
        if (line===null) {stats.oversize++;return}
        if (!line.trim())return;
        let a;try {a=JSON.parse(line)}catch {stats.malformed++;return}
        if (!record(a)) {stats.malformed++;return}
        if(a.echoDiffSynthetic===1&&!file.example){file.example=true;stats.syntheticFiles++}
        const loc={line:file.lines,offset:pos.offset??0,bytes:pos.bytes??0,index:0};
        if ((a.type==='assistant'||a.type==='user') && record(a.message)) {
          file.valid++;
          const sid=str(a.sessionId)||'file:'+fileId;
          const child=isChild(a)||agentFile;
          const session=key(sid,child?str(a.agentId)||'side':'main');
          const m=a.message;
          if(!Array.isArray(m.content))return;
          for(let i=0;i<m.content.length;i++) {
            const c=m.content[i];
            if(!record(c))continue;
            if(c.type==='tool_use'&&a.type==='assistant'){
              const step=str(m.id)||str(a.requestId)||str(a.uuid)||('line:'+file.lines);
              onCall('cc',session,c.id,step,c.name,c.input,{
                model:m.model, cwd:a.cwd, timestamp:a.timestamp,version:a.version,child,
                surface:a.entrypoint,missingSession:!str(a.sessionId),explicitStep:!!(m.id||a.requestId)
              },{...loc,index:i});
            }else if(c.type==='tool_result'&&a.type==='user'){
              onResult('cc',session,c.tool_use_id,c.content,c.is_error===true,str(a.uuid)||null);
            }
          }
          return;
        }
        const p=a.payload;
        if(!record(p))return;
        if(a.type==='session_meta') { file.valid++;meta={id:str(p.id),cwd:p.cwd,version:p.cli_version,
          model:p.model,surface:p.originator||p.source,child:!!p.source?.subagent||!!p.source?.sub_agent||!!p.parent_thread_id||p.source==='subagent'};turn={};return }
        if(a.type==='turn_context'){
          file.valid++;turn={id:str(p.turn_id),model:p.model||meta.model,cwd:p.cwd||meta.cwd};
          cxSeq++;return;
        }
        if(a.type==='event_msg'&&p.type==='task_started') {
          turn={id:str(p.turn_id),model:p.model||turn.model||meta.model,cwd:turn.cwd||meta.cwd};
          cxSeq++;return;
        }
        if(a.type!=='response_item')return;
        file.valid++;
        const session=meta.id||'file:'+fileId;
        if(['function_call','custom_tool_call','local_shell_call'].includes(p.type)) {
          const step=turn.id||(cxSeq?'turn:'+cxSeq:str(p.call_id)||'line:'+file.lines);
          onCall('cx',session,p.call_id||p.id,step,p.name||(p.type==='local_shell_call'?'local_shell':''),
            p.arguments??p.input??p.action,{
              timestamp:a.timestamp,model:turn.model||meta.model,cwd:turn.cwd||meta.cwd,version:meta.version,
              surface:meta.surface,missingSession:!meta.id,child:!!meta.child||agentFile,explicitStep:!!turn.id
            },loc);
        } else if(p.type==='function_call_output'||p.type==='custom_tool_call_output'||p.type==='local_shell_call_output') {
          const failed=p.success===false || (typeof p.output==='string' && /(?:^|\n)Process exited with code [1-9]\d*(?:\r?\n|$)/.test(p.output.slice(0,500)));
          onResult('cx',session,p.call_id||p.id,p.output,failed,str(p.id)||null);
        }
      }
      function finish(error=false) {
        if(error){stats.failedFiles++;file.error=true;return}
        if(!file.valid)stats.unrecognized++;
        for (const [k,pending] of calls) {
          const r=results.get(k)||[];
          if(!r.length){stats.unpaired+=pending.length;continue}
          if (pending.length!==1 || r.length!==1) {stats.ambiguous+=pending.length;continue}
          let call=pending[0], result=r[0];
          if(processed.has(call.uid)) {stats.duplicate++; if (processed.get(call.uid)!==slot) stats.overlap++; continue}
          if(!result.readable) {stats.unreadable++; continue}
          if(result.nontext)stats.partial++;
          processed.set(call.uid,slot);
          if(!call.project||call.model==='?')stats.missingMeta++;
          if(call.time===null)stats.missingTime++;
          if(call.missingSession)stats.missingSession++;
          delete call.uid;
          const probe=Probe.check(call.probeId,result.markers);
          delete call.probeId;
          events.push({...call,probe,chars:result.chars,failed:result.failed,partial:result.nontext,shortened:result.shortened,running:result.running});
          file.events++;
        }
        if(!file.events)stats.emptyFiles++;
      }
      return {read,finish};
    }
    return {begin,data:()=>({events,stats,files})};
  }
  // Incrementally scan bytes. A split UTF-8 character is decoded only once its line is complete.
  async function readLines(chunks,emit,max=MAX_LINE) {
    let decoder=new TextDecoder('utf-8',{fatal:true}), pending=[], count=0,offset=0,skip=false;
    function push(chunk){
      if(chunk.length===0)return;
      count+=chunk.length;
      if(count>max){pending=[];skip=true}
      else if(!skip)pending.push(chunk);
    }
    function send(){
      let line=null;
      if(!skip){
        let all=pending.length===1 ? pending[0] : new Uint8Array(count);
        if(pending.length>1){let p=0;for(const b of pending){all.set(b,p);p+=b.length}}
        try {line=decoder.decode(all)}catch{line='!invalid-utf8'}
      }
      emit(line,{offset,bytes:count});
      offset+=count+1;count=0;pending=[];skip=false;
    }
    for await (const chunk of chunks) {
      let start=0,i;
      while((i=chunk.indexOf(10,start))!==-1) {push(chunk.subarray(start,i));send();start=i+1}
      push(chunk.subarray(start));
    }
    if(count)send();
  }
  root.EchoReader={createCollector,readLines,commandAt,points,classify,measure,MAX_LINE,familyKeys};
  if(typeof module!=='undefined') module.exports=root.EchoReader;
})(globalThis);

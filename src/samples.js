/* Deliberately synthetic fixtures, generated in the same JSONL schemas as real imports. */
'use strict';
(function(root){
  const commands=['npm test -- --runInBand','git diff --stat','rg -n "CartItem" src',
    'sed -n "1,60p" src/cart.ts','ls -la src','git log -n 10 --oneline','npm run build','tail -n 100 service.log'];
  const sizes=[
    [2100,2200,1150,1420,450,730,0,0],
    [6660,2870,1800,1270,480,0,1560,0],
    [1780,2480,1240,1190,440,0,1300,0]
  ];
  const counts=[[2,1,2,2,1,1,0,0],[3,1,2,1,1,0,1,0],[2,1,2,1,1,0,1,0]];
  function makeTrial(variant='rise',src='cc',side=0,num=0){
    const tag=variant+'-'+src+'-'+side+'-'+num;
    const sid='demo-'+tag, version='0.'+(side+1)+'.0';
    const project='/sample/checkout',model=src==='cc'?'claude-sonnet-4-5':'gpt-5.5';
    let t=Date.UTC(2026,11,2+7*side+num,9,0),line=0;
    const data=[], items=[];
    const date=()=>new Date(t+=15000).toISOString();
    const cc=(type,message)=>data.push({type,uuid:'row-'+tag+'-'+(++line),sessionId:sid,cwd:project,
      version,entrypoint:'cli',isSidechain:false,timestamp:date(),message});
    const cx=(type,payload)=>data.push({type,timestamp:date(),payload});
    if(src==='cx')cx('session_meta',{id:sid,cwd:project,cli_version:version,source:'cli'});
    else cc('user',{role:'user',content:'Run the sample checkout checks.'});
    if(variant==='probe'){
      for(const p of root.EchoProbe.cases){
        let lines=p.rows;
        if(side===1&&p.id==='full')lines=[...lines.slice(0,16),'[truncated]',...lines.slice(-16)];
        items.push({id:'call-'+tag+'-'+p.id,name:p.sh,output:lines.join('\n')+'\n',failed:false});
      }
    }
    let plan=variant==='batch'?0:side;
    let c=0;
    for(let i=0;variant!=='probe'&&i<commands.length;i++){
      for(let j=0;j<counts[plan][i];j++){
        let name=commands[i];
        if(variant==='sparse'&&side===1&&i!==4)name+=' --sample='+num;
        let chars=Math.round(sizes[plan][i]*[.9,1.1,1.05,.95,.85,1.15][num%6]*(1+j*.04));
        if(plan===1&&i===0&&j===2&&num%2===0)chars+=6100;
        const prefix='Output '+(i+1)+' / '+(j+1)+'\n';
        const output=prefix+'ok • demo only\n'.repeat(Math.ceil(chars/14)).slice(0,chars-prefix.length);
        items.push({id:'call-'+tag+'-'+(++c),name,output,failed:plan===1&&i===0&&j===2&&num===0});
      }
    }
    let batch=variant==='batch'?(side===1?3:1):2;
    for(let pos=0;pos<items.length;pos+=batch){
      const group=items.slice(pos,pos+batch),step='step-'+tag+'-'+pos;
      if(src==='cc'){
        cc('assistant',{id:step,role:'assistant',model,content:group.map(k=>({type:'tool_use',name:'Bash',id:k.id,input:{command:k.name}}))});
        for(const k of group)cc('user',{role:'user',content:[{type:'tool_result',tool_use_id:k.id,content:k.output,is_error:k.failed}]});
      } else {
        cx('turn_context',{turn_id:step,model,cwd:project});
        for(const k of group)cx('response_item',{type:'function_call',call_id:k.id,name:'exec_command',arguments:JSON.stringify({cmd:k.name,workdir:project})});
        for(const k of [...group].reverse())cx('response_item',{type:'function_call_output',call_id:k.id,output:k.output,success:!k.failed});
      }
    }
    return data.map(row=>({...row,echoDiffSynthetic:1}));
  }
  function example(variant='rise'){
    const reader=root.EchoReader.createCollector();let n=0;
    for(const src of ['cc','cx']) for(let j=0;j<3;j++) for(let i=0;i<6;i++){
      const f=reader.begin(n++,['A','B','C'][j]);
      makeTrial(variant,src,j,i).forEach(x=>f.read(JSON.stringify(x)));f.finish();
    }
    return reader.data();
  }
  root.EchoSamples={makeTrial,example,commands};
  if(typeof module!=='undefined')module.exports=root.EchoSamples;
})(globalThis);

/* Runs inside an ephemeral Blob worker. Only allow-listed metadata crosses back to the UI. */
'use strict';
async function scanLocal(inputs,notify,stopped=()=>false) {
  const reader=globalThis.EchoReader.createCollector();
  const block=1024*1024;
  const total=inputs.reduce((a,{file})=>a+file.size,0);
  let done=0,last=0;
  for (let i=0;i<inputs.length;i++) {
    if(stopped())throw new Error('cancel');
    const {file,slot}=inputs[i];
    const side=/[/\\]subagents[/\\]|^agent-[^/]+\.jsonl$/i.test(file.webkitRelativePath||file.name);
    const target=reader.begin(i,slot,side);
    async function* chunks(){
      for(let offset=0;offset<file.size;offset+=block){
        if(stopped())throw new Error('cancel');
        const chunk=new Uint8Array(await file.slice(offset,offset+block).arrayBuffer());
        done+=chunk.byteLength;yield chunk;
        if(Date.now()-last>100){
          notify({i:i+1,n:inputs.length,done,total});last=Date.now();
          if(typeof document!=='undefined')await new Promise(r=>setTimeout(r,0));
        }
      }
    }
    try{await globalThis.EchoReader.readLines(chunks(),target.read)}
    catch(e){if(stopped())throw e;if(e.name==='NotReadableError'||e.name==='NotFoundError'||e.name==='SecurityError'){target.finish(true);continue}throw e}
    target.finish();
  }
  return reader.data();
}
if(typeof document==='undefined'&&typeof self!=='undefined')self.onmessage=async ({data})=>{
  try{
    const payload=await scanLocal(data,m=>self.postMessage({progress:m}));
    self.postMessage({data:payload});
  }catch{self.postMessage({error:true})}
  self.close();
};

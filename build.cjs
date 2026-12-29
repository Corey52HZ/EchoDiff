'use strict';
const fs=require('node:fs'),path=require('node:path');
function read(name){return fs.readFileSync(path.join(__dirname,'src',name),'utf8')}
function build(out=path.join(__dirname,'EchoDiff.html')){
  const files={STYLES:'style.css',PROBE:'probe.js',READER:'engine.js',WORKER:'worker.js',COMPARE:'compare.js',REPORT:'report.js',SAMPLES:'samples.js',APP:'app.js'};
  const license=fs.readFileSync(path.join(__dirname,'LICENSE'),'utf8').trimEnd();
  if(!license || license.includes('-->'))throw Error('Invalid license for HTML comment');
  let html=read('shell.html').replace('<!-- LICENSE -->',()=>'<!--\n'+license+'\n-->');
  for(const [tag,f] of Object.entries(files)){
    const s=read(f);
    if(/<\/script/i.test(s))throw Error('Unexpected script tag in '+f);
    html=html.replace('/*'+tag+'*/',()=>s);
  }
  if(/\/\*[A-Z]+\*\//.test(html))throw Error('Template tag not replaced');
  fs.writeFileSync(out,html,'utf8');
  return Buffer.byteLength(html);
}
module.exports=build;
if(require.main===module)console.log('EchoDiff.html · '+build(process.argv[2])+' bytes');

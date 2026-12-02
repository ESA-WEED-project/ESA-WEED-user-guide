// Run: node tests/test_rdm_import.js <private-fixtures.json>
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const dir=path.join(__dirname,'../apps_script');
const ctx=vm.createContext({console});
vm.runInContext(['rdm_config.gs','rdm_spatial.gs','rdm_import.gs','rdm_folder_monitor.gs'].map(n=>fs.readFileSync(path.join(dir,n),'utf8')).join('\n'),ctx);
const evalJS=s=>vm.runInContext(s,ctx),copy=x=>JSON.parse(JSON.stringify(x));
const raw=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
const cases={1038:['GET RB','Onsite','Polygon',[28,28,28],[93,93,86],28,4],1048:['EUNIS ML','Onsite','Tiles',[87,86,6],[75,69,0],239,34],1049:['GET RB','Offsite','Polygon',[2003,2003,2003],[48,24,9],2177,0],1050:['GET ML','Onsite','Polygon',[28,28,28],[93,93,93],33,2],1051:['GET ML','Offsite','Polygon',[2003,1523,1523],[48,33,13],2195,0],1052:['EUNIS ML','Offsite','Tiles',[397,384,81],[11,10,0],408,0]};
const headers=copy(evalJS('RDM_HEADERS'));const result=[];
// In-memory sheet mock exercises planning and generated batch updates, not Google services.
function mock(p,id,country){
 const sheets={};let sid=0;for(const [name,h] of Object.entries(headers)){const vals=Array.from({length:1000},()=>Array(h.length).fill('')),forms=vals.map(r=>r.map(()=>''));const sh={id:++sid,name,vals,forms,getSheetId(){return this.id},getMaxRows(){return 1004},getRange(row,col,n,m){return {getDisplayValues:()=>[h],getValues:()=>vals,getFormulas:()=>forms}}};sheets[name]=sh;}
 const a=sheets['Assessment register'].vals[0];Object.assign(a,{0:id,1:country,2:'test-context',4:p.model.product,11:p.model.year,12:p.model.version});return {getSheetByName:n=>sheets[n],sheets};
}
function apply(ss,req){for(const {updateCells:u} of req){const sh=Object.values(ss.sheets).find(s=>s.id===u.start.sheetId);const i=u.start.rowIndex-4;u.rows[0].values.forEach((v,j)=>{const x=v.userEnteredValue||{};sh.vals[i][j]=x.stringValue??x.numberValue??'';sh.forms[i][j]=x.formulaValue||'';});}}
for(const [run,e] of Object.entries(cases)){
 assert(raw[run],`missing fixture ${run}`);ctx.d=raw[run];ctx.run=run;const p=evalJS('rdmParse(d,{runId:run})');assert.deepEqual(copy([p.model.product,p.method,p.areaType,p.levels.map(l=>l.total),p.levels.map(l=>Math.round(l.oa*100)),p.rows,p.disagreements.length]),e);
 ctx.p=p;ctx.rules={};assert.equal(evalJS('rdmAssociate(p,rules).status'),'Requires review');
 const country=e[0]==='EUNIS ML'?'Norway':'Philippines',id='TEST-'+run;ctx.rules={runs:[{runId:run,country,assessmentId:id}]};assert.equal(evalJS('rdmAssociate(p,rules).validationId'),country+'_'+run);
 ctx.rules={areas:[{product:p.model.product,year:p.model.year,version:p.model.version,areaType:p.areaType,tiles:copy(p.tiles),geometry:copy(p.geometry),country,assessmentId:id}]};assert.equal(evalJS('rdmAssociate(p,rules).assessmentId'),id);ctx.rules.areas.push(ctx.rules.areas[0]);assert.equal(evalJS('rdmAssociate(p,rules).status'),'Requires review');
 ctx.ss=mock(p,id,country);ctx.opts={runId:run,assessmentId:id,url:'https://example.invalid/export',validationDate:''};const plan=evalJS('rdmPlan(ss,p,opts)');assert(plan.requests.length>0);apply(ctx.ss,plan.requests);const again=evalJS('rdmPlan(ss,p,opts)');assert.equal(again.requests.length,0);if(p.method==='Offsite')assert.equal(plan.summary['Reference review'].new,0);result.push({run,product:p.model.product,method:p.method,area:p.areaType,totals:copy(p.levels.map(l=>l.total)),oa:copy(p.levels.map(l=>Math.round(l.oa*100))),records:copy(plan.summary),repeatNew:again.requests.length});
 // Negative test: cross-assessment run reuse must fail.
 const other=ctx.ss.sheets['Assessment register'].vals[1];Object.assign(other,{0:'OTHER',1:country,4:p.model.product,11:p.model.year,12:p.model.version});ctx.opts.assessmentId='OTHER';assert.throws(()=>evalJS('rdmPlan(ss,p,opts)'),/different assessment/);
}
ctx.d=copy(raw[1038]);ctx.run='1038';assert.throws(()=>evalJS('rdmParse(d,{runId:run,method:"Offsite"})'),/Conflicting/);
ctx.d=copy(raw[1038]);const h=ctx.d.InputData[0].indexOf('tif_level3');ctx.d.InputData[1][h]='NA';assert.throws(()=>evalJS('rdmParse(d,{runId:run})'),/disagrees/);
ctx.d=copy(raw[1038]);for(const n of ['Level1Results','Level2Results','Level3Results'])ctx.d[n].push(['Validation Run ID','999']);assert.throws(()=>evalJS('rdmParse(d,{runId:run})'),/Conflicting validation run ID/);
console.log(JSON.stringify(result,null,2));console.log('PASS: six real exports, 18 matrix reconstructions, six repeat-plan tests, area association and ambiguity checks, cross-assessment collision and negative metadata/data checks. Google Drive/Sheets integration and triggers are NOT exercised.');
// Queue test: stub the cloud transport and source read, exercise actual orchestration.
ctx.d=raw[1038];ctx.run='1038';ctx.p=evalJS('rdmParse(d,{runId:run})');const queueSS=mock(ctx.p,'TEST-1038','Philippines');queueSS.getName=()=> 'WEED TEST';queueSS.getId=()=> 'test-register';ctx.ss=queueSS;const history=[];const log={getSheetId:()=>99};let cfg={registerId:'test-register',folderId:'test-folder',mode:'TEST',revision:'1'},rules={runs:[{runId:'1038',assessmentId:'TEST-1038',country:'Philippines'}]};
const file=(id,run,hash)=>({getId:()=>id,getName:()=>`confusion_matrix_${run}.xlsx`,getMimeType:()=> 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',getLastUpdated:()=>new Date('2026-01-01T00:00:00Z'),hash,run});
let files=[file('a',1038,'hash-a'),file('b',1048,'hash-b'),file('c',1038,'hash-a'),file('d',1038,'hash-d')];
ctx.cfg=()=>cfg;ctx.rulesFn=()=>rules;ctx.log=log;ctx.history=history;ctx.raw=raw;ctx.getFiles=()=>{let i=0;return {hasNext:()=>i<files.length,next:()=>files[i++]};};ctx.SpreadsheetApp={openById:()=>queueSS};ctx.LockService={getScriptLock:()=>({tryLock:()=>true,releaseLock:()=>{}})};ctx.DriveApp={getFolderById:()=>({getFiles:ctx.getFiles})};ctx.source=url=>({data:raw[files.find(f=>url.includes('/'+f.getId()+'/')).run]});
ctx.Sheets={Spreadsheets:{batchUpdate:({requests})=>{apply(queueSS,requests.filter(r=>r.updateCells));for(const r of requests.filter(r=>r.appendCells))history.push(r.appendCells.rows[0].values.map(v=>v.userEnteredValue?.stringValue??v.userEnteredValue?.numberValue??''));}}};
evalJS('rdmConfig=cfg;rdmRules=rulesFn;rdmLogSheet=()=>log;rdmLogRead=()=>history.slice();rdmHash=f=>f.hash;rdmSource=source;');
let q=evalJS('previewRDMFolder()');assert.equal(history.length,0);assert.equal(queueSS.sheets['Quantitative results'].vals[0][0],'');q=evalJS('processRDMFolder()');assert.deepEqual(copy(q.map(x=>x.status)),['Imported','Requires review','Already imported','Requires review']);assert.equal(history.length,4);assert.equal(evalJS('processRDMFolder()').length,0);
console.log('PASS: mocked folder preview is read-only; commit, unmatched assessment, identical duplicate, conflicting file hash, unchanged-file skip verified.');

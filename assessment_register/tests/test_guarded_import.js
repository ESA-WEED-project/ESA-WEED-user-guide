// Offline ONLY. Reads a TEST approval bundle and local XLSX-derived fixtures; replaces coordinator in memory.
// node tests/test_guarded_import.js <fixtures.json> <test-approved-bundle.json> <legacy_rules.json>
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),crypto=require('node:crypto');
const ctx=vm.createContext({console:{log:()=>{}}});const dir=path.join(__dirname,'../apps_script');
vm.runInContext(['rdm_config.gs','rdm_spatial.gs','rdm_import.gs','rdm_legacy_findings.gs','rdm_folder_monitor.gs','rdm_spatial_export.gs','inventory_sync.gs','rdm_approved_associations.gs','rdm_guarded_import.gs'].map(n=>fs.readFileSync(path.join(dir,n),'utf8')).join('\n'),ctx);
const js=s=>vm.runInContext(s,ctx),copy=x=>JSON.parse(JSON.stringify(x)),sha=s=>crypto.createHash('sha256').update(s).digest('hex');
const raw=JSON.parse(fs.readFileSync(process.argv[2]));const base=fs.readFileSync(process.argv[4]),bundle=JSON.parse(fs.readFileSync(process.argv[3]));
assert.equal(bundle.deployment_mode,'TEST');assert.equal(bundle.rules.length,2);bundle.register_id=js('RDM_GUARD_TARGETS.TEST');bundle.rules.forEach(r=>r.coordinator='Offline mock ONLY');const approved=Buffer.from(JSON.stringify(bundle));
let store={review:approved,base},cfg={mode:'TEST',registerId:bundle.register_id,associationFileId:'base',approvalFileId:'review',approvalSha256:sha(approved),folderId:js('RDM_GUARD_TEST_FOLDER'),revision:'1'};
const blob=b=>({getBytes:()=>Array.from(b),getDataAsString:()=>b.toString('utf8')});ctx.DriveApp={getFileById:id=>({getBlob:()=>blob(store[id])})};ctx.Utilities={DigestAlgorithm:{SHA_256:'sha'},Charset:{UTF_8:'utf8'},computeDigest:(alg,bytes)=>Array.from(crypto.createHash('sha256').update(Buffer.from(bytes)).digest())};
const headers=copy(js('RDM_HEADERS')),invFields=copy(js('RDM_APPROVAL_INV')),sheets={};let sid=0;
const countColumns=process.argv.includes('--count-columns');
for(const [n,h] of Object.entries({...headers,'Context inventory':invFields,'Actions':Array(15).fill('')})){
 if(n==='Findings'&&countColumns)h.push('Review priority',...copy(js('RDM_FINDING_COUNT_HEADERS')));
 const vals=Array.from({length:1000},()=>Array(h.length).fill('')),forms=vals.map(r=>r.map(()=>''));
 if(n==='Findings'&&countColumns)forms[0][19]='=ARRAYFORMULA(0)';
 sheets[n]={name:n,id:++sid,vals,forms,getSheetId(){return this.id},getMaxRows:()=>1004,getMaxColumns:()=>h.length,
  getRange(r,c,n,m){
   const slice=rows=>rows.slice(r-5,r-5+n).map(row=>row.slice(c-1,c-1+m));
   return {getDisplayValues:()=>r===4?[h.slice(c-1,c-1+m)]:slice(vals).map(row=>row.map(v=>String(v??''))),
    getValues:()=>slice(vals),getFormulas:()=>slice(forms)};
  }};
}
const r=bundle.rules[0];sheets['Context inventory'].vals[0]=invFields.map(f=>r.inventorySnapshot[f]);sheets['Assessment register'].vals[0]=headers['Assessment register'].map(f=>r.assessmentSnapshot[f]??'');const ar=sheets['Assessment register'].vals[0];assert.equal(ar[11],'');assert.equal(ar[12],'');
let bookName='WEED TEST';
const ss={getName:()=>bookName,getId:()=>cfg.registerId,getSheetByName:n=>sheets[n]};ctx.ss=ss;ctx.SpreadsheetApp={openById:()=>ss,flush:()=>{}};ctx.config=()=>cfg;js('rdmConfig=config');let lockAvailable=true;ctx.LockService={getScriptLock:()=>({tryLock:()=>lockAvailable,releaseLock:()=>{}})};
const history=[],writes=[];const mkFile=(rule,id,hash=rule.descriptor.sourceSha256)=>({getName:()=>rule.descriptor.sourceFilename,getId:()=>id,getMimeType:()=> 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',getLastUpdated:()=>new Date('2026-12-03T00:00:00Z'),hash,run:rule.runId});let files=bundle.rules.map((r,i)=>mkFile(r,'mock'+i));
ctx.DriveApp.getFolderById=()=>({getFiles:()=>{let i=0;return {hasNext:()=>i<files.length,next:()=>files[i++]}}});ctx.log={getSheetId:()=>99};ctx.history=history;let logExists=false;ctx.logSheet=(ss,create)=>{if(create)logExists=true;return logExists?ctx.log:null;};ctx.Sheets={Spreadsheets:{batchUpdate:(x)=>{writes.push(copy(x));for(const q of x.requests){if(q.updateCells){const u=q.updateCells,sh=Object.values(sheets).find(s=>s.id===u.start.sheetId);u.rows[0].values.forEach((v,j)=>{const a=v.userEnteredValue||{},col=u.start.columnIndex+j;sh.vals[u.start.rowIndex-4][col]=a.stringValue??a.numberValue??'';sh.forms[u.start.rowIndex-4][col]=a.formulaValue||'';});}else if(q.appendCells)history.push(q.appendCells.rows[0].values.map(v=>v.userEnteredValue?.stringValue??v.userEnteredValue?.numberValue??''));}}}};
ctx.src=url=>({data:raw[files.find(f=>url.includes('/'+f.getId()+'/')).run]});js('rdmSource=src;rdmHash=f=>f.hash;rdmLogSheet=logSheet;rdmLogRead=()=>history.slice();');

ctx.Sheets.Spreadsheets.get=(id,opts)=>{assert.equal(id,cfg.registerId);assert.equal(opts.fields,'sheets(properties(sheetId,title),data(startRow,startColumn,rowData(values(userEnteredValue))))','Invalid Sheets field mask');assert.equal(opts.ranges.length,6);return {sheets:opts.ranges.map(range=>{const name=range.split("'!")[0].slice(1),sh=sheets[name];return {properties:{title:name,sheetId:sh.id},data:[{startRow:4,rowData:sh.vals.map((row,i)=>({values:row.map((v,j)=>sh.forms[i][j]?{userEnteredValue:{formulaValue:sh.forms[i][j]}}:v===''||v==null?{}:{userEnteredValue:typeof v==='number'?{numberValue:v}:{stringValue:String(v)}})}))}]};})};};
ctx.Sheets.Spreadsheets.Values={get:()=>({values:history.map(r=>r.slice())})};
const spec=()=>({mode:cfg.mode,registerId:cfg.registerId,uploadFolderId:cfg.folderId,reviewSha256:cfg.approvalSha256,legacyRulesSha256:sha(base),runIds:bundle.rules.map(r=>r.runId)});
const preview=(s=spec())=>{ctx.spec=s;return copy(js('previewWEEDGuardedImport(spec)'));};
const commit=s=>{ctx.spec=s;return copy(js('processWEEDGuardedImport(spec)'));};
let count=0;function test(name,fn){fn();count++;console.log('PASS '+name);}
const withModelHeaders=fn=>{
  const columns={'Assessment register':4,Findings:3,'Quantitative results':3,'Reference review':3};
  const renamed=Object.entries(columns).map(([name,column])=>[headers[name],column,headers[name][column]]);
  renamed.forEach(([row,column])=>{row[column]='Model';});
  try {return fn();}
  finally {renamed.forEach(([row,column,original])=>{row[column]=original;});}
};
let plan;
test('guarded preview uses actual parsing/planner, reserves rows and deduplicates metadata',()=>{plan=preview();assert.equal(plan.metadataCells,2);assert.equal(plan.registerModified,false);assert.equal(plan.rows.length,2);assert.equal(plan.rows.reduce((a,r)=>a+r.summary['Quantitative results'].new,0),21);assert.equal(plan.rows.reduce((a,r)=>a+r.summary.Findings.new,0),20);assert.equal(plan.rows.reduce((a,r)=>a+r.summary['Reference review'].new,0),4);assert(plan.rows.every(r=>r.status==='Ready for import'));assert.deepEqual(plan.rows.map(r=>r.fileId),['mock0','mock1']);assert.equal(writes.length,0);assert.equal(logExists,false);assert.equal(preview().planSha256,plan.planSha256);});
test('guarded preview accepts Model across assessment and evidence tabs',()=>{const p=withModelHeaders(()=>preview());assert.deepEqual(p.rows,plan.rows);assert.equal(p.planSha256,plan.planSha256);assert.equal(writes.length,0);assert.equal(logExists,false);});
if(countColumns)test('guarded preview rejects conflicting count headers and orphan counts',()=>{
 const head=headers.Findings, row=sheets.Findings.vals[0];
 head[20]='Unexpected';try{assert.throws(()=>preview(),/Unexpected Findings count headers/);}finally{head[20]='Affected count';}
 row[20]=2;try{assert.throws(()=>preview(),/occupied without a Finding ID/);}finally{row[20]='';}
 assert.equal(writes.length,0);
});
test('wrong register or folder blocked',()=>{assert.throws(()=>preview({...spec(),registerId:'wrong'}),/wrong target/);assert.throws(()=>preview({...spec(),uploadFolderId:'wrong'}),/upload folder/);});
test('duplicate and unapproved runs blocked',()=>{assert.throws(()=>preview({...spec(),runIds:[spec().runIds[0],spec().runIds[0]]}),/distinct approved/);assert.throws(()=>preview({...spec(),runIds:['9999']}),/unapproved/);});
test('incorrect approval checksum blocked',()=>assert.throws(()=>preview({...spec(),reviewSha256:'c'.repeat(64)}),/approval checksum changed/));
test('changed file and duplicate filename block the whole batch',()=>{const old=files;files=[old[0],mkFile(bundle.rules[1],'bad','c'.repeat(64))];assert.throws(()=>preview(),/checksum changed/);files=[...old,mkFile(bundle.rules[0],'duplicate')];assert.throws(()=>preview(),/ambiguous/);files=old;assert.equal(writes.length,0);});
test('configured selection is respected',()=>{cfg.fileIds=['mock0'];assert.throws(()=>preview(),/outside configured/);delete cfg.fileIds;});
test('busy lock fails closed',()=>{lockAvailable=false;assert.throws(()=>preview(),/another importer/);lockAvailable=true;});
test('wrong plan checksum blocks commit before creating log',()=>{assert.throws(()=>commit({...spec(),planSha256:'c'.repeat(64)}),/preview plan changed/);assert.equal(writes.length,0);assert.equal(logExists,false);});
test('unrelated register edit invalidates reviewed plan',()=>{sheets.Actions.vals[0][0]='changed';assert.throws(()=>commit({...spec(),planSha256:plan.planSha256}),/preview plan changed/);sheets.Actions.vals[0][0]='';assert.equal(writes.length,0);});
test('production cannot write from TEST folder without explicit opt-in',()=>{const saved={...cfg},prod=copy(bundle);prod.deployment_mode='PRODUCTION';prod.register_id=js('RDM_GUARD_TARGETS.PRODUCTION');store.review=Buffer.from(JSON.stringify(prod));cfg={...cfg,mode:'PRODUCTION',registerId:prod.register_id,approvalSha256:sha(store.review)};bookName='WEED production';const p=preview();assert.throws(()=>commit({...spec(),planSha256:p.planSha256}),/explicit opt-in/);cfg=saved;bookName='WEED TEST';store.review=approved;assert.equal(writes.length,0);});
test('two-run batch commits once, verifies exact state and log rows',()=>{const out=withModelHeaders(()=>commit({...spec(),planSha256:plan.planSha256}));assert.equal(out.verified,true);assert.equal(out.registerModified,true);assert(out.rows.every(r=>r.status==='Imported'));assert.equal(writes.length,1);assert.equal(history.length,2);const findingSheet=sheets.Findings;
 const countWrites=writes[0].requests.filter(r=>r.updateCells?.start.sheetId===findingSheet.id&&r.updateCells.start.columnIndex===20);
 assert.equal(writes[0].requests.length,49+countWrites.length);
 if(countColumns){
  const populated=findingSheet.vals.filter(row=>row[0]);
  const mismatches=populated.filter(row=>row[9]==='Ecosystem confusion');
  assert(mismatches.length>0);
  for(const row of mismatches){
   assert.equal(row[20],Number(row[11].match(/(\d+) sample\(s\)/)[1]));
   assert.equal(row[21],'Mismatching observations');
   assert(bundle.rules.some(rule=>rule.runId===row[22]));
  }
  assert.equal(countWrites.length,populated.filter(row=>Number.isSafeInteger(row[20])).length);
  assert.equal(findingSheet.forms[0][19],'=ARRAYFORMULA(0)');
 }else assert.equal(countWrites.length,0);assert.equal(ar[11],2024);assert.equal(ar[12],'V330');assert.equal(sheets['Quantitative results'].vals.filter(r=>r[0]).length,21);assert.equal(sheets.Findings.vals.filter(r=>r[0]).length,20);assert.equal(sheets['Reference review'].vals.filter(r=>r[0]).length,4);});
test('repeat preview verifies zero new evidence and rejects replay',()=>{const p=preview();assert(p.rows.every(r=>r.status==='Already imported'&&Object.values(r.summary).every(x=>x.new===0)));assert.equal(p.metadataCells,0);assert.throws(()=>commit({...spec(),planSha256:p.planSha256}),/must be new/);assert.throws(()=>commit({...spec(),planSha256:plan.planSha256}),/plan changed/);assert.equal(writes.length,1);assert.equal(history.length,2);});
console.log(count+' guarded-import integration tests passed (mock services only).');

// Offline ONLY. The input approved bundle must be generated using a mock coordinator and mock-register.
// node tests/test_timestamp_approval.js <fixtures.json> <mock_approved_bundle.json> <legacy_rules.json>
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),crypto=require('node:crypto');
const ctx=vm.createContext({console:{log:()=>{}}});const dir=path.join(__dirname,'../apps_script');
vm.runInContext(['rdm_config.gs','rdm_spatial.gs','rdm_import.gs','rdm_legacy_findings.gs','rdm_folder_monitor.gs','rdm_spatial_export.gs','inventory_sync.gs','rdm_approved_associations.gs'].map(n=>fs.readFileSync(path.join(dir,n),'utf8')).join('\n'),ctx);
const js=s=>vm.runInContext(s,ctx),copy=x=>JSON.parse(JSON.stringify(x)),sha=s=>crypto.createHash('sha256').update(s).digest('hex');
const raw=JSON.parse(fs.readFileSync(process.argv[2]));const approved=fs.readFileSync(process.argv[3]),base=fs.readFileSync(process.argv[4]),bundle=JSON.parse(approved);
assert.equal(bundle.register_id,'mock-register');assert.equal(bundle.rules.length,2);assert(bundle.rules.every(r=>r.coordinator==='Offline mock ONLY'));
let store={review:approved,base},cfg={mode:'TEST',registerId:'mock-register',associationFileId:'base',approvalFileId:'review',approvalSha256:sha(approved),folderId:'test-folder',revision:'1'};
const blob=b=>({getBytes:()=>Array.from(b),getDataAsString:()=>b.toString('utf8')});ctx.DriveApp={getFileById:id=>({getBlob:()=>blob(store[id])})};ctx.Utilities={DigestAlgorithm:{SHA_256:'sha'},computeDigest:(alg,bytes)=>Array.from(crypto.createHash('sha256').update(Buffer.from(bytes)).digest())};
const headers=copy(js('RDM_HEADERS')),invFields=copy(js('RDM_APPROVAL_INV')),sheets={};let sid=0;
for(const [n,h] of Object.entries({...headers,'Context inventory':invFields})){const vals=Array.from({length:1000},()=>Array(h.length).fill('')),forms=vals.map(r=>r.map(()=>''));sheets[n]={name:n,id:++sid,vals,forms,getSheetId(){return this.id},getMaxRows:()=>1004,getMaxColumns:()=>h.length,getRange(r,c,n,m){return {getDisplayValues:()=>r===4?[h]:vals.map(rr=>rr.map(v=>String(v??''))),getValues:()=>vals,getFormulas:()=>forms}}};}
const r=bundle.rules[0];sheets['Context inventory'].vals[0]=invFields.map(f=>r.inventorySnapshot[f]);sheets['Assessment register'].vals[0]=headers['Assessment register'].map(f=>r.assessmentSnapshot[f]??'');const ar=sheets['Assessment register'].vals[0];assert.equal(ar[11],'');assert.equal(ar[12],'');
let bookName='WEED TEST';
const ss={getName:()=>bookName,getId:()=>cfg.registerId,getSheetByName:n=>sheets[n]};ctx.ss=ss;ctx.SpreadsheetApp={openById:()=>ss};ctx.config=()=>cfg;js('rdmConfig=config');ctx.LockService={getScriptLock:()=>({tryLock:()=>true,releaseLock:()=>{}})};
const history=[],writes=[];const mkFile=(rule,id,hash=rule.descriptor.sourceSha256)=>({getName:()=>rule.descriptor.sourceFilename,getId:()=>id,getMimeType:()=> 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',getLastUpdated:()=>new Date('2026-12-03T00:00:00Z'),hash,run:rule.runId});let files=bundle.rules.map((r,i)=>mkFile(r,'mock'+i));
ctx.DriveApp.getFolderById=()=>({getFiles:()=>{let i=0;return {hasNext:()=>i<files.length,next:()=>files[i++]}}});ctx.log={getSheetId:()=>99};ctx.history=history;ctx.Sheets={Spreadsheets:{batchUpdate:(x)=>{writes.push(copy(x));for(const q of x.requests){if(q.updateCells){const u=q.updateCells,sh=Object.values(sheets).find(s=>s.id===u.start.sheetId);u.rows[0].values.forEach((v,j)=>{const a=v.userEnteredValue||{},col=u.start.columnIndex+j;sh.vals[u.start.rowIndex-4][col]=a.stringValue??a.numberValue??'';sh.forms[u.start.rowIndex-4][col]=a.formulaValue||'';});}else if(q.appendCells)history.push(q.appendCells.rows[0].values.map(v=>v.userEnteredValue?.stringValue??v.userEnteredValue?.numberValue??''));}}}};
ctx.src=url=>({data:raw[files.find(f=>url.includes('/'+f.getId()+'/')).run]});js('rdmSource=src;rdmHash=f=>f.hash;rdmLogSheet=()=>log;rdmLogRead=()=>history.slice();');
let count=0;function test(name,fn){fn();count++;console.log('PASS '+name);}
function change(fn){const b=copy(bundle);fn(b);store.review=Buffer.from(JSON.stringify(b));cfg.approvalSha256=sha(store.review);}
function restore(){store.review=approved;cfg.approvalSha256=sha(approved);}
test('approved two-run bundle counts only two distinct metadata cells',()=>{const p=js('previewWEEDAssociationApprovals()');assert.equal(p.approvedRules,2);assert.equal(p.proposedMetadataCells,2);assert.equal(p.registerModified,false);assert.equal(p.enabled,true);});
test('unactivated overlay blocks both modern runs',()=>{cfg.approvalSha256='';const p=js('previewRDMFolder()');assert(p.every(r=>r.status==='Requires review'));assert.equal(writes.length,0);restore();});
test('reject tampered fill',()=>{change(b=>b.rules[0].metadataUpdates['Map year'].new='2025');assert.throws(()=>js('previewWEEDAssociationApprovals()'),/invalid metadata completion proposal/);restore();});
test('reject changed nonblank map year',()=>{ar[11]=2025;assert.throws(()=>js('previewWEEDAssociationApprovals()'),/assessment snapshot changed/);ar[11]='';});
test('reject formula-backed blank',()=>{sheets['Assessment register'].forms[0][11]='=IF(TRUE,"",2024)';assert.throws(()=>js('previewWEEDAssociationApprovals()'),/assessment snapshot changed/);sheets['Assessment register'].forms[0][11]='';});
test('preview both imports without filling metadata',()=>{const p=js('previewRDMFolder()');assert.equal(p.length,2);assert(p.every(r=>r.status==='Imported'&&r.metadataToFill.length===2));assert.equal(ar[11],'');assert.equal(ar[12],'');assert.equal(writes.length,0);});
test('changed file hash blocks the approved run',()=>{const old=files;files=[mkFile(bundle.rules[0],'bad','f'.repeat(64))];const p=js('previewRDMFolder()');assert.equal(p[0].status,'Requires review');assert.match(p[0].detail,/source checksum/);assert.equal(writes.length,0);files=old;});
test('production requires a matching production bundle and register',()=>{
 cfg.mode='PRODUCTION';
 assert.throws(()=>js('previewRDMFolder()'),/cannot use a TEST spreadsheet/);
 bookName='WEED production';
 assert.throws(()=>js('previewRDMFolder()'),/wrong schema, mode or target/);
 change(b=>{b.deployment_mode='PRODUCTION';b.register_id='other-register';});
 assert.throws(()=>js('previewRDMFolder()'),/wrong schema, mode or target/);
 change(b=>{b.deployment_mode='PRODUCTION';});
 assert.equal(js('previewWEEDAssociationApprovals()').enabled,true);
 assert.equal(js('previewRDMFolder()').length,2);
 cfg.fileIds=[files[0].getId()];
 assert.deepEqual(copy(js('previewRDMFolder()').map(r=>r.run)),[files[0].run]);
 delete cfg.fileIds;
 assert.equal(writes.length,0);
});
test('first production import fills both fields in atomic evidence batch; second fills none',()=>{const p=js('processRDMFolder()');assert.equal(p.length,2);assert(p.every(r=>r.status==='Imported'));assert.equal(p[0].metadataToFill.length,2);assert.equal(p[1].metadataToFill.length,0);assert.equal(ar[11],2024);assert.equal(ar[12],'V330');assert.equal(writes.length,2);assert.equal(history.length,2);assert.equal(writes[0].requests.filter(q=>q.updateCells?.start.sheetId===sheets['Assessment register'].id).length,2);assert.equal(writes[1].requests.filter(q=>q.updateCells?.start.sheetId===sheets['Assessment register'].id).length,0);assert(history[0][17].includes('Filled blank assessment metadata'));});
test('actual evidence uses full run ID and source URL, not invented RDM page',()=>{const q=sheets['Quantitative results'].vals.filter(r=>r[0]);assert(q.some(x=>x[0]===bundle.rules[0].runId));assert(q.some(x=>x[0]===bundle.rules[1].runId));assert(q.every(x=>x[19].startsWith('https://drive.google.com/file/d/mock')));});
test('approved overlay remains valid after planned metadata is filled; repeat no write',()=>{assert.equal(js('previewWEEDAssociationApprovals()').enabled,true);assert.equal(js('processRDMFolder()').length,0);assert.equal(writes.length,2);});
test('duplicate copy and changed hash handled without new evidence',()=>{files=[mkFile(bundle.rules[0],'copy'),mkFile(bundle.rules[0],'changed','f'.repeat(64))];const p=js('previewRDMFolder()');assert.deepEqual(copy(p.map(r=>r.status)),['Already imported','Requires review']);assert.equal(writes.length,2);});
console.log(`${count} revised timestamped approval integration tests passed (mock services only).`);

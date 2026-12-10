// Offline test only. Artificial target and approvals are NOT project data or authorisations.
// node tests/test_association_approval.js <private-fixtures.json> <offline-review-bundle.json> <legacy-rules.json>
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),crypto=require('node:crypto');
const dir=path.join(__dirname,'../apps_script');const ctx=vm.createContext({console});
vm.runInContext(['rdm_config.gs','rdm_spatial.gs','rdm_import.gs','rdm_legacy_findings.gs','rdm_folder_monitor.gs','rdm_spatial_export.gs','inventory_sync.gs','rdm_approved_associations.gs'].map(n=>fs.readFileSync(path.join(dir,n),'utf8')).join('\n'),ctx);
const js=s=>vm.runInContext(s,ctx),copy=x=>JSON.parse(JSON.stringify(x)),sha=s=>crypto.createHash('sha256').update(s).digest('hex');
const fixtures=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
const reviewBytes=fs.readFileSync(process.argv[3]),legacyBytes=fs.readFileSync(process.argv[4]);
const actualReview=JSON.parse(reviewBytes),actualBase=JSON.parse(legacyBytes);let count=0;
function test(name,fn){fn();count++;console.log('PASS '+name);}
// Exercise actual review bundle and the actual loader using a private mock Drive.
let store={'review':reviewBytes,'base':legacyBytes},cfg={mode:'TEST',registerId:actualReview.register_id,associationFileId:'base',approvalFileId:'review',approvalSha256:'',folderId:'test-folder',revision:'1'};
const mkBlob=b=>({getBytes:()=>Array.from(b),getDataAsString:()=>b.toString('utf8')});
ctx.DriveApp={getFileById:id=>({getBlob:()=>mkBlob(store[id])})};ctx.Utilities={DigestAlgorithm:{SHA_256:'sha'},computeDigest:(alg,bytes)=>Array.from(crypto.createHash('sha256').update(Buffer.from(bytes)).digest())};
let ss={getName:()=> 'WEED TEST',getId:()=>cfg.registerId};ctx.SpreadsheetApp={openById:()=>ss};ctx.config=()=>cfg;js('rdmConfig=config');
test('real three-export review retains historical mapping and blocks two unknown IDs',()=>{let p=js('previewWEEDAssociationApprovals()');assert.equal(p.approvedRules,0);assert.equal(p.reviewStatuses['Existing legacy mapping retained'],1);assert.equal(p.reviewStatuses['Requires review'],2);assert.equal(p.registerModified,false);assert.equal(p.enabled,false);});
test('empty review cannot be activated',()=>{cfg.approvalSha256=sha(reviewBytes);assert.throws(()=>js('rdmApprovedOverlay(rdmConfig(),SpreadsheetApp.openById(),rdmRules(rdmConfig()))'),/at least one approved/);cfg.approvalSha256='';});
// Synthetic positive rule using actual legacy XLSX parser, mock inventory/assessment and empty legacy rules.
// We deliberately do not assign an invented identifier to any real timestamped export.
ctx.raw=fixtures['1038'];ctx.identity={runId:'1038',exportKey:'',format:'legacy'};ctx.hash='a'.repeat(64);ctx.name='confusion_matrix_1038.xlsx';ctx.p=js('rdmParse(raw,{runId:identity.runId})');
const descriptor=copy(js('rdmSpatialDescriptor(p,identity,hash,name)'));
const invFields=copy(js('RDM_APPROVAL_INV')),af=copy(js('RDM_APPROVAL_ASSESS')),headers=copy(js('RDM_HEADERS'));
const inv={...Object.fromEntries(invFields.map(f=>[f,''])),'Country':'Example','Context key':'MOCK-CONTEXT','Context URN':'mock.context','Application label':'Mock area','Group':'New','Available products':'GET RB','Annotation status':'Annotation found','CRS':'EPSG:4326'};
const assess={...Object.fromEntries(af.map(f=>[f,''])),'Assessment ID':'MOCK-ASSESSMENT','Country':'Example','Context key':'MOCK-CONTEXT','Context URN':'mock.context','Application label':'Mock area','Product':'GET RB','Round':'Initial','Map year':'2024','Map version / filename':'V502'};
const rule={runId:'1038',descriptor,assessmentId:assess['Assessment ID'],country:'Example',contextKey:inv['Context key'],contextURN:inv['Context URN'],relationship:'exact',inventorySnapshot:inv,assessmentSnapshot:assess,coordinator:'Offline mock',reason:'Synthetic positive test only'};
const base=Buffer.from(JSON.stringify({runs:[],areas:[]}));const bs=sha(base);
const row={run_id:'1038',export_key:'',product:'GET RB',map_year:2024,map_version:'V502',method:'Onsite',context_key:rule.contextKey,assessment_id:rule.assessmentId,status:'Approved',reason:rule.reason,warnings:'',source_sha256:descriptor.sourceSha256};
const bundle={...copy(actualReview),register_id:'mock-register',legacy_rules_sha256:bs,inputs:{...actualReview.inputs,legacy_rules:bs},review:[row],rules:[rule],summary:{runs:1,statuses:{Approved:1},approved_rules:1,register_modified:false,assessment_ids_created:0}};
const sheets={};let sid=0;for(const [n,h] of Object.entries({...headers,'Context inventory':invFields})){let vals=Array.from({length:10},()=>Array(h.length).fill('')),forms=vals.map(r=>r.map(()=>''));sheets[n]={name:n,id:++sid,vals,forms,getSheetId(){return this.id},getMaxRows:()=>14,getMaxColumns:()=>h.length,getRange(r,c,n,m){return {getDisplayValues:()=>r===4?[h]:vals.map(rr=>rr.map(v=>String(v??''))),getValues:()=>vals,getFormulas:()=>forms}}};}
sheets['Context inventory'].vals[0]=invFields.map(f=>inv[f]);sheets['Assessment register'].vals[0]=headers['Assessment register'].map(f=>assess[f]??'');
ss={getName:()=> 'WEED TEST',getId:()=> 'mock-register',getSheetByName:n=>sheets[n]};ctx.ss=ss;
function load(b=bundle){store={review:Buffer.from(JSON.stringify(b)),base};cfg={...cfg,mode:'TEST',registerId:'mock-register',approvalSha256:sha(store.review)};return js('rdmApprovedOverlay(rdmConfig(),SpreadsheetApp.openById(),rdmRules(rdmConfig()))');}
function change(fn){const b=copy(bundle);fn(b);return b;}
let overlay=load();ctx.overlay=overlay;ctx.base={runs:[],areas:[]};
test('explicit checksum activates positive rule; preview is read only',()=>{const r=js('previewWEEDAssociationApprovals()');assert.equal(r.approvedRules,1);assert.equal(r.enabled,true);assert.equal(r.registerModified,false);});
test('approved file mapped to exact mock assessment',()=>{let r=js('rdmAssociateWithApproval(p,base,overlay,ss,identity,hash,name)');assert.equal(r.status,'Matched');assert.equal(r.assessmentId,'MOCK-ASSESSMENT');assert(r.source.includes(overlay.sha));});
test('no explicit activation uses legacy behavior',()=>{cfg.approvalSha256='';assert.equal(js('rdmApprovedOverlay(rdmConfig(),ss,base)'),null);assert.equal(js('rdmAssociateWithApproval(p,base,null,ss,identity,hash,name).status'),'Requires review');overlay=load();ctx.overlay=overlay;});
test('checksum mismatch rejected',()=>{cfg.approvalSha256='b'.repeat(64);assert.throws(()=>js('rdmApprovedOverlay(rdmConfig(),ss,base)'),/checksum/);load();});
test('production rejects a TEST workbook',()=>{cfg.mode='PRODUCTION';assert.throws(()=>js('rdmApprovedOverlay(rdmConfig(),ss,base)'),/cannot use a TEST spreadsheet/);load();});
test('wrong register rejected',()=>assert.throws(()=>load(change(b=>b.register_id='wrong')),/target/));
test('changed base checksum rejected',()=>{load();store.base=Buffer.from('{"runs":[],"areas":[]}\n');assert.throws(()=>js('rdmApprovedOverlay(rdmConfig(),ss,rdmRules(rdmConfig()))'),/legacy configuration changed/);});
test('legacy collision rejected even with freshly hashed base',()=>{const conflict=Buffer.from(JSON.stringify({runs:[{runId:'1038',assessmentId:'old',country:'Example'}],areas:[]}));const b=change(b=>{b.legacy_rules_sha256=sha(conflict);b.inputs.legacy_rules=sha(conflict)});store={base:conflict,review:Buffer.from(JSON.stringify(b))};cfg.approvalSha256=sha(store.review);assert.throws(()=>js('rdmApprovedOverlay(rdmConfig(),ss,rdmRules(rdmConfig()))'),/conflicts with existing legacy/);load();});
test('duplicate approved rules rejected',()=>assert.throws(()=>load(change(b=>{b.rules.push(copy(rule));b.summary.approved_rules=2})),/duplicate approved/));
test('unapproved row rejected',()=>assert.throws(()=>load(change(b=>b.review[0].status='Requires review')),/approved run ID/));
test('source identity mismatch rejected',()=>assert.throws(()=>load(change(b=>b.rules[0].descriptor.sourceFilename='confusion_matrix_999.xlsx')),/filename identity/));
test('changed live assessment rejected',()=>{sheets['Assessment register'].vals[0][11]='2025';assert.throws(()=>load(),/assessment snapshot changed/);sheets['Assessment register'].vals[0][11]='2024';});
test('changed inventory rejected',()=>{sheets['Context inventory'].vals[0][6]='EPSG:32633';assert.throws(()=>load(),/inventory snapshot changed/);sheets['Context inventory'].vals[0][6]='EPSG:4326';});
test('duplicate assessment rejected',()=>{sheets['Assessment register'].vals[1]=sheets['Assessment register'].vals[0].slice();assert.throws(()=>load(),/assessment missing or duplicate/);sheets['Assessment register'].vals[1].fill('');});
test('changed source hash rejected at import time',()=>{ctx.overlay=load();ctx.hash='b'.repeat(64);assert.throws(()=>js('rdmAssociateWithApproval(p,base,overlay,ss,identity,hash,name)'),/source checksum/);ctx.hash='a'.repeat(64);});
test('changed descriptor rejected even with same hash',()=>{ctx.p=copy(ctx.p);ctx.p.method='Offsite';assert.throws(()=>js('rdmAssociateWithApproval(p,base,overlay,ss,identity,hash,name)'),/descriptor changed/);ctx.p=js('rdmParse(raw,{runId:identity.runId})');});
test('live target rechecked at import time',()=>{ctx.overlay=load();sheets['Context inventory'].vals[0][4]='changed.urn';assert.throws(()=>js('rdmAssociateWithApproval(p,base,overlay,ss,identity,hash,name)'),/inventory snapshot changed/);sheets['Context inventory'].vals[0][4]='mock.context';});
test('version matcher accepts exact and filename tokens, rejects ambiguity and embedded tokens',()=>{
 for(const [value,expected] of [['V330',true],['v330',true],['ML-V330',true],['extent-map-IUCNGET_year2024_51λTS33_V330_2024-01-01Z.tif',true],['V330 V330',true],['V330_V502',false],['V330 V502',false],['AV330',false],['V330x',false],['V3300',false],['',false]]){
  ctx.versionText=value;assert.equal(js('rdmVersionMatches(versionText,"V330")'),expected,value);
 }
});
// Actual monitor path, using the same synthetic approved rule and real matrix parser.
// No calls to real Drive/Sheets or writes beyond the in-memory mocks.
ctx.overlay=load();let files=[{getName:()=>ctx.name,getId:()=> 'mock-original',getMimeType:()=> 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',getLastUpdated:()=>new Date('2026-01-01T00:00:00Z'),hash:ctx.hash}],history=[],writes=[];
ctx.DriveApp.getFolderById=()=>({getFiles:()=>{let i=0;return {hasNext:()=>i<files.length,next:()=>files[i++]}}});ctx.LockService={getScriptLock:()=>({tryLock:()=>true,releaseLock:()=>{}})};ctx.log={getSheetId:()=>99};ctx.history=history;ctx.Sheets={Spreadsheets:{batchUpdate:(x)=>{writes.push(x);for(const r of x.requests.filter(r=>r.appendCells))history.push(r.appendCells.rows[0].values.map(v=>v.userEnteredValue?.stringValue??v.userEnteredValue?.numberValue??''));}}};
ctx.src=()=>({data:fixtures['1038']});js('rdmSource=src;rdmHash=f=>f.hash;rdmLogSheet=()=>log;rdmLogRead=()=>history.slice();');
// Expand simulated sheet capacity for the importer.
for(const [n,sh] of Object.entries(sheets)){if(n==='Context inventory')continue;const width=headers[n].length;while(sh.vals.length<1000){sh.vals.push(Array(width).fill(''));sh.forms.push(Array(width).fill(''));}sh.getMaxRows=()=>1004;}
test('approval loader and import planner accept full filename, reject multiple versions',()=>{
 const row=sheets['Assessment register'].vals[0],filename=descriptor.filenames[0];
 const planOpts={runId:'1038',assessmentId:rule.assessmentId,url:'https://example.invalid/export',validationDate:''};
 try{
  row[12]=filename;const b=change(b=>{b.rules[0].assessmentSnapshot['Map version / filename']=filename;});
  const loaded=load(b);ctx.planOpts={...planOpts,approvedRule:loaded.plan.rules[0]};
  assert(js('rdmPlan(ss,p,planOpts).requests.length')>0);
  row[12]='V502 V330';
  assert.throws(()=>load(change(b=>{b.rules[0].assessmentSnapshot['Map version / filename']=row[12];})),/target identity or map metadata mismatch/);
  ctx.planOpts=planOpts;assert.throws(()=>js('rdmPlan(ss,p,planOpts)'),/Product, map year or version differs/);
 }finally{row[12]='V502';load();}
});
test('folder preview consumes approved overlay, with no writes',()=>{const q=js('previewRDMFolder()');assert.equal(q[0].status,'Imported');assert.equal(q[0].validationId,'Example_1038');assert.equal(writes.length,0);assert.equal(history.length,0);});
test('folder commit records approval provenance; repeats skip',()=>{const q=js('processRDMFolder()');assert.equal(q[0].status,'Imported');assert.equal(writes.length,1);assert.equal(history.length,1);assert(history[0][17].includes(cfg.approvalSha256));assert(history[0][18].includes(cfg.approvalSha256));assert.equal(js('processRDMFolder()').length,0);assert.equal(writes.length,1);});
console.log(`${count} approval integration tests passed (mock services only).`);

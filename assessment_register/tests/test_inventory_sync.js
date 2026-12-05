/* Node regression for TEST inventory sync; no calls to Google services.
   Usage: node tests/test_inventory_sync.js /path/to/inventory_update_plan.json */
const assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path'), vm=require('node:vm'), crypto=require('node:crypto');
const dir=path.join(__dirname,'../apps_script');
const original=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
const clone=x=>JSON.parse(JSON.stringify(x));
function fixture(plan=clone(original)){
 const raw=Buffer.from(JSON.stringify(plan),'utf8'),hash=crypto.createHash('sha256').update(raw).digest('hex');
 let batches=[],locked=false,lockAvailable=true,bookName='WEED TEST',corrupt=false;
 const props={REGISTER_ID:plan.register_id,UPLOAD_FOLDER_ID:'TEST-folder',DEPLOYMENT_MODE:'TEST',INVENTORY_PLAN_FILE_ID:'TEST-plan'};
 const file={getBlob:()=>({getBytes:()=>raw,getDataAsString:()=>raw.toString('utf8')})};
 const table=(title,id,header,rows)=>{
  const data=[[],[],[],header.slice(),...rows.map(r=>r.slice()),[]];let invalid=null,formula=null,rich=null,merged=false;
  const slice=(row,col,n,w)=>Array.from({length:n},(_,i)=>Array.from({length:w},(_,j)=>data[row-1+i]?.[col-1+j]??''));
  const sh={data,title,getSheetId:()=>id,getMaxRows:()=>data.length,getRange:(row,col,n,w)=>({getDisplayValues:()=>slice(row,col,n,w).map(r=>r.map(String)),getValues:()=>slice(row,col,n,w),getMergedRanges:()=>merged?[{}]:[],getFormulas:()=>slice(row,col,n,w).map((r,i)=>r.map((v,j)=>formula&&row+i===formula[0]&&col+j===formula[1]?'=x':'')),getDataValidations:()=>slice(row,col,n,w).map((r,i)=>r.map((v,j)=>invalid&&row+i===invalid[0]&&col+j===invalid[1]?{}:null)),getRichTextValues:()=>slice(row,col,n,w).map((r,i)=>r.map((v,j)=>rich&&row+i===rich[0]&&col+j===rich[1]?{getLinkUrl:()=> 'https://example.test',getRuns:()=>[]}:null))}),setValidation:(r,c)=>invalid=[r,c],setFormula:(r,c)=>formula=[r,c],setRich:(r,c)=>rich=[r,c],setMerged:()=>merged=true};return sh;
 };
 const inv=table('Context inventory',1,plan.inventory_headers,plan.inventory_before),ass=table('Assessment register',2,plan.assessment_headers,plan.assessment_identity_before),sheets=[inv,ass];
 const ss={getName:()=>bookName,getId:()=>props.REGISTER_ID,getSheetByName:n=>sheets.find(s=>s.title===n),getSheets:()=>sheets};
 const ctx=vm.createContext({console:{log:()=>{}},PropertiesService:{getScriptProperties:()=>({getProperties:()=>props,getProperty:k=>props[k]})},DriveApp:{getFileById:()=>file},SpreadsheetApp:{openById:()=>ss,flush:()=>{}},LockService:{getScriptLock:()=>({tryLock:()=>{if(!lockAvailable)return false;locked=true;return true;},releaseLock:()=>{locked=false;}})},Utilities:{DigestAlgorithm:{SHA_256:'sha256'},computeDigest:(alg,bytes)=>Array.from(crypto.createHash(alg).update(bytes).digest())},Session:{getEffectiveUser:()=>({getEmail:()=> 'owner@example.test'})},Sheets:{Spreadsheets:{batchUpdate:(body,id)=>{
  assert.equal(id,plan.register_id);batches.push(clone(body.requests));
  for(const q of body.requests){if(q.addSheet){const p=q.addSheet.properties;const log=table(p.title,p.sheetId,[],[]);log.data.splice(0);sheets.push(log);}
   else if(q.updateCells){const u=q.updateCells,r=u.range||u.start,sh=sheets.find(s=>s.getSheetId()===r.sheetId),row=r.startRowIndex??r.rowIndex,col=r.startColumnIndex??r.columnIndex;u.rows.forEach((rr,i)=>{sh.data[row+i]??=[];rr.values.forEach((c,j)=>sh.data[row+i][col+j]=c.userEnteredValue?.stringValue??c.userEnteredValue?.numberValue??'');});}
   else if(q.appendCells){const sh=sheets.find(s=>s.getSheetId()===q.appendCells.sheetId);for(const r of q.appendCells.rows)sh.data.push(r.values.map(c=>c.userEnteredValue?.stringValue??c.userEnteredValue?.numberValue??''));}
   else assert.ok(q.addProtectedRange);
  }
  if(corrupt)inv.data[4][0]='postwrite-corruption';
 }}}});
 for(const name of ['rdm_config.gs','rdm_import.gs','rdm_folder_monitor.gs','inventory_sync.gs'])vm.runInContext(fs.readFileSync(path.join(dir,name),'utf8'),ctx,{filename:name});
 return {inv,ass,props,batches,hash,sheets,preview:()=>vm.runInContext('previewWEEDInventoryUpdate()',ctx),apply:()=>vm.runInContext('applyWEEDInventoryUpdate()',ctx),lock:()=>locked,denyLock:()=>lockAvailable=false,rename:n=>bookName=n,corrupt:()=>corrupt=true};
}
let total=0;function test(name,fn){fn();total++;console.log('PASS '+name);}
const first=original.updates[0], row=original.inventory_before.findIndex(r=>r[1]===first.context_key)+5,col=original.inventory_headers.indexOf(Object.keys(first.changes)[0])+1;
test('preview no writes',()=>{const f=fixture(),o=f.preview();assert.equal(o.status,'Ready for coordinator review');assert.equal(o.eligibleCells,original.summary.eligible_cells);assert.equal(f.batches.length,0);assert.equal(f.lock(),false);});
test('explicit approval required',()=>{const f=fixture();assert.throws(f.apply,/not been explicitly approved/);assert.equal(f.batches.length,0);});
test('TEST only',()=>{const f=fixture();f.props.DEPLOYMENT_MODE='PRODUCTION';assert.throws(f.preview,/TEST-only/);});
test('TEST name required',()=>{const f=fixture();f.rename('WEED production');assert.throws(f.preview,/TEST destination/);});
test('target mismatch',()=>{const f=fixture();f.props.REGISTER_ID='wrong';assert.throws(f.preview,/target register/);});
test('stale inventory blocks',()=>{const f=fixture();f.inv.data[4][12]='new coordinator note';assert.throws(f.preview,/snapshot stale/);});
test('stale assessment identity blocks',()=>{const f=fixture();f.ass.data[4][5]='different URN';assert.throws(f.preview,/Assessment identity snapshot stale/);});
test('row sort allowed',()=>{const f=fixture();f.inv.data.splice(4,original.inventory_before.length,...f.inv.data.slice(4,-1).reverse());assert.equal(f.preview().status,'Ready for coordinator review');});
test('duplicate key blocks',()=>{const f=fixture();f.inv.data[5][1]=f.inv.data[4][1];assert.throws(f.preview,/duplicate key/);});
test('formula blocks',()=>{const f=fixture();f.inv.setFormula(row,col);assert.throws(f.preview,/Unexpected formula/);});
test('merged inventory cells block',()=>{const f=fixture();f.inv.setMerged();assert.throws(f.preview,/Merged cells/);});
test('nonliteral target blocks',()=>{const p=clone(original);const field=Object.keys(first.changes)[0];p.updates[0].changes[field].old='123';p.inventory_before[row-5][col-1]='123';const f=fixture(p);f.inv.data[row-1][col-1]=123;assert.throws(f.preview,/not the expected literal string/);});
test('validation blocks',()=>{const f=fixture();f.inv.setValidation(row,col);assert.throws(f.preview,/data validation/);});
test('rich text blocks',()=>{const f=fixture();f.inv.setRich(row,col);assert.throws(f.preview,/rich-text/);});
test('protected fields rejected',()=>{const p=clone(original);p.updates[0].changes['Context key']={old:first.context_key,new:'changed'};p.summary.eligible_cells++;const f=fixture(p);assert.throws(f.preview,/Protected or nontechnical field/);});
test('wrong old value rejected',()=>{const p=clone(original);p.updates[0].changes[Object.keys(first.changes)[0]].old='wrong';assert.throws(fixture(p).preview,/Invalid old\/new/);});
test('held cannot also be updated',()=>{const p=clone(original);p.held.push({context_key:first.context_key,reasons:'hold'});p.summary.held_contexts++;assert.throws(fixture(p).preview,/Invalid or duplicate update context/);});
test('lock exclusion',()=>{const f=fixture();f.denyLock();assert.throws(f.preview,/Another WEED operation/);});
test('approved atomic write, protected log, verification and replay',()=>{const f=fixture();f.props.INVENTORY_APPROVED_SHA256=f.hash;const before=clone(f.ass.data);const o=f.apply();assert.equal(o.status,'Applied and verified');assert.equal(o.registerModified,true);assert.equal(f.batches.length,1);const q=f.batches[0];assert.equal(q.filter(r=>r.updateCells?.range).length,original.summary.eligible_cells);assert.ok(q.some(r=>r.addProtectedRange));assert.ok(q.some(r=>r.appendCells));assert.deepEqual(f.ass.data,before);for(const u of original.updates){const r=f.inv.data.find(r=>r[1]===u.context_key);for(const [field,d] of Object.entries(u.changes))assert.equal(r[original.inventory_headers.indexOf(field)],d.new);const old=original.inventory_before.find(r=>r[1]===u.context_key);assert.equal(r[12],old[12]);assert.equal(r[13],old[13]);}assert.equal(f.apply().status,'Already matches planned state');assert.equal(f.batches.length,1);});
test('postwrite mismatch reported',()=>{const f=fixture();f.props.INVENTORY_APPROVED_SHA256=f.hash;f.corrupt();assert.throws(f.apply,/Post-write verification failed/);});
console.log(total+' mocked integration tests passed');

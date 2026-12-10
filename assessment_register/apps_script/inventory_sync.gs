/** Step 8b: TEST-only, owner-approved technical metadata updates. Uses rdmConfig/rdmCell. */
const WEED_INV_HEADERS=['Country','Context key','Application label','Group','Context URN','Grid','CRS','Temporal context','Boundary type','Boundary resource URN','Available products','Annotation status','Technical note','Source'];
const WEED_INV_ASSESSMENT=['Assessment ID','Country','Context key','Application label','Product','Context URN','Round'];
const WEED_INV_TECH=['Grid','CRS','Temporal context','Boundary type','Boundary resource URN','Annotation status'];
const WEED_INV_LOG='Inventory sync log';
const WEED_INV_LOG_HEADERS=['Timestamp (UTC)','Plan SHA-256','Drive plan file ID','Register ID','Updated contexts','Updated cells','Held contexts','Status'];
function invAssert(ok,message){if(!ok)throw new Error(message);}
function invEqual(a,b){return JSON.stringify(a)===JSON.stringify(b);}
function invIndex(rows,width,key,label){
 invAssert(Array.isArray(rows),label+': rows required');
 const index=new Map();
 rows.forEach((r,i)=>{
  invAssert(Array.isArray(r)&&r.length===width&&r.every(v=>typeof v==='string'),label+': invalid row '+(i+1));
  invAssert(r[key]&&r[key].trim()===r[key]&&!index.has(r[key]),label+': blank, noncanonical or duplicate key '+r[key]);
  index.set(r[key],r.slice());
 });return index;
}
function invSame(a,b){return a.size===b.size&&Array.from(a).every(([k,r])=>b.has(k)&&invEqual(r,b.get(k)));}
function invValidatePlan(p,registerId){
 invAssert(p&&p.schema==='weed-inventory-update-v1'&&p.deployment_mode==='TEST'&&p.register_id===registerId,'Wrong plan schema, mode or target register');
 invAssert(invEqual(p.inventory_headers,WEED_INV_HEADERS)&&invEqual(p.assessment_headers,WEED_INV_ASSESSMENT),'Plan header mismatch');
 invAssert(p.inputs&&['alignment','geometry_summary','geometry_status','context_geometries','inventory','assessment_register'].every(k=>/^[a-f0-9]{64}$/.test(p.inputs[k])),'Plan missing source hashes');
 const before=invIndex(p.inventory_before,14,1,'Inventory baseline');
 const assessment=invIndex(p.assessment_identity_before,7,0,'Assessment baseline');
 invAssert(before.size>0&&assessment.size>0,'Empty snapshot');
 invAssert(Array.isArray(p.updates)&&Array.isArray(p.held),'Plan updates/held required');
 const after=new Map(Array.from(before,([k,r])=>[k,r.slice()]));
 const held=new Set(), seen=new Set();let cells=0;
 p.held.forEach(h=>{invAssert(h&&typeof h.context_key==='string'&&h.context_key&&!held.has(h.context_key)&&typeof h.reasons==='string'&&h.reasons,'Invalid held context');held.add(h.context_key);});
 p.updates.forEach(u=>{
  invAssert(u&&typeof u.context_key==='string'&&before.has(u.context_key)&&!seen.has(u.context_key)&&!held.has(u.context_key),'Invalid or duplicate update context');seen.add(u.context_key);
  const r=before.get(u.context_key), dest=after.get(u.context_key);
  invAssert(['New','LL2'].includes(r[3])&&r[4]&&!r[4].startsWith('esa.aries.contexts_national.'),'National/unrecognised context cannot be updated');
  invAssert(u.changes&&typeof u.changes==='object'&&!Array.isArray(u.changes)&&Object.keys(u.changes).length>0,'Empty or invalid change');
  Object.entries(u.changes).forEach(([f,d])=>{
   invAssert(WEED_INV_TECH.includes(f),'Protected or nontechnical field: '+f);
   const j=WEED_INV_HEADERS.indexOf(f);
   invAssert(d&&typeof d.old==='string'&&typeof d.new==='string'&&d.new.trim()&&d.old!==d.new&&d.old===r[j],'Invalid old/new value: '+u.context_key+'/'+f);
   if(f==='Annotation status')invAssert(d.new==='Annotation found','Unresolved annotation cannot be applied');
   dest[j]=d.new;cells++;
  });
  invAssert(dest[11]==='Annotation found','Resulting annotation must be resolved');
 });
 invAssert(p.summary&&p.summary.baseline_contexts===before.size&&p.summary.existing_assessments===assessment.size&&p.summary.eligible_contexts===seen.size&&p.summary.eligible_cells===cells&&p.summary.held_contexts===held.size&&p.summary.assessment_ids_created===0&&p.summary.register_modified===false,'Plan summary mismatch');
 return {before,after,assessment,cells};
}
function invRead(ss,name,headers,key,inspect){
 const sh=ss.getSheetByName(name);invAssert(sh,'Missing tab: '+name);
 const actual=sh.getRange(4,1,1,headers.length).getDisplayValues()[0];
 const model=name==='Assessment register'&&headers[4]==='Product'&&actual[4]==='Model'&&!actual.includes('Product')&&actual.filter(v=>v==='Model').length===1;
 invAssert(headers.every((v,i)=>v===actual[i]||(model&&i===4)),'Unexpected headers: '+name);
 const count=sh.getMaxRows()-4;invAssert(count>0,'No data rows: '+name);
 const range=sh.getRange(5,1,count,headers.length),values=range.getDisplayValues();
 const formulas=inspect?range.getFormulas():null,validations=inspect?range.getDataValidations():null,rich=inspect?range.getRichTextValues():null,raw=inspect?range.getValues():null;
 if(inspect)invAssert(range.getMergedRanges().length===0,'Merged cells in inventory data area require review');
 const rows=[],positions=new Map();
 values.forEach((r,i)=>{
  if(inspect)invAssert(!formulas[i].some(Boolean),'Unexpected formula in inventory row '+(i+5));
  if(r.every(v=>v===''))return;
  rows.push(r);positions.set(r[key],i);
 });
 return {sh,index:invIndex(rows,headers.length,key,name),positions,validations,rich,raw};
}
function invBuildRequests(p,state,live){
 invAssert(invSame(state.before,live.index),'Inventory snapshot stale: export fresh CSVs and regenerate plan');
 const requests=[];
 p.updates.forEach(u=>{
  const i=live.positions.get(u.context_key);
  Object.entries(u.changes).forEach(([f,d])=>{
   const j=WEED_INV_HEADERS.indexOf(f),rich=live.rich[i][j];
   invAssert(typeof live.raw[i][j]==='string'&&live.raw[i][j]===d.old,'Target is not the expected literal string; review '+u.context_key+'/'+f);
   invAssert(!live.validations[i][j],'Target has data validation; review '+u.context_key+'/'+f);
   invAssert(!rich||(!rich.getLinkUrl()&&rich.getRuns().length<=1),'Target has rich-text/link structure; review '+u.context_key+'/'+f);
   requests.push({updateCells:{range:{sheetId:live.sh.getSheetId(),startRowIndex:i+4,endRowIndex:i+5,startColumnIndex:j,endColumnIndex:j+1},rows:[{values:[rdmCell(d.new)]}],fields:'userEnteredValue'}});
  });
 });
 invAssert(requests.length===state.cells,'Unexpected write count');return requests;
}
function invAuditRequests(ss,hash,fileId,p){
 const sh=ss.getSheetByName(WEED_INV_LOG),requests=[];let id;
 if(sh){
  id=sh.getSheetId();invAssert(invEqual(sh.getRange(1,1,1,WEED_INV_LOG_HEADERS.length).getDisplayValues()[0],WEED_INV_LOG_HEADERS),'Inventory sync log header mismatch');
  invAssert(sh.getProtections(SpreadsheetApp.ProtectionType.SHEET).some(x=>!x.isWarningOnly()&&!x.canDomainEdit()&&x.getUnprotectedRanges().length===0),'Inventory sync log protection missing or relaxed');
 }else{
  const ids=new Set(ss.getSheets().map(s=>s.getSheetId()));id=20260801;while(ids.has(id))id++;
  const email=Session.getEffectiveUser().getEmail();invAssert(email,'Effective coordinator email required for protected audit log');
  requests.push({addSheet:{properties:{sheetId:id,title:WEED_INV_LOG,gridProperties:{rowCount:1000,columnCount:WEED_INV_LOG_HEADERS.length,frozenRowCount:1}}}});
  requests.push({updateCells:{start:{sheetId:id,rowIndex:0,columnIndex:0},rows:[{values:WEED_INV_LOG_HEADERS.map(rdmCell)}],fields:'userEnteredValue'}});
  requests.push({addProtectedRange:{protectedRange:{range:{sheetId:id},description:'WEED inventory sync audit',warningOnly:false,editors:{users:[email],domainUsersCanEdit:false}}}});
 }
 const row=[new Date().toISOString(),hash,fileId,p.register_id,p.summary.eligible_contexts,p.summary.eligible_cells,p.summary.held_contexts,'Applied'];
 requests.push({appendCells:{sheetId:id,rows:[{values:row.map(rdmCell)}],fields:'userEnteredValue'}});return requests;
}
function invRun(commit){
 const cfg=rdmConfig(),props=PropertiesService.getScriptProperties(),fileId=props.getProperty('INVENTORY_PLAN_FILE_ID');
 invAssert(cfg.mode==='TEST','Inventory update pilot is TEST-only');invAssert(fileId,'Set INVENTORY_PLAN_FILE_ID');
 const ss=SpreadsheetApp.openById(cfg.registerId);invAssert(/\bTEST\b/i.test(ss.getName()),'TEST destination name required');
 const lock=LockService.getScriptLock();invAssert(lock.tryLock(1000),'Another WEED operation is active');
 try{
  const file=DriveApp.getFileById(fileId),blob=file.getBlob();
  const hash=Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,blob.getBytes()).map(b=>('0'+(b&255).toString(16)).slice(-2)).join('');
  if(commit)invAssert(props.getProperty('INVENTORY_APPROVED_SHA256')===hash,'Plan SHA-256 has not been explicitly approved');
  const p=JSON.parse(blob.getDataAsString('UTF-8')),state=invValidatePlan(p,ss.getId());
  const read=()=>({live:invRead(ss,'Context inventory',WEED_INV_HEADERS,1,true),ass:invRead(ss,'Assessment register',WEED_INV_ASSESSMENT,0,false)});
  let {live,ass}=read();
  invAssert(invSame(state.assessment,ass.index),'Assessment identity snapshot stale: regenerate plan');
  const out={mode:'TEST',registerId:ss.getId(),planSha256:hash,eligibleContexts:p.summary.eligible_contexts,eligibleCells:state.cells,heldContexts:p.summary.held_contexts,assessmentIdsCreated:0,registerModified:false};
  if(invSame(state.after,live.index)){
   out.status=state.cells?'Already matches planned state':'No eligible changes';console.log(JSON.stringify(out,null,2));return out;
  }
  let requests=invBuildRequests(p,state,live);
  if(!commit){out.status='Ready for coordinator review';console.log(JSON.stringify(out,null,2));return out;}
  // Re-read immediately before writing: lock serialises this Apps Script project, not manual spreadsheet edits.
  const audit=invAuditRequests(ss,hash,fileId,p);
  ({live,ass}=read());invAssert(invSame(state.assessment,ass.index),'Assessment identity changed before apply');requests=invBuildRequests(p,state,live);
  invAssert(rdmHash(file)===hash,'Plan file changed before apply');
  Sheets.Spreadsheets.batchUpdate({requests:[...requests,...audit]},ss.getId());
  SpreadsheetApp.flush();
  const verified=read();invAssert(invSame(state.after,verified.live.index)&&invSame(state.assessment,verified.ass.index),'Post-write verification failed; inspect register and audit log before retrying');
  out.status='Applied and verified';out.registerModified=true;console.log(JSON.stringify(out,null,2));return out;
 }finally{lock.releaseLock();}
}
function previewWEEDInventoryUpdate(){return invRun(false);}
function applyWEEDInventoryUpdate(){return invRun(true);}

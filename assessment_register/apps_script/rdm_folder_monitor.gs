/** Standalone, owner-controlled deployment. No triggers are installed automatically. */
const RDM_LOG='RDM imports';
const RDM_LOG_HEADERS=['Timestamp','Drive file ID','File modified (UTC)','SHA-256','Run ID','Validation ID','Assessment ID','Country','Product','Map year','Map version','Validation method','Method source','Area definition','Tile IDs','Source link','Status','Details','Configuration revision','Importer version','New quantitative','New findings','New reference reviews'];
const RDM_DONE=['Imported','Already imported'];
function rdmLogSheet(ss,create){
 let s=ss.getSheetByName(RDM_LOG);
 if(!s&&create){s=ss.insertSheet(RDM_LOG);s.getRange(1,1,1,RDM_LOG_HEADERS.length).setValues([RDM_LOG_HEADERS]).setFontWeight('bold').setBackground('#24445c').setFontColor('#ffffff');s.setFrozenRows(1);s.setColumnWidth(18,450);s.setColumnWidth(16,250);const p=s.protect().setDescription('WEED automated import log');const me=Session.getEffectiveUser();p.addEditor(me);p.getEditors().forEach(e=>{if(e.getEmail()!==me.getEmail())p.removeEditor(e);});if(p.canDomainEdit())p.setDomainEdit(false);}
 if(s){const h=s.getRange(1,1,1,RDM_LOG_HEADERS.length).getDisplayValues()[0];if(RDM_LOG_HEADERS.some((v,i)=>v!==h[i]))rdmFail('Unexpected RDM imports headers');}return s;
}
function rdmLogRead(s){return s&&s.getLastRow()>1?s.getRange(2,1,s.getLastRow()-1,RDM_LOG_HEADERS.length).getValues():[];}
function rdmCell(v){return v===null||v===undefined||v===''?{}:{userEnteredValue:typeof v==='number'?{numberValue:v}:{stringValue:String(v)}};}
function rdmLogRequest(s,row){return {appendCells:{sheetId:s.getSheetId(),rows:[{values:row.map(rdmCell)}],fields:'userEnteredValue'}};}
function rdmHash(file){return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,file.getBlob().getBytes()).map(b=>('0'+(b&255).toString(16)).slice(-2)).join('');}
function rdmRules(cfg){if(!cfg.associationFileId)return {};const f=DriveApp.getFileById(cfg.associationFileId);const r=JSON.parse(f.getBlob().getDataAsString());if(!r||typeof r!=='object'||Array.isArray(r)||['runs','areas'].some(k=>r[k]!==undefined&&!Array.isArray(r[k])))rdmFail('Invalid association configuration');return r;}
function rdmScan(commit){
 const cfg=rdmConfig(),ss=SpreadsheetApp.openById(cfg.registerId);rdmAssertRegister(cfg,ss);const lock=LockService.getScriptLock();if(!lock.tryLock(1000)){console.log('Another folder scan is active');return [];}
 try{
 const rules=rdmRules(cfg),overlay=rdmApprovedOverlay(cfg,ss,rules),revision=cfg.revision+':'+RDM_IMPORT.version+(overlay?':'+overlay.sha:''),log=rdmLogSheet(ss,commit),history=rdmLogRead(log),files=DriveApp.getFolderById(cfg.folderId).getFiles(),out=[];let processed=0;const start=Date.now();
 while(files.hasNext()&&processed<5&&Date.now()-start<180000){
 const file=files.next(),name=file.getName(),id=file.getId(),modified=file.getLastUpdated().toISOString(),url='https://drive.google.com/file/d/'+id+'/view';
 if(cfg.fileIds?.length&&!cfg.fileIds.includes(id))continue;
 if(file.getMimeType()!=='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')continue;
 const previous=history.filter(r=>rdmText(r[1])===id).slice(-1)[0];if(previous&&rdmText(previous[2])===modified&&(RDM_DONE.includes(previous[16])||rdmText(previous[18])===revision))continue;
 processed++;let p=null,assoc=null,hash='',plan=null,status='Failed',detail='',run='',exportKey='';
 try{
 const identity=rdmExportIdentity(name);run=identity.runId;exportKey=identity.exportKey;hash=rdmHash(file);
 // Full timestamp and suffix are provisionally accepted as the run ID.
 if(exportKey)p=rdmParse(rdmSource(url).data,{runId:run});
 if(history.some(r=>RDM_DONE.includes(r[16])&&rdmText(r[3])===hash&&rdmText(r[4])!==run))rdmFail('Identical source already imported under a different run ID');
 const prior=history.filter(r=>rdmText(r[4])===run&&RDM_DONE.includes(r[16]));
 if(prior.some(r=>rdmText(r[3])!==hash)) {status='Requires review';detail='Run ID already imported with a different file hash; do not overwrite.';}
 else if(prior.length){status='Already imported';detail='Identical file content for existing run';assoc={validationId:prior[0][5],assessmentId:prior[0][6],country:prior[0][7]};p={model:{product:prior[0][8],year:prior[0][9],version:prior[0][10]},method:prior[0][11],methodSource:prior[0][12],areaType:prior[0][13],tiles:rdmText(prior[0][14]).split(', ')};}
 else{
 if(!p){const src=rdmSource(url);p=rdmParse(src.data,{runId:run});}assoc=rdmAssociateWithApproval(p,rules,overlay,ss,identity,hash,name);
 if(overlay?.plan.rules.some(r=>r.runId===p.runId)&&rdmHash(file)!==hash)rdmFail('Approved source changed during parsing');
 if(assoc.status!=='Matched'){status=assoc.status;detail=assoc.reason+'; verified matrix totals '+p.levels.map(l=>l.total).join('/');}
 else{
 const a=rdmReadTable(ss,'Assessment register').values.filter(r=>rdmText(r[0])===assoc.assessmentId);
 if(a.length!==1||rdmText(a[0][1])!==assoc.country)rdmFail('Approved country/assessment does not match register');
 const date=p.validationDate;let validationDate='';if(date){const s=date.slice(0,10),d=new Date(s+'T00:00:00Z');if(!/^\d{4}-\d{2}-\d{2}$/.test(s)||!Number.isFinite(d.getTime())||d.toISOString().slice(0,10)!==s)rdmFail('Invalid Validation Date');validationDate=d.getTime()/86400000+25569;}
 plan=rdmPlan(ss,p,{runId:run,assessmentId:assoc.assessmentId,url,validationDate,approvedRule:assoc.approvedRule});
 const n=Object.values(plan.summary).reduce((a,b)=>a+b.new,0);status=n?'Imported':'Already imported';detail=[assoc.source,...(plan.metadataFilled.length?['Filled blank assessment metadata: '+plan.metadataFilled.join(', ')]:[]),...plan.warnings].join('; ');
 }
 }
 }catch(e){status='Requires review';detail=String(e.message||e);plan=null;}
 const row=[new Date().toISOString(),id,modified,hash,run,assoc?.validationId||'',assoc?.assessmentId||'',assoc?.country||'',p?.model.product||'',p?.model.year||'',p?.model.version||'',p?.method||'',p?.methodSource||'',p?.areaType||'',p?.tiles.join(', ')||'',url,status,detail.slice(0,45000),revision,RDM_IMPORT.version+(overlay?'+8c':''),plan?.summary['Quantitative results'].new||0,plan?.summary.Findings.new||0,plan?.summary['Reference review'].new||0];
 if(commit){if(file.getLastUpdated().toISOString()!==modified)rdmFail('Source changed during scan; retry on next run');const requests=[...(plan?.requests||[]),rdmLogRequest(log,row)];Sheets.Spreadsheets.batchUpdate({requests},ss.getId());history.push(row);}
 out.push({file:name,run,exportKey,status,detail,methodSource:p?.methodSource,summary:plan?.summary||null,metadataToFill:plan?.metadataFilled||[],method:p?.method,area:p?.areaType,validationId:assoc?.validationId||''});
 }
 console.log(JSON.stringify(out,null,2));return out;
 }finally{lock.releaseLock();}
}
function previewRDMFolder(){return rdmScan(false);}
function processRDMFolder(){return rdmScan(true);}
function installRDMFolderTrigger(){
 const cfg=rdmConfig();if(cfg.mode!=='PRODUCTION')rdmFail('Trigger installation requires explicit PRODUCTION mode; run test manually first.');
 if(ScriptApp.getProjectTriggers().some(t=>t.getHandlerFunction()==='processRDMFolder'))rdmFail('Trigger already installed');
 ScriptApp.newTrigger('processRDMFolder').timeBased().everyMinutes(5).create();
}
function removeRDMFolderTrigger(){ScriptApp.getProjectTriggers().filter(t=>t.getHandlerFunction()==='processRDMFolder').forEach(t=>ScriptApp.deleteTrigger(t));}

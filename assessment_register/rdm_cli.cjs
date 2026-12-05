#!/usr/bin/env node
'use strict';
// Local Apps Script API runner. Writes require a guarded, reviewed plan.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const ROOT = __dirname;
const {MODES, configPath, readPins} = require('./targets.cjs');
const FUNCTIONS = {'preview-approvals':'previewWEEDAssociationApprovals','preview-import':'previewRDMFolder','guarded-preview':'previewWEEDGuardedImport','import':'processWEEDGuardedImport'};
const TABLES = ['Quantitative results','Findings','Reference review'];
const SHA = /^[a-f0-9]{64}$/;
const ID = /^[A-Za-z0-9_-]+$/;
class CliError extends Error {}
function check(ok,msg){ if(!ok) throw new CliError(msg); }
const USAGE='Usage:\n  node rdm_cli.cjs preview-approvals|preview-import|audit-deployment --mode TEST|PRODUCTION\n  node rdm_cli.cjs guarded-preview --mode TEST|PRODUCTION --report <preview.json>\n  node rdm_cli.cjs import --mode TEST|PRODUCTION --plan <guarded-plan.json> --confirm';
function parseArgs(args){
  if(args.length===1 && ['--help','-h'].includes(args[0])) return null;
  check(args.length>=3 && (Object.hasOwn(FUNCTIONS,args[0])||args[0]==='audit-deployment') && args[1]==='--mode', USAGE);
  const command=args[0],mode=args[2].toUpperCase();check(Object.hasOwn(MODES,mode),'Invalid deployment mode');
  if(command==='guarded-preview'){check(args.length===5&&args[3]==='--report'&&args[4],USAGE);return {command,mode,file:args[4]};}
  if(command==='import'){check(args.length===6&&args[3]==='--plan'&&args[4]&&args[5]==='--confirm',USAGE);return {command,mode,file:args[4]};}
  check(args.length===3,USAGE);return {command,mode};
}
function readJson(file){
  try {return JSON.parse(fs.readFileSync(file,'utf8').replace(/^\uFEFF/,''));}
  catch {throw new CliError('Cannot read valid JSON from '+path.basename(file));}
}
function validateConfig(config,mode,pins){
  const target=pins?.[mode];
  check(config && config.mode===mode && target && config.registerId===target.registerId,'Configuration mode or register ID does not match expected target');
  check(typeof config.deploymentId==='string' && ID.test(config.deploymentId),'Missing or invalid API deployment ID');
  check(config.scriptId===target.scriptId,'Script project ID does not match expected target');
  return {...config,profile:MODES[mode].profile,testFolder:pins.TEST.uploadFolderId};
}
function validateApproval(result,config){
  check(result && result.mode===config.mode && result.registerId===config.registerId,'Remote deployment mode or register ID mismatch');
  check(result.registerModified===false && result.assessmentIdsCreated===0,'Unexpected approval preview mutation indicators');
  check(SHA.test(result.reviewSha256||'') && SHA.test(result.legacyRulesSha256||''),'Missing approval/legacy checksum');
  check(Number.isSafeInteger(result.approvedRules) && result.approvedRules>=0 && typeof result.enabled==='boolean','Invalid approval preview response');
  return result;
}
function unwrap(operation){
  check(operation && operation.done===true,'Execution did not return a completed operation. Do not retry writes automatically.');
  // Report only the bounded, sanitized Apps Script execution error and stack,
  // never transport request objects, OAuth headers or the entire response.
  if(operation.error){
    const clean=value=>String(value??'').replace(/Bearer\s+[^\s]+/gi,'Bearer [REDACTED]').replace(/ya29\.[A-Za-z0-9_.-]+/g,'[REDACTED]').replace(/(?:access_token|refresh_token|client_secret|authorization)\s*[=:]\s*[^\s,;]+/gi,'[REDACTED]').replace(/[\r\n]+/g,' ').slice(0,1200);
    const detail=Array.isArray(operation.error.details)?operation.error.details.find(x=>typeof x?.errorMessage==='string'):null;
    const stack=Array.isArray(detail?.scriptStackTraceElements)?detail.scriptStackTraceElements.slice(0,12).map(x=>clean(x.function)+':'+clean(x.lineNumber)).join(' <- '):'';
    throw new CliError('Apps Script returned an execution error'+(detail?.errorMessage?': '+clean(detail.errorMessage):operation.error.message?': '+clean(operation.error.message):'')+(stack?' ['+stack+']':''));
  }
  check(operation.response && Object.hasOwn(operation.response,'result'),'Missing execution result');
  return operation.response.result;
}
function summarize(rows){
  check(Array.isArray(rows),'Expected an array of importer preview results');
  const totals=Object.fromEntries(TABLES.map(t=>[t,{new:0,skipped:0}]));
  const statuses={};
  for(const row of rows){
    check(row && typeof row.status==='string' && ['Imported','Already imported','Requires review','Failed'].includes(row.status),'Unexpected importer preview status');
    statuses[row.status]=(statuses[row.status]||0)+1;
    if(row.summary==null){check(row.status!=='Imported','Import candidate has no row summary');continue;}
    for(const t of TABLES){
      const s=row.summary[t];check(s && ['new','skipped'].every(k=>Number.isSafeInteger(s[k])&&s[k]>=0),'Invalid row counts in '+t);
      totals[t].new+=s.new;totals[t].skipped+=s.skipped;
    }
  }
  return {filesScanned:rows.length,statuses,totals,requiresReview:rows.some(r=>r.status==='Requires review'||r.status==='Failed'),empty:rows.length===0};
}
async function execute(command,config,call){
  check(['preview-approvals','preview-import'].includes(command),'Invalid preview command');
  const approvals=validateApproval(await call(FUNCTIONS['preview-approvals']),config);
  const report={schema:'weed-rdm-cli-preview-v1',timestamp:new Date().toISOString(),mode:config.mode,registerId:config.registerId,deploymentId:config.deploymentId,command,readOnlyRegister:true,approvals};
  if(command==='preview-import'){
    check(approvals.enabled && approvals.approvedRules>0,'Approval overlay is not active; importer preview blocked');
    const rows=await call(FUNCTIONS[command]);
    report.importPreview=rows;report.summary=summarize(rows);
    // Detect a changed approval between calls; this is not an atomic snapshot.
    const after=validateApproval(await call(FUNCTIONS['preview-approvals']),config);
    check(after.enabled && after.reviewSha256===approvals.reviewSha256 && after.legacyRulesSha256===approvals.legacyRulesSha256 && after.approvedRules===approvals.approvedRules,'Approval configuration changed during preview');
  }
  return report;
}
function countsEqual(a,b){return TABLES.every(t=>['new','skipped'].every(k=>a?.[t]?.[k]===b?.[t]?.[k]));}
function reportTarget(report,config){check(report&&report.mode===config.mode&&report.registerId===config.registerId&&report.deploymentId===config.deploymentId,'Saved report target does not match local configuration');}
function validateRows(rows,ids,kind){
  check(Array.isArray(rows)&&rows.length===ids.length,'Unexpected guarded run count');const seen=new Set(),fileIds=new Set();
  for(const row of rows){check(row&&ids.includes(row.run)&&!seen.has(row.run)&&typeof row.fileId==='string'&&ID.test(row.fileId)&&!fileIds.has(row.fileId)&&SHA.test(row.sourceSha256||'')&&typeof row.file==='string'&&row.file&&typeof row.assessmentId==='string'&&row.assessmentId&&['Onsite','Offsite'].includes(row.method),'Invalid guarded source identity');seen.add(row.run);fileIds.add(row.fileId);check(row.status===kind,'Unexpected guarded status: '+row.status);for(const t of TABLES)check(['new','skipped'].every(k=>Number.isSafeInteger(row.summary?.[t]?.[k])&&row.summary[t][k]>=0),'Invalid guarded row counts');}
}
function validateGuardPlan(plan,config,spec,kind='Ready for import'){
  check(plan&&plan.schema==='weed-rdm-guarded-plan-v1'&&plan.mode===config.mode&&plan.registerId===config.registerId&&plan.uploadFolderId===spec.uploadFolderId&&plan.reviewSha256===spec.reviewSha256&&plan.legacyRulesSha256===spec.legacyRulesSha256&&JSON.stringify(plan.runIds)===JSON.stringify(spec.runIds)&&SHA.test(plan.planSha256||'')&&SHA.test(plan.registerStateSha256||'')&&plan.registerModified===false&&Number.isSafeInteger(plan.metadataCells)&&plan.metadataCells>=0,'Invalid guarded plan or changed target/approval');validateRows(plan.rows,spec.runIds,kind);return plan;
}
function folderTarget(config){check(typeof config.uploadFolderId==='string'&&ID.test(config.uploadFolderId),'Set uploadFolderId explicitly in local configuration');return config.uploadFolderId;}
function specFromPreview(report,config){
  reportTarget(report,config);check(report.schema==='weed-rdm-cli-preview-v1'&&report.command==='preview-import'&&report.readOnlyRegister===true,'Use a successful importer preview report');const a=validateApproval(report.approvals,config);check(a.enabled&&a.approvedRules>0,'Approval not active');const rows=report.importPreview;const summary=summarize(rows);check(!summary.requiresReview&&!summary.empty&&rows.length<=5&&rows.every(r=>r.status==='Imported'&&typeof r.run==='string'&&r.run.length&&typeof r.file==='string'&&r.file),'Preview must contain only new import candidates');const runIds=rows.map(r=>r.run);check(new Set(runIds).size===runIds.length,'Duplicate preview run');return {mode:config.mode,registerId:config.registerId,uploadFolderId:folderTarget(config),reviewSha256:a.reviewSha256,legacyRulesSha256:a.legacyRulesSha256,runIds};
}
function specFromPlan(report,config){
  reportTarget(report,config);check(report.schema==='weed-rdm-cli-guarded-v1'&&report.command==='guarded-preview','Use a guarded-preview report, not a folder preview');const p=report.plan;check(p&&Array.isArray(p.runIds)&&p.runIds.length>0&&p.runIds.length<=5&&new Set(p.runIds).size===p.runIds.length&&p.runIds.every(x=>typeof x==='string'&&x)&&SHA.test(p.reviewSha256||'')&&SHA.test(p.legacyRulesSha256||''),'Invalid saved guarded plan');const spec={mode:config.mode,registerId:config.registerId,uploadFolderId:folderTarget(config),reviewSha256:p.reviewSha256,legacyRulesSha256:p.legacyRulesSha256,runIds:p.runIds,planSha256:p.planSha256,allowTestSourceForProduction:config.allowTestSourceForProduction===true};validateGuardPlan(p,config,spec);return spec;
}
async function guardedPreview(report,config,call){
  const spec=specFromPreview(report,config);const p=validateGuardPlan(await call(FUNCTIONS['guarded-preview'],spec),config,spec);
  for(const r of p.rows){const original=report.importPreview.find(x=>x.run===r.run);check(r.file===original.file&&r.method===original.method&&countsEqual(r.summary,original.summary),'Guarded plan differs from reviewed preview; regenerate preview');}
  return {schema:'weed-rdm-cli-guarded-v1',timestamp:new Date().toISOString(),mode:config.mode,registerId:config.registerId,deploymentId:config.deploymentId,command:'guarded-preview',plan:p};
}
async function guardedImport(report,config,call,save){
  const spec=specFromPlan(report,config);check(config.mode!=='PRODUCTION'||(typeof config.testFolder==='string'&&ID.test(config.testFolder)&&(spec.uploadFolderId!==config.testFolder||spec.allowTestSourceForProduction)),'Production write from known TEST upload folder needs explicit opt-in');const output={schema:'weed-rdm-cli-execution-v1',timestamp:new Date().toISOString(),mode:config.mode,registerId:config.registerId,deploymentId:config.deploymentId,command:'import',planSha256:spec.planSha256,runIds:spec.runIds,status:'Execution requested; outcome unknown until verified'};save(output,'attempt');
  const result=await call(FUNCTIONS.import,spec);output.result=result;output.status='Write response received; verification pending';save(output,'response');
  check(result&&result.mode===config.mode&&result.registerId===config.registerId&&result.uploadFolderId===spec.uploadFolderId&&result.planSha256===spec.planSha256&&result.reviewSha256===spec.reviewSha256&&result.legacyRulesSha256===spec.legacyRulesSha256&&result.registerModified===true&&result.verified===true,'Import response not fully verified; inspect the saved report and register, do not retry');validateRows(result.rows,spec.runIds,'Imported');
  for(const row of result.rows){const p=report.plan.rows.find(r=>r.run===row.run);check(row.fileId===p.fileId&&row.sourceSha256===p.sourceSha256&&row.assessmentId===p.assessmentId&&countsEqual(row.summary,p.summary),'Import result differs from plan; do not retry');}
  // Read-only duplicate check, never repeat a write automatically.
  const after=validateGuardPlan(await call(FUNCTIONS['guarded-preview'],spec),config,spec,'Already imported');check(after.metadataCells===0&&after.rows.every(r=>{const before=report.plan.rows.find(p=>p.run===r.run);return r.fileId===before.fileId&&r.sourceSha256===before.sourceSha256&&r.assessmentId===before.assessmentId&&TABLES.every(t=>r.summary[t].new===0&&r.summary[t].skipped===before.summary[t].new+before.summary[t].skipped);}), 'Duplicate prevention verification failed; do not retry');output.duplicateCheck=after;output.status='Imported and verified; repeat preview has zero new rows';return output;
}
function makeAuth(credentials){
  let google;
  try {({google}=require('googleapis'));}
  catch {throw new CliError('googleapis unavailable; restore local npm dependencies with npm ci');}
  // Reuse the same clasp token format and auth construction that passed the live API probe.
  check(credentials && typeof credentials==='object','Named OAuth credentials not found in project-local .clasprc.json');
  let auth;
  try {auth=new google.auth.GoogleAuth().fromJSON(credentials);auth.setCredentials(credentials);}
  catch {throw new CliError('Cannot initialise the named OAuth profile; verify local clasp authentication');}
  return auth;
}
function makeCall(config,credentials){
  const auth=makeAuth(credentials);
  return async function call(fn,params){
    check(Object.values(FUNCTIONS).includes(fn),'Remote function is not allowlisted');
    let response;
    try {response=await auth.request({url:`https://script.googleapis.com/v1/scripts/${config.deploymentId}:run`,method:'POST',data:{function:fn,devMode:false,...(params?{parameters:[params]}:{})},retry:false,timeout:420000});}
    catch(e){const status=e.response?.status;throw new CliError('Apps Script API request failed'+(Number.isInteger(status)?' (HTTP '+status+')':'')+'; verify credentials, deployment and Apps Script Executions');}
    return unwrap(response.data);
  };
}
function canonical(value){if(Array.isArray(value))return value.map(canonical);if(value&&typeof value==='object')return Object.fromEntries(Object.keys(value).sort().map(k=>[k,canonical(value[k])]));return value;}
function sourceHash(type,source){check(typeof source==='string','Invalid source response');let s=source.replace(/^\uFEFF/,'').replace(/\r\n/g,'\n').replace(/\n+$/,'');if(type==='JSON')s=JSON.stringify(canonical(JSON.parse(s)));return crypto.createHash('sha256').update(s).digest('hex');}
function sourceMap(files){const m=new Map();check(Array.isArray(files),'Missing project source list');for(const f of files){check(f&&typeof f.name==='string'&&['SERVER_JS','JSON','HTML'].includes(f.type)&&!m.has(f.name+'|'+f.type),'Invalid or duplicate project source file');m.set(f.name+'|'+f.type,{name:f.name,type:f.type,sha256:sourceHash(f.type,f.source)});}return m;}
function localSources(){const dir=path.join(ROOT,'apps_script');const files=[];for(const entry of fs.readdirSync(dir,{withFileTypes:true})){if(!entry.isFile()||entry.name==='setup_google_sheets.gs')continue;const ext=path.extname(entry.name),type=ext==='.gs'?'SERVER_JS':entry.name==='appsscript.json'?'JSON':null;if(!type)continue;files.push({name:path.basename(entry.name,ext),type,source:fs.readFileSync(path.join(dir,entry.name),'utf8')});}return files;}
async function auditDeployment(config,get,local,pins){
  check(typeof config.scriptId==='string'&&config.scriptId===pins?.[config.mode]?.scriptId,'Script project ID does not match expected target');const p='projects/'+config.scriptId,d=await get(p+'/deployments/'+config.deploymentId);
  check(d?.deploymentId===config.deploymentId&&d.deploymentConfig?.scriptId===config.scriptId&&Number.isSafeInteger(d.deploymentConfig.versionNumber)&&d.deploymentConfig.versionNumber>0&&d.entryPoints?.some(e=>e.entryPointType==='EXECUTION_API'),'Unexpected deployment or non-executable version');
  const [head,deployed]=await Promise.all([get(p+'/content'),get(p+'/content?versionNumber='+d.deploymentConfig.versionNumber)]);
  check(head?.scriptId===config.scriptId&&deployed?.scriptId===config.scriptId,'Source response targets wrong script');const maps=[sourceMap(local),sourceMap(head.files),sourceMap(deployed.files)];const keys=[...new Set(maps.flatMap(m=>[...m.keys()]))].sort();
  const files=keys.map(k=>{const [l,h,v]=maps.map(m=>m.get(k));return {name:(l||h||v).name,type:(l||h||v).type,localSha256:l?.sha256||null,headSha256:h?.sha256||null,deployedSha256:v?.sha256||null,localVsHead:!l?'remote-only':!h?'local-only':l.sha256===h.sha256?'same':'different',headVsDeployed:!h&&!v?'not-present':!h?'deployed-only':!v?'head-only':h.sha256===v.sha256?'same':'different'};});
  return {schema:'weed-rdm-deployment-audit-v1',timestamp:new Date().toISOString(),mode:config.mode,registerId:config.registerId,scriptId:config.scriptId,deploymentId:config.deploymentId,command:'audit-deployment',deployedVersion:d.deploymentConfig.versionNumber,entryPoints:d.entryPoints.map(e=>e.entryPointType),headMatchesDeployment:files.every(f=>f.headVsDeployed==='same'||(!f.headSha256&&!f.deployedSha256)),files,readOnly:true};
}
function makeGet(credentials){const auth=makeAuth(credentials);return async relative=>{try {const r=await auth.request({url:'https://script.googleapis.com/v1/'+relative,method:'GET',retry:false,timeout:60000});return r.data;}catch(e){const status=e.response?.status;throw new CliError('Read-only Apps Script project API request failed'+(Number.isInteger(status)?' (HTTP '+status+')':'')+'; verify project access and Apps Script API permissions');}};}
function saveReport(report,suffix=''){
  const dir=path.join(ROOT,'_output','rdm_cli');fs.mkdirSync(dir,{recursive:true});
  const file=path.join(dir,`${report.mode.toLowerCase()}-${report.command}-${report.timestamp.replace(/[:.]/g,'-')}${suffix?'-'+suffix:''}.json`);
  fs.writeFileSync(file,JSON.stringify(report,null,2)+'\n',{flag:'wx',mode:0o600});console.error('Local report: '+file);
}
async function main(args){
  const options=parseArgs(args);if(!options){console.log(USAGE);return;}
  const pins=readPins();
  const config=validateConfig(readJson(configPath(MODES[options.mode].file)),options.mode,pins);
  const store=readJson(configPath('.clasprc.json')),credentials=store.tokens?.[config.profile];
  if(options.command==='audit-deployment'){const report=await auditDeployment(config,makeGet(credentials),localSources(),pins);saveReport(report);console.log(JSON.stringify(report,null,2));return;}
  const call=makeCall(config,credentials);
  const report=options.command==='guarded-preview'?await guardedPreview(readJson(options.file),config,call):options.command==='import'?await guardedImport(readJson(options.file),config,call,saveReport):await execute(options.command,config,call);
  saveReport(report);console.log(JSON.stringify(report,null,2));if(report.summary?.requiresReview)process.exitCode=2;
}
if(require.main===module)main(process.argv.slice(2)).catch(e=>{console.error(e instanceof CliError?e.message:'Unexpected local CLI error. If import was requested, inspect saved reports and the register before retrying.');process.exitCode=1;});
module.exports={parseArgs,validateConfig,validateApproval,unwrap,summarize,execute,guardedPreview,guardedImport,specFromPreview,specFromPlan,validateGuardPlan,auditDeployment,sourceHash};

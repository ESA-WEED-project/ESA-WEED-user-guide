// TEST-only adapter. Export validated metadata, never write assessment rows.
function rdmSpatialDescriptor(p,identity={},sha='',name=''){
 return {runId:String(p.runId||''),exportKey:identity.exportKey||'',sourceFilename:name,sourceSha256:sha,
   model:p.model,areaType:p.areaType,geometry:p.geometry,tiles:[...p.tiles],filenames:[...new Set(p.levels[0].files)].sort(),method:p.method,methodSource:p.methodSource};
}
function exportRDMSpatialMetadata(){
 const cfg=rdmConfig(),ss=SpreadsheetApp.openById(cfg.registerId);
 if(cfg.mode!=='TEST'||!/\bTEST\b/i.test(ss.getName()))rdmFail('Spatial metadata export requires TEST register');
 const props=PropertiesService.getScriptProperties(), ids=rdmText(props.getProperty('SPATIAL_EXPORT_FILE_ID')).split(',').map(rdmText).filter(Boolean);
 if(!ids.length||ids.length>5||new Set(ids).size!==ids.length||ids.some(id=>!/^[-\w]+$/.test(id)))rdmFail('Set SPATIAL_EXPORT_FILE_ID to 1–5 comma-separated original Excel file IDs');
 const runs=[],failures=[];
 for(const id of ids){try{
 const f=DriveApp.getFileById(id),name=f.getName();
 if(f.getMimeType()!=='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')rdmFail('Original Excel export required');
 const parents=f.getParents();let inTest=false;while(parents.hasNext())if(parents.next().getId()===cfg.folderId)inTest=true;
 if(!inTest)rdmFail('File must be directly in configured TEST upload folder');
 const identity=rdmExportIdentity(name),hash=rdmHash(f),p=rdmParse(rdmSource('https://drive.google.com/file/d/'+id+'/view').data,{runId:identity.runId});
 if(hash!==rdmHash(f))rdmFail('Export changed during parsing');
 runs.push(rdmSpatialDescriptor(p,identity,hash,name));
 }catch(e){failures.push({fileId:id,reason:String(e.message||e)});}}
 if(failures.length)rdmFail('No bundle created: '+JSON.stringify(failures));
 const keys=runs.map(d=>d.runId?'run:'+d.runId:'export:'+d.exportKey);
 if(new Set(keys).size!==keys.length)rdmFail('Duplicate run or export identity in selection');
 const bundle={schema:'weed-rdm-spatial-v1',runs};
 const out=DriveApp.createFile('weed_rdm_spatial_TEST_'+new Date().toISOString().replace(/[:.]/g,'-')+'.json',JSON.stringify(bundle,null,2),MimeType.PLAIN_TEXT);
 console.log(JSON.stringify({file:out.getUrl(),runs:runs.map(r=>({runId:r.runId,exportKey:r.exportKey,method:r.method,tiles:r.tiles}))},null,2));return bundle;
}

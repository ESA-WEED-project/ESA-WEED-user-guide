/** Checksum-pinned run-specific approvals bound to a register and deployment mode. */
const RDM_APPROVAL_INV=['Country','Context key','Application label','Group','Context URN','Grid','CRS','Temporal context','Boundary type','Boundary resource URN','Available products','Annotation status'];
const RDM_APPROVAL_ASSESS=['Assessment ID','Country','Context key','Application label','Product','Context URN','Round','Map year','Map version / filename'];
function rdmApprovalEqual(a,b){
 if(a===b)return true;
 if(a===null||b===null||typeof a!==typeof b||typeof a!=='object'||Array.isArray(a)!==Array.isArray(b))return false;
 const ka=Object.keys(a).sort(),kb=Object.keys(b).sort();return ka.length===kb.length&&ka.every((k,i)=>k===kb[i]&&rdmApprovalEqual(a[k],b[k]));
}
function rdmApprovalAssert(ok,message){if(!ok)rdmFail('Association approval: '+message);}
function rdmApprovalReadFile(id){
 rdmApprovalAssert(id,'File ID required');const blob=DriveApp.getFileById(id).getBlob();
 const sha=Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,blob.getBytes()).map(b=>('0'+(b&255).toString(16)).slice(-2)).join('');
 return {sha,data:JSON.parse(blob.getDataAsString('UTF-8'))};
}
function rdmApprovalLegacyMatches(d,base){
 return [...(base.runs||[]).filter(r=>String(r.runId)===d.runId),...(base.areas||[]).filter(r=>r.product===d.model.product&&Number(r.year)===d.model.year&&r.version===d.model.version&&r.areaType===d.areaType&&rdmAreaKey(r)===rdmAreaKey(d))];
}
function rdmApprovalSnapshotShape(s,fields){return s&&rdmApprovalEqual(Object.keys(s).sort(),fields.slice().sort())&&fields.every(f=>typeof s[f]==='string');}
function rdmApprovalValidate(p,cfg,base,baseSha){
 rdmApprovalAssert(p&&p.schema==='weed-rdm-association-approval-v1'&&p.deployment_mode===cfg.mode&&p.register_id===cfg.registerId,'wrong schema, mode or target');
 rdmApprovalAssert(p.legacy_rules_sha256===baseSha&&/^[a-f0-9]{64}$/.test(baseSha),'legacy configuration changed; regenerate review');
 rdmApprovalAssert(p.inputs&&['alignment','inventory','register','descriptors','legacy_rules','geometry_summary.json','context_geometry_status.csv','context_geometries.geojson','model_tiles.geojson'].every(k=>/^[a-f0-9]{64}$/.test(p.inputs[k]))&&p.inputs.legacy_rules===baseSha,'missing input checksums');
 rdmApprovalAssert(Array.isArray(p.rules)&&Array.isArray(p.review)&&p.summary&&p.summary.runs===p.review.length&&p.summary.approved_rules===p.rules.length&&p.summary.register_modified===false&&p.summary.assessment_ids_created===0,'invalid review summary');
 const targets=new Map();const ids=new Set(),reviewIds=new Set(),approved=new Set(),statuses={};
 for(const row of p.review){const key=row.run_id||row.export_key;rdmApprovalAssert(key&&!reviewIds.has(key),'duplicate review identity');reviewIds.add(key);rdmApprovalAssert(['Approved','Eligible for coordinator approval','Existing legacy mapping retained','Requires review'].includes(row.status),'invalid review status');statuses[row.status]=(statuses[row.status]||0)+1;if(row.status==='Approved'){rdmApprovalAssert(rdmValidRunId(row.run_id),'approved row requires supported ID');approved.add(row.run_id);}}
 for(const r of p.rules){
  const d=r.descriptor,a=r.assessmentSnapshot,i=r.inventorySnapshot;
  rdmApprovalAssert(typeof r.runId==='string'&&rdmValidRunId(r.runId)&&!ids.has(r.runId)&&approved.has(r.runId)&&d&&d.runId===r.runId,'invalid or duplicate approved run ID');ids.add(r.runId);
  rdmApprovalAssert(d.model&&['GET RB','GET ML','EUNIS ML'].includes(d.model.product)&&Number.isInteger(d.model.year)&&/^V\d+$/.test(d.model.version)&&/^[a-f0-9]{64}$/.test(d.sourceSha256)&&typeof d.sourceFilename==='string'&&d.sourceFilename&&['Onsite','Offsite'].includes(d.method),'invalid source/model metadata');
  const identity=rdmExportIdentity(d.sourceFilename);rdmApprovalAssert(identity.runId===r.runId&&identity.exportKey===d.exportKey,'source filename identity mismatch');
  rdmApprovalAssert(['Polygon','Tiles'].includes(d.areaType)&&Array.isArray(d.tiles)&&d.tiles.length&&new Set(d.tiles).size===d.tiles.length&&Array.isArray(d.filenames)&&d.filenames.length&&new Set(d.filenames).size===d.filenames.length,'invalid area metadata');
  if(d.areaType==='Polygon')rdmGeometry(d.geometry);else rdmApprovalAssert(d.geometry===null,'tile selection must not have a polygon');
  rdmApprovalAssert(rdmApprovalSnapshotShape(a,RDM_APPROVAL_ASSESS)&&rdmApprovalSnapshotShape(i,RDM_APPROVAL_INV),'invalid target snapshots');
  const updates=r.metadataUpdates||{},expectedUpdates={};
  for(const [field,value] of [['Map year',String(d.model.year)],['Map version / filename',d.model.version]])if(a[field]==='')expectedUpdates[field]={old:'',new:value};
  rdmApprovalAssert(rdmApprovalEqual(updates,expectedUpdates),'invalid metadata completion proposal');
  const effective={...a};for(const [field,change] of Object.entries(updates))effective[field]=change.new;
  rdmApprovalAssert(r.assessmentId&&r.country&&r.contextKey&&r.contextURN&&a['Assessment ID']===r.assessmentId&&a.Country===r.country&&a['Context key']===r.contextKey&&a['Context URN']===r.contextURN&&i.Country===r.country&&i['Context key']===r.contextKey&&i['Context URN']===r.contextURN&&a.Product===d.model.product&&effective['Map year'].trim()===String(d.model.year)&&rdmVersionMatches(effective['Map version / filename'],d.model.version)&&i['Available products'].split(',').map(rdmText).includes(d.model.product)&&i['Annotation status']==='Annotation found'&&['New','LL2'].includes(i.Group)&&!r.contextURN.startsWith('esa.aries.contexts_national.'),'target identity or map metadata mismatch');
  rdmApprovalAssert(['exact','run_within_context'].includes(r.relationship)&&(d.areaType==='Polygon'||r.relationship==='exact')&&rdmText(r.coordinator)&&rdmText(r.reason),'missing coordinator or supported spatial relationship');
  rdmApprovalAssert(rdmApprovalLegacyMatches(d,base).length===0,'new rule conflicts with existing legacy mapping');
  const modelKey=d.model.year+'|'+d.model.version;rdmApprovalAssert(!targets.has(r.assessmentId)||targets.get(r.assessmentId)===modelKey,'conflicting map metadata for same assessment');targets.set(r.assessmentId,modelKey);
  const row=p.review.find(x=>x.run_id===r.runId);rdmApprovalAssert(row&&row.status==='Approved'&&row.context_key===r.contextKey&&row.assessment_id===r.assessmentId&&row.source_sha256===d.sourceSha256&&row.product===d.model.product&&row.map_year===d.model.year&&row.map_version===d.model.version,'approved review differs from rule');
 }
 rdmApprovalAssert(ids.size===approved.size&&rdmApprovalEqual(statuses,p.summary.statuses),'review approval count or status mismatch');return p;
}
function rdmApprovalCheckTarget(ss,r){
 const inv=invRead(ss,'Context inventory',RDM_APPROVAL_INV,1,false).index;
 const a=rdmReadTable(ss,'Assessment register');const rows=a.values.filter(row=>rdmText(row[0])===r.assessmentId);
 rdmApprovalAssert(rows.length===1,'assessment missing or duplicate');
 const row=rows[0];const rowIndex=a.values.indexOf(row);const af=RDM_APPROVAL_ASSESS.map(f=>a.h.indexOf(f));
 rdmApprovalAssert(af.every(j=>j>=0)&&af.every((j,k)=>{const f=RDM_APPROVAL_ASSESS[k],v=String(row[j]??''),u=r.metadataUpdates?.[f];return (v===r.assessmentSnapshot[f]||u&&v===u.new)&&(!u||!a.formulas[rowIndex][j]);}),'assessment snapshot changed; regenerate review');
 const i=inv.get(r.contextKey);rdmApprovalAssert(i&&RDM_APPROVAL_INV.every((f,j)=>i[j]===r.inventorySnapshot[f]),'inventory snapshot changed; regenerate review');
}
function rdmApprovalLoad(cfg,ss,base,requireApproval){
 rdmAssertRegister(cfg,ss);
 rdmApprovalAssert(cfg.approvalFileId&&cfg.associationFileId,'review and existing legacy file IDs required');
 const f=rdmApprovalReadFile(cfg.approvalFileId),legacy=rdmApprovalReadFile(cfg.associationFileId);
 rdmApprovalAssert(rdmApprovalEqual(legacy.data,base),'legacy configuration changed while loading');
 const p=rdmApprovalValidate(f.data,cfg,base,legacy.sha);
 if(requireApproval)rdmApprovalAssert(cfg.approvalSha256===f.sha&&p.rules.length>0,'explicit matching checksum and at least one approved rule required');
 for(const r of p.rules)rdmApprovalCheckTarget(ss,r);
 return {sha:f.sha,plan:p};
}
function previewWEEDAssociationApprovals(){
 const cfg=rdmConfig(),ss=SpreadsheetApp.openById(cfg.registerId),base=rdmRules(cfg),o=rdmApprovalLoad(cfg,ss,base,false);
 const fills=new Set();for(const r of o.plan.rules)for(const f of Object.keys(r.metadataUpdates||{}))fills.add(JSON.stringify([r.assessmentId,f]));
 const result={mode:cfg.mode,registerId:cfg.registerId,reviewSha256:o.sha,legacyRulesSha256:o.plan.legacy_rules_sha256,reviewStatuses:o.plan.summary.statuses,approvedRules:o.plan.rules.length,proposedMetadataCells:fills.size,enabled:cfg.approvalSha256===o.sha&&o.plan.rules.length>0,registerModified:false,assessmentIdsCreated:0,status:o.plan.rules.length?'Ready for coordinator verification':'Review only; no new approvals'};
 console.log(JSON.stringify(result,null,2));return result;
}
function rdmApprovedOverlay(cfg,ss,base){
 if(!cfg.approvalSha256)return null; // No explicit activation: existing importer behaves exactly as before.
 return rdmApprovalLoad(cfg,ss,base,true);
}
function rdmAssociateWithApproval(p,base,overlay,ss,identity,hash,name){
 const r=overlay?.plan.rules.find(x=>x.runId===p.runId);
 if(!r)return identity.exportKey?{status:'Requires review',reason:'Timestamped run requires explicit coordinator approval'}:rdmAssociate(p,base);
 const actual=rdmSpatialDescriptor(p,identity,hash,name);
 rdmApprovalAssert(rdmApprovalEqual(actual,r.descriptor),'source checksum or validated descriptor changed');
 if(identity.exportKey)rdmApprovalAssert(identity.exportKey===p.runId,'timestamped filename identity mismatch');
 rdmApprovalCheckTarget(ss,r);
 return {status:'Matched',assessmentId:r.assessmentId,country:r.country,validationId:r.country.replace(/\s+/g,'_')+'_'+p.runId,source:'Coordinator spatial approval '+overlay.sha+' ('+r.relationship+')',approvedRule:r};
}

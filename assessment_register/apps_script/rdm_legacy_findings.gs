// Step 8a: preserve legacy finding IDs and report existing duplicates. No deletions.
function rdmFindingRun(row){
 const m=rdmText(row[10]).match(/^https:\/\/weed-rdm\.iiasa\.ac\.at\/confusionmatrix\/(\d+)\/?$/);
 return m?m[1]:'';
}
function rdmLegacyFinding(row,run){
 return /^\d+$/.test(run)&&new RegExp('^Example-'+run+'-[IVXLCDM]+$').test(rdmText(row[0]));
}
function rdmFindingDescription(v){
 // The known v1 time wording differs, but the same numbers, years and warning must match.
 return rdmText(v).replace(/(\d+\/\d+) reference timestamps differ in year from map /,'$1 InputData row timestamps differ in year from map ');
}
function rdmFindingEquivalent(old,item){
 return [1,5,6,7,8,9,10,12].every(j=>rdmText(old[j])===rdmText(item[j])) && rdmFindingDescription(old[11])===rdmFindingDescription(item[11]);
}
function rdmLegacyFindingMatch(existing,item,run){
 const legacy=[...existing.values()].filter(r=>rdmLegacyFinding(r,run)&&rdmText(r[1])===rdmText(item[1]));
 return legacy.filter(r=>rdmFindingEquivalent(r,item));
}
function rdmAuditFindingRows(rows){
 const result=[];
 for(const row of rows){
  const run=rdmFindingRun(row);if(!run||!rdmLegacyFinding(row,run))continue;
  const matches=rows.filter(r=>rdmText(r[0]).startsWith('AUTO-'+run+'-'+encodeURIComponent(rdmText(row[1]))+'-F-')&&rdmFindingEquivalent(row,r));
  if(matches.length)result.push({runId:run,assessmentId:rdmText(row[1]),legacyId:rdmText(row[0]),matchingIds:matches.map(r=>rdmText(r[0])),status:'Review duplicates; retain IDs until action links checked'});
 }
 return result;
}
function auditRDMLegacyFindings(){
 const cfg=rdmConfig(),ss=SpreadsheetApp.openById(cfg.registerId);
 if(cfg.mode!=='TEST'||!/\bTEST\b/i.test(ss.getName()))rdmFail('Audit requires TEST register');
 const out=rdmAuditFindingRows(rdmReadTable(ss,'Findings').values);console.log(JSON.stringify(out,null,2));return out;
}

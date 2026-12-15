'use strict';
const test=require('node:test');const assert=require('node:assert/strict');
const {args,columns,openRanges,plan,verify,HEADERS,REQUIRED}=require('../register_protection.cjs');const pins={TEST:{registerId:'test-register',scriptId:'test-script',uploadFolderId:'test-folder'},PRODUCTION:{registerId:'prod-register',scriptId:'prod-script'}};
const email='coordinator@example.org';
function fixture(mode='TEST'){const meta={spreadsheetId:pins[mode].registerId,properties:{title:'WEED register'+(mode==='TEST'?' TEST':'')},sheets:REQUIRED.map((title,i)=>({properties:{title,sheetId:i+10,gridProperties:{rowCount:12,columnCount:26}},protectedRanges:[]}))};const values=Object.fromEntries(REQUIRED.map(n=>[n,[[],[],[],HEADERS[n]?.split('|')||[],['AUTO-existing'],['MANUAL-existing'],[]]]));return {meta,values};}
test('requires explicit target and write confirmation',()=>{assert.deepEqual(args(['preview','--mode','TEST']),{command:'preview',mode:'TEST'});assert.throws(()=>args(['apply','--mode','PRODUCTION']));assert.throws(()=>args(['apply','--mode','other','--confirm']));});
test('assessment identity and metadata locked; user progress open',()=>{assert.deepEqual(columns('Assessment register','ID'),[[7,11],[13,16],[17,20]]);assert.deepEqual(columns('Assessment register',''),[]);});
test('imported findings evidence locked; manual drafting open',()=>{assert.deepEqual(columns('Findings','AUTO-123'),[[14,19]]);assert.deepEqual(columns('Findings','Example-1038-I'),[[14,19]]);assert.deepEqual(columns('Findings','MANUAL-123'),[[1,2],[5,19]]);assert.deepEqual(columns('Findings',''),[[1,2],[5,19]]);});
test('reference review original labels and provenance locked for imported rows',()=>{assert.deepEqual(columns('Reference review','AUTO-123'),[[7,8],[10,11]]);assert.deepEqual(columns('Reference review',''),[[1,2],[4,11],[13,14]]);});
test('actions preserve coordinator fields and allow status/evidence on assigned rows',()=>{assert.deepEqual(columns('Actions','ACTION-1'),[[9,10],[13,15]]);assert.deepEqual(columns('Actions',''),[]);});
test('range compression never unlocks header or IDs',()=>{const r=openRanges('Findings',5,9,[[],[],[],[],['AUTO-x'],[''],[''],['AUTO-y'],['']]);assert(r.every(x=>x.startRowIndex>=4&&x.startColumnIndex>=1&&x.endRowIndex<=9));assert(r.some(x=>x.startRowIndex===5&&x.endRowIndex===7&&x.startColumnIndex===5));});
test('plan rejects wrong target, changed header and missing required sheet',()=>{const {meta,values}=fixture();assert.throws(()=>plan(meta,values,[email],'PRODUCTION',pins));const m=structuredClone(meta);m.sheets.pop();assert.throws(()=>plan(m,values,[email],'TEST',pins));values.Findings[3][0]='changed';assert.throws(()=>plan(meta,values,[email],'TEST',pins));});
test('one hard sheet protection per tab; managed legacy only removed',()=>{const {meta,values}=fixture();const f=meta.sheets.find(s=>s.properties.title==='Findings');f.protectedRanges=[{description:'WEED locked | C:E',protectedRangeId:42,requestingUserCanEdit:true},{description:'Unrelated protection',protectedRangeId:43,requestingUserCanEdit:false}];const p=plan(meta,values,[email],'TEST',pins);assert.equal(p.desired.length,9);assert.equal(p.requests.filter(x=>x.deleteProtectedRange).length,1);assert.equal(p.requests.find(x=>x.deleteProtectedRange).deleteProtectedRange.protectedRangeId,42);assert.equal(p.unmanaged[0].protectedRangeId,43);assert(p.desired.every(x=>x.warningOnly===false&&!x.editors.domainUsersCanEdit));assert(p.desired.find(x=>x.description.endsWith('Quantitative results')).unprotectedRanges.length===0);});
test('fails closed if cannot replace existing managed protection',()=>{const {meta,values}=fixture();meta.sheets.find(s=>s.properties.title==='Actions').protectedRanges=[{description:'WEED coordinator | Actions',protectedRangeId:1,requestingUserCanEdit:false}];assert.throws(()=>plan(meta,values,[email],'TEST',pins));});
test('readback verifies exact protections and unchanged values',()=>{const {meta,values}=fixture();const p=plan(meta,values,[email],'TEST',pins);for(const d of p.desired)meta.sheets.find(s=>s.properties.sheetId===d.range.sheetId).protectedRanges=[{...structuredClone(d),requestingUserCanEdit:true}];assert.equal(verify(p,meta,values),true);const changed=structuredClone(values);changed.Findings[4][0]='other';assert.throws(()=>verify(p,meta,changed));meta.sheets[0].protectedRanges[0].warningOnly=true;assert.throws(()=>verify(p,meta,values));});
function withInventoryAudit(){const f=fixture();f.meta.sheets.push({properties:{title:'Inventory sync log',sheetId:20260801,gridProperties:{rowCount:1000,columnCount:8}},protectedRanges:[{range:{sheetId:20260801},description:'WEED inventory sync audit',protectedRangeId:816753228,warningOnly:false,editors:{users:[email]},requestingUserCanEdit:true}]});f.values['Inventory sync log']=[['Timestamp','Checksum'],['2026-12-04','abc']];return f;}
// Mock the live API's one-whole-sheet-protection constraint, in request order.
function simulateBatch(meta,requests){const next=structuredClone(meta);let id=900000000;for(const req of requests){if(req.deleteProtectedRange){const {protectedRangeId}=req.deleteProtectedRange;const s=next.sheets.find(s=>s.protectedRanges.some(p=>p.protectedRangeId===protectedRangeId));assert(s);s.protectedRanges=s.protectedRanges.filter(p=>p.protectedRangeId!==protectedRangeId);}else{const p=req.addProtectedRange.protectedRange;const s=next.sheets.find(s=>s.properties.sheetId===p.range.sheetId);assert(!s.protectedRanges.some(p=>p.range&&Object.keys(p.range).length===1),'duplicate sheet protection');s.protectedRanges.push({...structuredClone(p),protectedRangeId:id++,requestingUserCanEdit:true});}}return next;}
test('existing Step 8b audit protection replaced before adding the new one',()=>{const {meta,values}=withInventoryAudit();const p=plan(meta,values,[email],'TEST',pins);const del=p.requests.findIndex(x=>x.deleteProtectedRange?.protectedRangeId===816753228);const add=p.requests.findIndex(x=>x.addProtectedRange?.protectedRange.range.sheetId===20260801);assert(del>=0&&add>del);assert.equal(p.unmanaged.length,0);assert.equal(p.desired.length,10);const after=simulateBatch(meta,p.requests);assert.equal(verify(p,after,values),true);assert.equal(after.sheets.at(-1).protectedRanges[0].unprotectedRanges.length,0);});
test('unknown whole-sheet protection fails preflight, without deleting it',()=>{const {meta,values}=withInventoryAudit();meta.sheets.at(-1).protectedRanges[0].description='Other owner policy';assert.throws(()=>plan(meta,values,[email],'TEST',pins),/Unmanaged whole-sheet protection in Inventory sync log/);});
test('inventory audit cannot be replaced without editing permission',()=>{const {meta,values}=withInventoryAudit();meta.sheets.at(-1).protectedRanges[0].requestingUserCanEdit=false;assert.throws(()=>plan(meta,values,[email],'TEST',pins),/Cannot edit existing managed protection in Inventory sync log/);});
test('refresh after applying policy creates no overlapping whole-sheet protections',()=>{const {meta,values}=withInventoryAudit();const p=plan(meta,values,[email],'TEST',pins);const after=simulateBatch(meta,p.requests);const refresh=plan(after,values,[email],'TEST',pins);const again=simulateBatch(after,refresh.requests);assert.equal(verify(refresh,again,values),true);assert(again.sheets.every(s=>s.protectedRanges.length===1));});


const {planEditableHighlights}=require('../editable_highlight.cjs');

function highlightFixture() {
  const {meta,values}=fixture();
  const after=simulateBatch(meta,plan(meta,values,[email],'TEST',pins).requests);
  const policy=plan(after,values,[email],'TEST',pins);
  assert(verify(policy,after,values));
  return {meta:after,values,policy};
}

function applyHighlights(meta,requests) {
  const next=structuredClone(meta);
  for (const request of requests) {
    if (request.addConditionalFormatRule) {
      const {rule,index}=request.addConditionalFormatRule;
      const sheet=next.sheets.find(item=>item.properties.sheetId===rule.ranges[0].sheetId);
      (sheet.conditionalFormats??=[]).splice(index,0,rule);
    } else {
      const {sheetId,index}=request.deleteConditionalFormatRule;
      next.sheets.find(item=>item.properties.sheetId===sheetId).conditionalFormats.splice(index,1);
    }
  }
  return next;
}

test('format preview accepts either mode and has no write switch',()=>{
  assert.deepEqual(args(['format-preview','--mode','PRODUCTION']),{command:'format-preview',mode:'PRODUCTION'});
  assert.throws(()=>args(['format-preview','--mode','TEST','--confirm']));
  assert.throws(()=>args(['format-apply','--mode','TEST','--confirm']));
});

test('highlights exactly the protected plan exceptions for existing, manual and imported rows',()=>{
  const {meta,values,policy}=highlightFixture();
  const before=structuredClone(meta);
  const preview=planEditableHighlights(meta,policy);
  assert.deepEqual(preview.sheets.map(item=>item.title),['Assessment register','Findings','Reference review','Actions']);
  assert.equal(preview.requests.length,4);
  for (const {title,ranges} of preview.sheets) {
    const d=policy.desired.find(item=>item.description.endsWith(' | '+title));
    assert.deepEqual(ranges,d.unprotectedRanges);
    assert(ranges.every(range=>range.startRowIndex>=4&&range.startColumnIndex>0));
  }
  const findings=preview.sheets.find(item=>item.title==='Findings').ranges;
  assert.deepEqual(findings.filter(r=>r.startRowIndex===4).map(r=>[r.startColumnIndex,r.endColumnIndex]),[[14,19]]);
  assert.deepEqual(findings.filter(r=>r.startRowIndex===5).map(r=>[r.startColumnIndex,r.endColumnIndex]),[[1,2],[5,19]]);
  const reference=preview.sheets.find(item=>item.title==='Reference review').ranges;
  assert.deepEqual(reference.filter(r=>r.startRowIndex===4).map(r=>[r.startColumnIndex,r.endColumnIndex]),[[7,8],[10,11]]);
  assert.deepEqual(reference.filter(r=>r.startRowIndex===5).map(r=>[r.startColumnIndex,r.endColumnIndex]),[[1,2],[4,11],[13,14]]);
  assert.deepEqual(meta,before);
  const after=applyHighlights(meta,preview.requests);
  assert(verify(policy,after,values));
  assert.deepEqual(planEditableHighlights(after,policy).requests,[]);
});

test('keeps existing rule priority and replaces stale or duplicate managed highlights only',()=>{
  const {meta,policy}=highlightFixture();
  const sheet=meta.sheets.find(item=>item.properties.title==='Findings');
  const warning={ranges:[],booleanRule:{condition:{type:'NUMBER_GREATER'}}};
  sheet.conditionalFormats=[warning];
  const initial=planEditableHighlights(meta,policy);
  const after=applyHighlights(meta,initial.requests);
  const current=after.sheets.find(item=>item.properties.title==='Findings');
  assert.deepEqual(current.conditionalFormats[0],warning);
  const stale=structuredClone(current.conditionalFormats[1]);
  stale.ranges.pop();
  current.conditionalFormats.push(stale);
  const refresh=planEditableHighlights(after,policy);
  assert.deepEqual(refresh.requests.map(req=>req.deleteConditionalFormatRule?.index??req.addConditionalFormatRule.index),[2]);
  const final=applyHighlights(after,refresh.requests);
  assert.deepEqual(final.sheets.find(item=>item.properties.title==='Findings').conditionalFormats[0],warning);
  assert.deepEqual(planEditableHighlights(final,policy).requests,[]);
});

test('rejects overlapping hard protections and refuses stale policy verification',()=>{
  const {meta,values,policy}=highlightFixture();
  const sheet=meta.sheets.find(item=>item.properties.title==='Findings');
  const conflicting={range:{sheetId:sheet.properties.sheetId,startColumnIndex:14,endColumnIndex:15}};
  sheet.protectedRanges.push(conflicting);
  assert.throws(()=>planEditableHighlights(meta,policy),/overlaps editable cells in Findings/);
  conflicting.warningOnly=true;
  assert.equal(planEditableHighlights(meta,policy).requests.length,4);
  sheet.protectedRanges[0].unprotectedRanges.pop();
  assert.throws(()=>verify(policy,meta,values),/Protection readback mismatch/);
});

test('formatting validates input tabs without replacing the existing inventory audit protection',()=>{
  const {meta,values}=withInventoryAudit();
  const audit=structuredClone(meta.sheets.pop());
  const after=simulateBatch(meta,plan(meta,values,[email],'TEST',pins).requests);
  after.sheets.push(audit);
  const policy=plan(after,values,[email],'TEST',pins);
  const {editableHighlightPreview}=require('../register_protection.cjs');
  const preview=editableHighlightPreview({meta:after,values},policy);
  assert.equal(preview.requests.length,7);
  assert(!preview.sheets.some(item=>item.title==='Inventory sync log'));
  after.sheets.find(item=>item.properties.title==='Findings').protectedRanges[0].unprotectedRanges.pop();
  assert.throws(()=>editableHighlightPreview({meta:after,values},policy),/Protection readback mismatch/);
});

test('uses the production imported-evidence grey and retains live manual-entry colours',()=>{
  const {meta,values,policy}=highlightFixture();
  const blue=planEditableHighlights(meta,policy);
  const existing=applyHighlights(meta,blue.requests);
  const {editableHighlightPreview}=require('../register_protection.cjs');
  const preview=editableHighlightPreview({meta:existing,values},policy);
  assert.equal(preview.requests.length,3);
  assert(preview.requests.every(request=>request.addConditionalFormatRule));
  const evidence=Object.fromEntries(preview.sheets.map(sheet=>[sheet.title,sheet.protectedImportedRanges]));
  const coords=ranges=>ranges.map(({startRowIndex,endRowIndex,startColumnIndex,endColumnIndex})=>
    [startRowIndex,endRowIndex,startColumnIndex,endColumnIndex]);
  assert.deepEqual(coords(evidence.Findings),[[4,5,0,14]]);
  assert.deepEqual(coords(evidence['Reference review']),[[4,5,0,7],[4,5,8,10],[4,5,11,14]]);
  assert.deepEqual(coords(evidence['Quantitative results']),[[4,5,0,20]]);
  assert.deepEqual(evidence['Assessment register'],[]);
  assert.deepEqual(evidence.Actions,[]);
  for (const {addConditionalFormatRule:{rule}} of preview.requests) {
    const {rgbColor}=rule.booleanRule.format.backgroundColorStyle;
    assert.deepEqual(Object.values(rgbColor).map(c=>Math.round(c*255)),[217,217,217]);
  }
  const after=applyHighlights(existing,preview.requests);
  assert(verify(policy,after,values));
  assert.deepEqual(editableHighlightPreview({meta:after,values},policy).requests,[]);
});

test('accepts Model only in the canonical production Assessment register column',()=>{
  const {meta,values}=fixture('PRODUCTION');
  values['Assessment register'][3][4]='Model';
  assert.doesNotThrow(()=>plan(meta,values,[email],'PRODUCTION',pins));
  values['Assessment register'][3][19]='Product';
  assert.throws(()=>plan(meta,values,[email],'PRODUCTION',pins),/Header mismatch/);
  values['Assessment register'][3]=HEADERS['Assessment register'].split('|');
  values.Findings[3][3]='Model';
  assert.throws(()=>plan(meta,values,[email],'PRODUCTION',pins),/Header mismatch in Findings/);
});

test('Apps Script checks approved assessment identity under either live header',()=>{
  const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
  const context=vm.createContext({});
  for(const name of ['rdm_import.gs','inventory_sync.gs','rdm_approved_associations.gs'])
    vm.runInContext(fs.readFileSync(path.join(__dirname,'..','apps_script',name),'utf8'),context);
  const assessmentHeaders=HEADERS['Assessment register'].split('|');
  const inventoryHeaders=vm.runInContext('RDM_APPROVAL_INV',context);
  const assessment={
    'Assessment ID':'A-1',Country:'Example','Context key':'context-1','Application label':'Label',
    Product:'GET RB','Context URN':'example.site',Round:'Initial','Map year':'2024','Map version / filename':'V502'
  };
  const inventory=Object.fromEntries(inventoryHeaders.map(field=>[field,assessment[field]??'']));
  const rule={assessmentId:'A-1',contextKey:'context-1',assessmentSnapshot:assessment,inventorySnapshot:inventory};
  const sheet=(headers,record)=>({
    getMaxRows:()=>5,
    getRange:(row,column,rows,width)=>{
      const values=headers.slice(0,width).map(h=>record[h==='Model'?'Product':h]??'');
      return row===4?{getDisplayValues:()=>[headers.slice(0,width)]}:
        {getValues:()=>[values],getFormulas:()=>[values.map(()=> '')],getDisplayValues:()=>[values]};
    }
  });
  const register={getSheetByName:name=>name==='Assessment register'
    ?sheet(assessmentHeaders,assessment):sheet(inventoryHeaders,inventory)};
  for(const header of ['Product','Model']){
    assessmentHeaders[4]=header;
    assert.equal(context.rdmReadTable(register,'Assessment register').h[4],'Product');
    assert.doesNotThrow(()=>context.invRead(register,'Assessment register',assessmentHeaders.slice(0,7).map(h=>h==='Model'?'Product':h),0,false));
    assert.doesNotThrow(()=>context.rdmApprovalCheckTarget(register,rule));
  }
  assessmentHeaders[4]='Invented';
  assert.throws(()=>context.rdmReadTable(register,'Assessment register'),/Unexpected register headers/);
  assert.throws(()=>context.invRead(register,'Assessment register',HEADERS['Assessment register'].split('|').slice(0,7),0,false),/Unexpected headers/);
  assert.throws(()=>context.rdmApprovalCheckTarget(register,rule),/Unexpected register headers/);
});

test('Apps Script accepts either evidence model header in the expected column',()=>{
  const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
  const context=vm.createContext({});
  vm.runInContext(fs.readFileSync(path.join(__dirname,'..','apps_script','rdm_import.gs'),'utf8'),context);

  for(const name of ['Findings','Quantitative results','Reference review']){
    const expected=HEADERS[name].split('|');
    const actual=expected.slice();
    const evidenceRow=expected.map((_,i)=>i===3?'GET RB':'');
    const sheet={
      getMaxRows:()=>5,
      getRange:row=>row===4?{getDisplayValues:()=>[actual.slice()]}:
        {getValues:()=>[evidenceRow],getFormulas:()=>[expected.map(()=> '')]}
    };
    const register={getSheetByName:()=>sheet};
    for(const header of ['Product','Model']){
      actual[3]=header;
      const table=context.rdmReadTable(register,name);
      assert.equal(table.h[3],'Product');
      assert.deepEqual(table.values,[evidenceRow]);
    }
    const fail=()=>assert.throws(()=>context.rdmReadTable(register,name),/Unexpected register headers/);
    actual[2]='Product'; fail();
    actual[2]='Model'; fail();
    actual[3]='Product'; fail();
    actual[2]=expected[2];
    actual[3]='Production'; fail();
    actual[3]=''; fail();
  }
});

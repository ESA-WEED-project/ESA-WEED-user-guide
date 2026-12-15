'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {planFindingsRanking} = require('../plan_findings_ranking.cjs');

test('only observations with the same meaning contribute to a finding count', () => {
  const script=fs.readFileSync(path.join(__dirname,'../apps_script/rdm_import.gs'),'utf8');
  const js=vm.createContext({});
  vm.runInContext(script,js);
  const base={total:10,oa:70,diagonal:7,stats:[],files:['example'],refDataset:'reference',
    pairCounts:{'["a","b"]':3,'["a","c"]':1,'["b","b"]':6},
    availability:{included:10,mapMissing:0,refMissing:0,bothMissing:0}};
  const parsed={model:{year:2025,product:'GET RB',version:'V1'},levels:[
    {...base,level:1,oa:80},{...base,level:2},
    {...base,level:3,availability:{included:10,mapMissing:1,refMissing:2,bothMissing:1}}],
    rows:14,years:{2024:2,2025:11,Unknown:1},repeated:5,conflicts:2,disagreements:[],collections:[],
    method:'Onsite',tiles:[],methodSource:'Export'};
  const opts={assessmentId:'A-1',runId:'12',url:'https://example.invalid/export'};
  const counts=new Map();
  const result=js.rdmMakeRows(parsed,opts,counts);
  const get=suffix=>counts.get('AUTO-12-A-1-F-'+suffix);
  assert.deepEqual(Array.from(get('PAIR-b-a')),[3,'Mismatching observations','12']);
  assert.deepEqual(Array.from(get('PAIR-c-a')),[1,'Mismatching observations','12']);
  assert.deepEqual(Array.from(get('TIME')),[2,'Observations with different years','12']);
  assert.deepEqual(Array.from(get('AVAIL-L3')),[4,'Rows missing labels','12']);
  assert.deepEqual(Array.from(get('REPEATED')),[2,'Conflicting reference IDs','12']);
  assert.equal(get('COVERAGE'),undefined);
  assert.equal(get('HIERARCHY'),undefined);
  assert.equal(get('PAIR-b-b'),undefined);
  assert(result.Findings.every(row=>row.length===19));
  const noConflicts=new Map();
  js.rdmMakeRows({...parsed,conflicts:0},opts,noConflicts);
  assert.equal(noConflicts.has('AUTO-12-A-1-F-REPEATED'),false);
});

function fixture() {
  const range={sheetId:1,startRowIndex:3,endRowIndex:1004,startColumnIndex:0,endColumnIndex:19};
  const filterViews=['Cameroon','Colombia'].map((country,i)=>({filterViewId:i+10,title:'WEED | '+country,range,
    filterSpecs:[{columnIndex:2,filterCriteria:{hiddenValues:[i?'Cameroon':'Colombia']}}]}));
  filterViews.push({filterViewId:12,title:'Findings by review priority',range,sortSpecs:[{dimensionIndex:19,sortOrder:'ASCENDING'}]});
  const header=[];
  for(const [index,name] of [[0,'Finding ID'],[2,'Country'],[6,'Level'],[9,'Issue category'],[19,'Review priority']])header[index]=name;
  const helper=[];helper[19]='=ARRAYFORMULA(0)';
  return {meta:{spreadsheetId:'mock',sheets:[{properties:{title:'Findings',sheetId:1,
    gridProperties:{rowCount:1004,columnCount:26,frozenRowCount:4}},filterViews,
    protectedRanges:[{range:{sheetId:1},unprotectedRanges:[{endColumnIndex:19}]}]}]},
    formulas:{Findings:[[],[],[],header,helper]}};
}
test('country views keep their links, select their exact country, and rank within metric, run and level', () => {
  const input=fixture(), before=structuredClone(input);
  const plan=planFindingsRanking(input);
  assert.equal(plan.sourceRowsReordered,false);
  assert.deepEqual(input,before);
  const [header,...views]=plan.requests;
  assert.equal(header.updateCells.start.columnIndex,20);
  assert.deepEqual(header.updateCells.rows[0].values.map(cell=>cell.userEnteredValue.stringValue),
    ['Affected count','Count metric','RDM run ID']);
  assert.deepEqual(views.map(view=>view.updateFilterView.filter.filterViewId),[10,11]);
  assert.deepEqual(views.map(view=>view.updateFilterView.filter.filterSpecs[0].filterCriteria.condition.values[0].userEnteredValue),
    ['Cameroon','Colombia']);
  for(const {updateFilterView:{filter}} of views){
    assert.equal(filter.range.endColumnIndex,23);
    assert.deepEqual(filter.sortSpecs.map(spec=>spec.dimensionIndex),[21,22,6,20,19]);
    assert.equal(filter.sortSpecs[3].sortOrder,'DESCENDING');
  }
  input.formulas.Findings[3].push('Affected count','Count metric','RDM run ID');
  for(const {updateFilterView:{filter}} of views){
    const target=input.meta.sheets[0].filterViews.find(view=>view.filterViewId===filter.filterViewId);
    Object.assign(target,filter);
  }
  assert.deepEqual(planFindingsRanking(input).requests,[]);
});
test('refuses occupied count columns, overlapping editor exceptions and unrelated filtering', () => {
  const occupied=fixture();occupied.formulas.Findings[4][20]='existing information';
  assert.throws(()=>planFindingsRanking(occupied),/count columns are occupied/);
  const editable=fixture();editable.meta.sheets[0].protectedRanges[0].unprotectedRanges[0].endColumnIndex=23;
  assert.throws(()=>planFindingsRanking(editable),/must already be protected/);
  const wrongFilter=fixture();wrongFilter.meta.sheets[0].filterViews[0].filterSpecs[0].columnIndex=3;
  assert.throws(()=>planFindingsRanking(wrongFilter),/Unexpected country filter/);
});

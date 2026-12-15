'use strict';

const fs = require('node:fs');
const {isDeepStrictEqual} = require('node:util');

const countHeaders = ['Affected count', 'Count metric', 'RDM run ID'];
const firstCount = 20;
const countryColumn = 2;
const sortSpecs = [
  {dimensionIndex: 21, sortOrder: 'ASCENDING'},  // Count metric
  {dimensionIndex: 22, sortOrder: 'ASCENDING'},  // RDM run ID
  {dimensionIndex: 6, sortOrder: 'ASCENDING'},   // Classification level
  {dimensionIndex: 20, sortOrder: 'DESCENDING'}, // Affected count
  {dimensionIndex: 19, sortOrder: 'ASCENDING'},  // Existing review priority
];

function check(condition, message) {
  if (!condition) throw new Error(message);
}

function planFindingsRanking(snapshot) {
  const sheets = snapshot.meta?.sheets?.filter(sheet => sheet.properties?.title === 'Findings') ?? [];
  check(sheets.length === 1 && typeof snapshot.meta.spreadsheetId === 'string', 'Expected one pinned Findings sheet');
  const sheet = sheets[0];
  const {sheetId, gridProperties} = sheet.properties;
  check(Number.isInteger(sheetId) && gridProperties?.frozenRowCount === 4 &&
    gridProperties.rowCount >= 5 && gridProperties.columnCount >= firstCount + countHeaders.length,
  'Unexpected Findings grid');

  const rows = snapshot.formulas?.Findings;
  const header = rows?.[3];
  check(header?.[0] === 'Finding ID' && header[2] === 'Country' && header[6] === 'Level' &&
    header[9] === 'Issue category' && header[19] === 'Review priority' && /^=ARRAYFORMULA\(/.test(rows[4]?.[19] ?? ''),
  'Findings headers or review-priority helper have changed');

  const range = {
    sheetId, startRowIndex: 3, endRowIndex: gridProperties.rowCount,
    startColumnIndex: 0, endColumnIndex: firstCount + countHeaders.length,
  };
  const hard = (sheet.protectedRanges ?? []).filter(rule => !rule.warningOnly &&
    isDeepStrictEqual(rule.range, {sheetId}));
  check(hard.length === 1 && !(hard[0].unprotectedRanges ?? []).some(
    edit => (edit.endColumnIndex ?? Infinity) > firstCount && (edit.startColumnIndex ?? 0) < range.endColumnIndex),
  'Findings count columns must already be protected');

  const currentHeaders = countHeaders.map((_, index) => header[firstCount + index] ?? '');
  const requests = [];
  if (currentHeaders.every(value => value === '')) {
    check(rows.every(row => countHeaders.every((_, index) => (row[firstCount + index] ?? '') === '')),
      'Findings count columns are occupied');
    requests.push({updateCells: {
      start: {sheetId, rowIndex: 3, columnIndex: firstCount},
      rows: [{values: countHeaders.map(stringValue => ({userEnteredValue: {stringValue}}))}],
      fields: 'userEnteredValue',
    }});
  } else {
    check(isDeepStrictEqual(currentHeaders, countHeaders), 'Unexpected Findings count headers');
  }

  const countryViews = (sheet.filterViews ?? []).filter(view => view.title?.startsWith('WEED | '));
  check(countryViews.length > 0, 'No existing country filter views');
  const countries = new Set();
  const ids = new Set();
  const views = countryViews.map(view => {
    const country = view.title.slice('WEED | '.length).trim();
    check(country && !countries.has(country) && Number.isInteger(view.filterViewId) && !ids.has(view.filterViewId),
      'Duplicate or invalid country filter view');
    countries.add(country);
    ids.add(view.filterViewId);
    check(view.range?.sheetId === sheetId && view.range.startRowIndex === 3 &&
      view.range.startColumnIndex === 0 && view.range.endRowIndex === range.endRowIndex &&
      [19,range.endColumnIndex].includes(view.range.endColumnIndex),
    'Unexpected range for ' + view.title);

    const specs = view.filterSpecs ?? Object.entries(view.criteria ?? {})
      .map(([columnIndex,filterCriteria])=>({columnIndex:Number(columnIndex),filterCriteria}));
    const criteria = specs[0]?.filterCriteria;
    check(specs.length === 1 && specs[0].columnIndex === countryColumn &&
      (Array.isArray(criteria?.hiddenValues) && !criteria.hiddenValues.includes(country) ||
        criteria?.condition?.type === 'TEXT_EQ' && criteria.condition.values?.[0]?.userEnteredValue === country),
    'Unexpected country filter for ' + view.title);
    const filterSpecs = [{columnIndex: countryColumn, filterCriteria: {
      condition: {type: 'TEXT_EQ', values: [{userEnteredValue: country}]},
    }}];
    if (!isDeepStrictEqual(view.range,range) || !isDeepStrictEqual(view.sortSpecs,sortSpecs) ||
        !isDeepStrictEqual(specs,filterSpecs)) {
      requests.push({updateFilterView: {
        filter: {filterViewId: view.filterViewId, range, sortSpecs, filterSpecs},
        fields: 'range,sortSpecs,filterSpecs',
      }});
    }
    return {country, filterViewId:view.filterViewId};
  });

  return {spreadsheetId:snapshot.meta.spreadsheetId, sheetId, views, requests, sourceRowsReordered:false};
}

if (require.main === module) {
  try {
    check(process.argv.length===3,'Usage: node plan_findings_ranking.cjs <local-register-snapshot.json>');
    const snapshot=JSON.parse(fs.readFileSync(process.argv[2],'utf8').replace(/^\uFEFF/,''));
    console.log(JSON.stringify(planFindingsRanking(snapshot),null,2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}

module.exports = {planFindingsRanking};

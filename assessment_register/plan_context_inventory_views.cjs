'use strict';

const fs = require('node:fs');

const SPREADSHEET_ID = '1HfxkSCN03wiaF6ovjMcJL-lP-BW0GjPq0HjonPsWIrs';
const SHEET_ID = 196497568;
const SHEET_TITLE = 'Context inventory';
const VIEW_PREFIX = 'WEED | Context inventory | ';
const COUNTRY_COLUMN = 0;
const HEADER_ROW_INDEX = 3;
const FIRST_DATA_ROW_INDEX = 4;
const INVENTORY_COLUMNS = 14;

function check(condition, message) {
  if (!condition) throw new Error(message);
}

function buildPlan(snapshot, additionalCountries = []) {
  check(snapshot && snapshot.spreadsheetId === SPREADSHEET_ID,
    'Wrong or missing spreadsheet ID');
  const sheet = snapshot.sheets?.find(item => item.properties?.title === SHEET_TITLE);
  check(sheet && sheet.properties.sheetId === SHEET_ID,
    'Expected the pinned Context inventory sheet');
  const {rowCount, columnCount} = sheet.properties.gridProperties ?? {};
  check(Number.isInteger(rowCount) && rowCount > HEADER_ROW_INDEX &&
    Number.isInteger(columnCount) && columnCount >= INVENTORY_COLUMNS,
  'Unexpected Context inventory grid');

  const rows = snapshot.values?.[SHEET_TITLE];
  check(Array.isArray(rows) && rows[HEADER_ROW_INDEX]?.[COUNTRY_COLUMN] === 'Country',
    'Context inventory Country header is missing or moved');
  const countries = new Set();
  for (const [index, row] of rows.entries()) {
    if (index < FIRST_DATA_ROW_INDEX || !Array.isArray(row)) continue;
    const country = row[COUNTRY_COLUMN];
    if (typeof country === 'string' && country.trim()) {
      check(country === country.trim(), 'Non-canonical country at row ' + (index + 1));
      countries.add(country);
    }
  }
  for (const country of additionalCountries) {
    check(typeof country === 'string' && country.trim() === country && country,
      'Invalid additional country');
    countries.add(country);
  }
  check(countries.size > 0, 'No countries found');

  const views = sheet.filterViews ?? [];
  const matching = new Map();
  for (const view of views) {
    if (!view.title?.startsWith(VIEW_PREFIX)) continue;
    const country = view.title.slice(VIEW_PREFIX.length);
    check(country && !matching.has(country) && Number.isInteger(view.filterViewId),
      'Duplicate or invalid Context inventory view: ' + view.title);
    const specs = view.filterSpecs ?? Object.entries(view.criteria ?? {})
      .map(([columnIndex, filterCriteria]) => ({columnIndex: Number(columnIndex), filterCriteria}));
    const expectedRange = {
      sheetId: SHEET_ID,
      startRowIndex: HEADER_ROW_INDEX,
      endRowIndex: rowCount,
      startColumnIndex: 0,
      endColumnIndex: INVENTORY_COLUMNS,
    };
    const criteria = specs[0]?.filterCriteria;
    const range = view.range ?? {};
    const rangeMatches = range.sheetId === expectedRange.sheetId &&
      range.startRowIndex === expectedRange.startRowIndex &&
      range.endRowIndex === expectedRange.endRowIndex &&
      range.startColumnIndex === expectedRange.startColumnIndex &&
      range.endColumnIndex === expectedRange.endColumnIndex;
    check(rangeMatches && specs.length === 1 &&
      specs[0].columnIndex === COUNTRY_COLUMN &&
      criteria?.condition?.type === 'TEXT_EQ' &&
      criteria.condition.values?.[0]?.userEnteredValue === country,
    'Existing view does not match its title: ' + view.title);
    matching.set(country, view.filterViewId);
  }

  const countriesSorted = [...countries].sort((a, b) => a.localeCompare(b));
  const requests = countriesSorted.filter(country => !matching.has(country)).map(country => ({
    addFilterView: {filter: {
      title: VIEW_PREFIX + country,
      range: {
        sheetId: SHEET_ID,
        startRowIndex: HEADER_ROW_INDEX,
        endRowIndex: rowCount,
        startColumnIndex: 0,
        endColumnIndex: INVENTORY_COLUMNS,
      },
      filterSpecs: [{columnIndex: COUNTRY_COLUMN, filterCriteria: {
        condition: {type: 'TEXT_EQ', values: [{userEnteredValue: country}]},
      }}],
    }},
  }));
  const links = countriesSorted.filter(country => matching.has(country)).map(country => ({
    country,
    url: `https://docs.google.com/spreadsheets/d/${SPREADSHEET_ID}/edit#gid=${SHEET_ID}&fvid=${matching.get(country)}`,
  }));
  return {
    spreadsheetId: SPREADSHEET_ID,
    sheetId: SHEET_ID,
    countries: countriesSorted,
    existingLinks: links,
    requests,
    requestsOnly: true,
  };
}

if (require.main === module) {
  try {
    check(process.argv.length >= 3,
      'Usage: node plan_context_inventory_views.cjs <snapshot.json> [additional country ...]');
    const snapshot = JSON.parse(fs.readFileSync(process.argv[2], 'utf8').replace(/^\uFEFF/, ''));
    const plan = buildPlan(snapshot, process.argv.slice(3));
    console.log(JSON.stringify(plan, null, 2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}

module.exports = {buildPlan};

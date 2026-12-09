'use strict';

const {isDeepStrictEqual} = require('node:util');

const editableMarker = '=N("WEED editable cells v1")=0';
const importedMarker = '=N("WEED protected imported evidence v1")=0';
const editableFill = {red: 224/255, green: 243/255, blue: 1}; // #E0F3FF
const importedFill = {red: 221/255, green: 210/255, blue: 238/255}; // #DDD2EE

function markerOf(rule) {
  const {condition} = rule.booleanRule ?? {};
  return condition?.type === 'CUSTOM_FORMULA' ? condition.values?.[0]?.userEnteredValue : undefined;
}

function isManaged(rule) {
  return [editableMarker, importedMarker].includes(markerOf(rule));
}

function isImportedId(id) {
  return String(id ?? '').trim() !== '' && !/^MANUAL-/i.test(String(id));
}

function overlaps(a, b) {
  return a.sheetId === b.sheetId &&
    a.startRowIndex < (b.endRowIndex ?? Infinity) &&
    (b.startRowIndex ?? 0) < a.endRowIndex &&
    a.startColumnIndex < (b.endColumnIndex ?? Infinity) &&
    (b.startColumnIndex ?? 0) < a.endColumnIndex;
}

function equivalent(existing, desired) {
  const format = existing.booleanRule.format;
  const color = format?.backgroundColorStyle?.rgbColor ?? format?.backgroundColor;
  const fill = desired.booleanRule.format.backgroundColorStyle.rgbColor;
  return markerOf(existing) === markerOf(desired) &&
    isDeepStrictEqual(existing.ranges, desired.ranges) &&
    Object.keys(format ?? {}).every(key => ['backgroundColor', 'backgroundColorStyle'].includes(key)) &&
    color && Object.entries(fill).every(([channel, value]) => Math.abs(color[channel] - value) < 1e-6) &&
    (color.alpha === undefined || color.alpha === 1);
}

function importedRanges(sheetId, rowCount, rows, width, editable) {
  const ranges = [];
  let start = 4;
  for (let row = 4; row <= Math.min(rowCount, rows.length); row++) {
    if (row < rowCount && isImportedId(rows[row]?.[0])) continue;
    if (row > start) {
      // Editable cells inside imported rows keep the manual-entry colour.
      const columns = editable
        .filter(range => range.startRowIndex <= start && start < range.endRowIndex)
        .map(range => [range.startColumnIndex, range.endColumnIndex]);
      let left = 0;
      for (const [leftEditable, rightEditable] of [...columns, [width,width]]) {
        if (left < leftEditable) ranges.push({
          sheetId, startRowIndex: start, endRowIndex: row, startColumnIndex: left, endColumnIndex: leftEditable,
        });
        left = rightEditable;
      }
    }
    start = row + 1;
  }
  return ranges;
}

function formatRule(ranges, marker, fill) {
  return {ranges, booleanRule: {
    condition: {type: 'CUSTOM_FORMULA', values: [{userEnteredValue: marker}]},
    format: {backgroundColorStyle: {rgbColor: fill}},
  }};
}

function ruleChanges(sheetId, rules, desired) {
  const indices = rules.flatMap((rule,index) => isManaged(rule) ? [index] : []);
  const unmanaged = rules.length - indices.length;
  // Retain already-correct rules at the end, preserving the existing blue rule when adding lavender.
  let keep = 0;
  while (keep < desired.length && indices[keep] === unmanaged + keep &&
    equivalent(rules[indices[keep]], desired[keep])) keep++;
  return [
    ...indices.slice(keep).reverse().map(index => ({deleteConditionalFormatRule: {sheetId,index}})),
    ...desired.slice(keep).map((rule,index) => ({addConditionalFormatRule: {rule,index:unmanaged+keep+index}})),
  ];
}

// The caller verifies the snapshot against the protection policy before using its ranges.
function planEditableHighlights(meta, protection, evidenceRows = {}) {
  const requests = [];
  const sheets = [];
  for (const target of protection.desired) {
    const {sheetId} = target.range;
    const sheet = meta.sheets.find(entry => entry.properties.sheetId === sheetId);
    const {title,gridProperties} = sheet.properties;
    const ranges = target.unprotectedRanges;
    const evidence = evidenceRows[title];
    const protectedImportedRanges = evidence
      ? importedRanges(sheetId, gridProperties.rowCount, evidence.rows, evidence.width, ranges)
      : [];
    const desired = [];
    if ((sheet.protectedRanges ?? []).some(p => p.description !== target.description &&
      p.warningOnly !== true && p.range && ranges.some(range => overlaps(range, p.range)))) {
      throw new Error('Additional hard protection overlaps editable cells in ' + title);
    }
    if (ranges.length) desired.push(formatRule(ranges, editableMarker, editableFill));
    if (protectedImportedRanges.length) {
      if (protectedImportedRanges.some(imported => ranges.some(editable => overlaps(imported,editable)))) {
        throw new Error('Imported and editable ranges overlap in ' + title);
      }
      desired.push(formatRule(protectedImportedRanges, importedMarker, importedFill));
    }
    if (desired.length) sheets.push({title, ranges, protectedImportedRanges});
    requests.push(...ruleChanges(sheetId, sheet.conditionalFormats ?? [], desired));
  }
  return {sheets, requests};
}

module.exports = {isImportedId, planEditableHighlights};

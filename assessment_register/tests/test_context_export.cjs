'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {indexContexts, verifyApproval} = require('../verify_context_export.cjs');
const {validatePins} = require('../targets.cjs');
const {renderGuard} = require('../materialize_guard.cjs');

function fixture() {
  const row = {
    Country: 'Example', 'Context key': 'Example-A', 'Application label': 'Área α',
    Group: 'Priority areas', 'Context URN': 'example.area_a', Grid: '30 m', CRS: 'EPSG:4326',
    'Temporal context': 'start=2024, end=2025', 'Boundary type': 'Spatial resource',
    'Boundary resource URN': 'example.boundary#tile=51λTS33', 'Available products': 'GET ML, GET RB',
    'Annotation status': 'Annotation found'
  };
  const doc = {
    schema: 'weed-register-contexts-v1', alignment_sha256: 'a'.repeat(64),
    sources: [{file: 'contexts.kim', sha256: 'b'.repeat(64)}], contexts: [row]
  };
  const rule = {
    runId: 'offline-run', contextKey: 'Example-A', country: 'Example', contextURN: 'example.area_a',
    assessmentId: 'stable-assessment', descriptor: {model: {product: 'GET ML'}},
    inventorySnapshot: {...row, 'Available products': 'GET RB, GET ML', 'Temporal context': 'start = 2024,end=2025'},
    assessmentSnapshot: {
      'Assessment ID': 'stable-assessment', Country: 'Example', 'Context key': 'Example-A',
      'Context URN': 'example.area_a', Product: 'GET ML'
    }
  };
  const approval = {
    schema: 'weed-rdm-association-approval-v1', inputs: {alignment: doc.alignment_sha256}, rules: [rule]
  };
  return {row, doc, rule, approval};
}

test('links a reviewed approval to the same exact alignment snapshot', () => {
  const {doc, approval} = fixture();
  assert.equal(verifyApproval(doc, indexContexts(doc), approval), 1);
  approval.inputs.alignment = 'c'.repeat(64);
  assert.throws(() => verifyApproval(doc, indexContexts(doc), approval), /different alignment snapshots/);
});

test('rejects renamed URNs, changed selectors and a wrong eligible product', () => {
  const {doc, rule, approval} = fixture();
  const index = indexContexts(doc);
  rule.assessmentSnapshot['Context URN'] = 'example.legacy_a';
  assert.throws(() => verifyApproval(doc, index, approval), /assessment identity/);
  rule.assessmentSnapshot['Context URN'] = rule.contextURN;
  rule.inventorySnapshot['Boundary resource URN'] = 'example.boundary#tile=51λTS34';
  assert.throws(() => verifyApproval(doc, index, approval), /inventory metadata/);
  rule.descriptor.model.product = 'EUNIS ML';
  assert.throws(() => verifyApproval(doc, index, approval), /context identity or product/);
});

test('rejects ambiguous exports and national overviews', () => {
  const {doc, row} = fixture();
  doc.contexts.push({...row});
  assert.throws(() => indexContexts(doc), /duplicate context key/);
  doc.contexts[1]['Context key'] = 'Example-B';
  assert.throws(() => indexContexts(doc), /duplicate context URN/);
  doc.contexts.pop();
  row.Group = 'National';
  assert.throws(() => indexContexts(doc), /National overview/);
  doc.schema = 'weed-register-contexts-v2';
  assert.throws(() => indexContexts(doc), /Unsupported/);
});

test('unresolved annotation is valid for review and cannot approve an import', () => {
  const {doc, row, approval} = fixture();
  row['Annotation status'] = 'Annotation not found';
  assert.throws(() => verifyApproval(doc, indexContexts(doc), approval), /context identity or product/);
});

test('private target pins must be present and distinguish TEST from production', () => {
  const pins = {
    TEST: {registerId: 'test-register', scriptId: 'test-script', uploadFolderId: 'test-folder'},
    PRODUCTION: {registerId: 'production-register', scriptId: 'production-script'}
  };
  assert.equal(validatePins(pins), pins);
  assert.equal(renderGuard('__WEED_TEST_FOLDER__ __WEED_TEST_REGISTER__ __WEED_PRODUCTION_REGISTER__', pins),
               'test-folder test-register production-register');
  assert.throws(() => renderGuard('__WEED_TEST_FOLDER__', pins), /Invalid guard template/);
  assert.throws(() => validatePins(), /distinct/);
  pins.PRODUCTION.registerId = pins.TEST.registerId;
  assert.throws(() => validatePins(pins), /distinct/);
});

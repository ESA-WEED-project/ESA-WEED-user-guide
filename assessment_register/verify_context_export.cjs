'use strict';
const fs = require('node:fs');
const crypto = require('node:crypto');
const SHA = /^[a-f0-9]{64}$/;
const FIELDS = [
  'Country', 'Context key', 'Application label', 'Group', 'Context URN', 'Grid', 'CRS',
  'Temporal context', 'Boundary type', 'Boundary resource URN', 'Available products', 'Annotation status'
];
const PRODUCTS = new Set(['EUNIS ML', 'GET ML', 'GET RB']);

function assert(ok, message) {
  if (!ok) throw new Error(message);
}

function productList(text) {
  return [...new Set(text.split(',').map(p => p.trim()).filter(Boolean))].sort();
}

function indexContexts(document) {
  assert(document?.schema === 'weed-register-contexts-v1', 'Unsupported context export schema');
  assert(SHA.test(document.alignment_sha256) && Array.isArray(document.sources) &&
         document.sources.length && document.sources.every(source =>
           typeof source?.file === 'string' && /^[^/\\:]+$/.test(source.file) && SHA.test(source.sha256)),
  'Context export lacks source provenance');
  assert(Array.isArray(document.contexts) && document.contexts.length, 'Context export is empty');
  const rows = new Map(), urns = new Set();
  for (const row of document.contexts) {
    assert(row && FIELDS.every(field => typeof row[field] === 'string'), 'Missing context fields');
    const key = row['Context key'], urn = row['Context URN'], country = row.Country;
    assert(country && key.startsWith(country + '-') && key.length > country.length + 1 &&
           key === key.trim() && !rows.has(key), 'Invalid or duplicate context key');
    assert(row.Group !== 'National' && !urn.includes('.contexts_national.'),
           'National overview cannot appear in the assessment export');
    const products = productList(row['Available products']);
    if (urn) {
      assert(urn === urn.trim() && !urns.has(urn), 'Invalid or duplicate context URN');
      urns.add(urn);
    }
    if (row['Annotation status'] === 'Annotation found') {
      assert(urn && products.length &&
             products.every(product => PRODUCTS.has(product)), 'Unresolved or duplicate active context identity');
    }
    rows.set(key, row);
  }
  return rows;
}

function comparable(field, value) {
  if (typeof value !== 'string') return undefined;
  if (['Country', 'Context key', 'Context URN', 'Boundary resource URN'].includes(field)) return value;
  if (field === 'Available products') return JSON.stringify(productList(value));
  if (field === 'Temporal context') return value.trim().replace(/\s*([=,])\s*/g, '$1');
  return value.trim();
}

function verifyApproval(document, contexts, approval) {
  assert(approval?.schema === 'weed-rdm-association-approval-v1' &&
         approval.inputs?.alignment === document.alignment_sha256,
         'Approval and context export refer to different alignment snapshots');
  assert(Array.isArray(approval.rules) && approval.rules.length, 'Approval has no approved rules');
  const runs = new Set();
  for (const rule of approval.rules) {
    assert(typeof rule?.runId === 'string' && rule.runId && !runs.has(rule.runId),
           'Invalid or duplicate approved run');
    runs.add(rule.runId);
    const row = contexts.get(rule.contextKey), product = rule.descriptor?.model?.product;
    const assessment = rule.assessmentSnapshot;
    assert(row?.['Annotation status'] === 'Annotation found' && rule.country === row.Country &&
           rule.contextURN === row['Context URN'] && productList(row['Available products']).includes(product),
           'Approved context identity or product disagrees with alignment');
    assert(assessment && typeof rule.assessmentId === 'string' && rule.assessmentId.trim() &&
           assessment['Assessment ID'] === rule.assessmentId && assessment.Country === rule.country &&
           assessment['Context key'] === rule.contextKey && assessment['Context URN'] === rule.contextURN &&
           assessment.Product === product, 'Approved assessment identity disagrees with alignment');
    assert(rule.inventorySnapshot && FIELDS.every(field =>
      comparable(field, rule.inventorySnapshot[field]) === comparable(field, row[field])),
    'Approved inventory metadata disagrees with alignment');
  }
  return runs.size;
}

function main(args) {
  assert(args.length === 1 || args.length === 2,
         'Usage: node verify_context_export.cjs <context-export.json> [approval.json]');
  const document = JSON.parse(fs.readFileSync(args[0], 'utf8'));
  const contexts = indexContexts(document);
  const result = {schema: document.schema, contexts: contexts.size, alignmentSha256: document.alignment_sha256};
  if (args[1]) {
    const raw = fs.readFileSync(args[1]);
    result.approvedRules = verifyApproval(document, contexts, JSON.parse(raw));
    result.approvalSha256 = crypto.createHash('sha256').update(raw).digest('hex');
  }
  console.log(JSON.stringify(result, null, 2));
}

if (require.main === module) {
  try { main(process.argv.slice(2)); }
  catch (error) { console.error(error.message); process.exitCode = 2; }
}

module.exports = {indexContexts, verifyApproval};

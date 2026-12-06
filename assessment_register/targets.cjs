'use strict';
const fs = require('node:fs');
const path = require('node:path');

const ID = /^[A-Za-z0-9_-]+$/;
const MODES = {
  TEST: {file: 'weed-rdm-test_secret.json', profile: 'weed-rdm-test'},
  PRODUCTION: {file: 'weed-rdm-prod_secret.json', profile: 'weed-rdm-prod'}
};

function validatePins(pins) {
  const {TEST, PRODUCTION} = pins || {};
  const ids = ['registerId', 'scriptId'];
  const valid = value => typeof value === 'string' && ID.test(value);
  if (!TEST || !PRODUCTION || !valid(TEST.uploadFolderId) ||
      ids.some(field => !valid(TEST[field]) || !valid(PRODUCTION[field]) ||
                        TEST[field] === PRODUCTION[field])) {
    throw new Error('Set distinct TEST and PRODUCTION target pins in targets.local.json');
  }
  return pins;
}

function readPins() {
  return validatePins(JSON.parse(fs.readFileSync(path.join(__dirname, 'targets.local.json'), 'utf8')));
}

function configPath(name) {
  return path.join(process.env.WEED_REGISTER_CONFIG_DIR || __dirname, name);
}

module.exports = {MODES, configPath, readPins, validatePins};

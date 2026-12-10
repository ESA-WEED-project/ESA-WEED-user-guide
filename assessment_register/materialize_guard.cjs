'use strict';
const fs = require('node:fs');
const path = require('node:path');
const {readPins, validatePins} = require('./targets.cjs');

function renderGuard(template, pins) {
  validatePins(pins);
  const substitutions = {
    __WEED_TEST_FOLDER__: pins.TEST.uploadFolderId,
    __WEED_TEST_REGISTER__: pins.TEST.registerId,
    __WEED_PRODUCTION_REGISTER__: pins.PRODUCTION.registerId
  };
  for (const [marker, value] of Object.entries(substitutions)) {
    if (template.split(marker).length !== 2) throw new Error('Invalid guard template');
    template = template.replace(marker, value);
  }
  return template;
}

if (require.main === module) {
  try {
    const pins = readPins();
    const dir = path.join(__dirname, 'apps_script');
    const template = fs.readFileSync(path.join(dir, 'rdm_guarded_import.gs.in'), 'utf8');
    const script = renderGuard(template, pins);
    fs.writeFileSync(path.join(dir, 'rdm_guarded_import.gs'), script, {flag: 'wx', mode: 0o600});
    console.log('Created the locally pinned Apps Script guard.');
  } catch (error) {
    console.error(error.code === 'EEXIST' ? 'Existing guard preserved.' : 'Could not materialize the local guard.');
    process.exitCode = 1;
  }
}

module.exports = {renderGuard};

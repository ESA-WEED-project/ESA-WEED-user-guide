/**
 * WEED register: run once from Extensions > Apps Script in the converted Google Sheet.
 * In Apps Script, add the advanced Google Sheets service (Services > + > Google Sheets API).
 * Run setupWEEDRegister as the workbook owner, review and authorize permissions.
 * Creates country filter views; protects source/lookup columns and technical sheets.
 * Existing unrelated views and protections are left unchanged.
 */
function setupWEEDRegister() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const countries = ['Cameroon','Colombia','Czech Republic','Georgia','Greece','Norway','Philippines','Slovakia','South Africa','Uganda','Vietnam'];
  const layouts = [
    {name:'Assessment register', country:1, cols:20, end:1004, keepBlank:false},
    {name:'Findings', country:2, cols:19, end:1004, keepBlank:true},
    {name:'Quantitative results', country:2, cols:20, end:1004, keepBlank:true},
    {name:'Reference review', country:2, cols:14, end:1004, keepBlank:true}
  ];
  const metadata = Sheets.Spreadsheets.get(ss.getId(), {fields:'sheets(properties(sheetId,title),filterViews(filterViewId,title))'});
  const byName = Object.fromEntries(metadata.sheets.map(s => [s.properties.title,s]));
  const requests = [];
  layouts.forEach(layout => {
    const sheet = ss.getSheetByName(layout.name);
    if (!sheet) throw new Error('Missing tab: '+layout.name);
    if (sheet.getMaxRows() < layout.end) sheet.insertRowsAfter(sheet.getMaxRows(),layout.end-sheet.getMaxRows());
    const existing = new Set((byName[layout.name].filterViews||[]).map(v=>v.title));
    countries.forEach(country=>{
      const title='WEED | '+country;
      if(existing.has(title)) return;
      const hiddenValues=countries.filter(c=>c!==country);
      if(!layout.keepBlank) hiddenValues.push('');
      requests.push({addFilterView:{filter:{title:title,range:{sheetId:sheet.getSheetId(),startRowIndex:3,endRowIndex:layout.end,startColumnIndex:0,endColumnIndex:layout.cols},filterSpecs:[{columnIndex:layout.country,filterCriteria:{hiddenValues:hiddenValues}}]}}});
    });
  });
  if(requests.length) Sheets.Spreadsheets.batchUpdate({requests:requests},ss.getId());
  // Remove the shared basic filters: users should use their individual filter views.
  layouts.forEach(layout=>{const f=ss.getSheetByName(layout.name).getFilter();if(f) f.remove();});
  // Restrict edits to imported data, formula fields and coordinator-only tabs.
  // Workbook owner and person running setup retain editing privileges.
  const protections=[['Assessment register','A:G'],['Findings','C:E'],['Quantitative results','C:D'],['Reference review','C:D'],['Assessment register','1:4'],['Findings','1:4'],['Quantitative results','1:4'],['Reference review','1:4']];
  const owner=Session.getEffectiveUser();
  function restrict(p, description) {
    p.setDescription(description); p.setWarningOnly(false); p.addEditor(owner);
    const others=p.getEditors().filter(e=>e.getEmail()!==owner.getEmail());
    if(others.length) p.removeEditors(others);
    if(p.canDomainEdit()) p.setDomainEdit(false);
  }
  protections.forEach(([name,range])=>{
    const sh=ss.getSheetByName(name), desc='WEED locked | '+range;
    if(!sh.getProtections(SpreadsheetApp.ProtectionType.RANGE).some(p=>p.getDescription()===desc)) restrict(sh.getRange(range).protect(),desc);
  });
  ['Instructions','Dashboard','Context inventory','Actions'].forEach(name=>{
    const sh=ss.getSheetByName(name), desc='WEED coordinator | '+name;
    if(!sh.getProtections(SpreadsheetApp.ProtectionType.SHEET).some(p=>p.getDescription()===desc)) restrict(sh.protect(),desc);
  });
  SpreadsheetApp.flush();
  ss.toast('Country filter views and protections configured. Review permissions before sharing.','WEED');
}

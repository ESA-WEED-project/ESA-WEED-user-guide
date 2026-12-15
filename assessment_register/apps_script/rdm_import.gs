/** v2 standalone importer, adapted from the tested v0.1 pilot. */
const RDM_IMPORT = {maxReviewPoints:100, maxInputRows:50000, headerRow:4, version:'2.3-step8c-revised'};
const RDM_HEADERS = {
 'Assessment register':['Assessment ID','Country','Context key','Application label','Product','Context URN','Round','Selected?','Priority','Assessor','Assessment date','Map year','Map version / filename'],
 'Quantitative results':['RDM run ID','Assessment ID','Country','Product','Validation method','Validation date','Reference dataset / version','Map version / filename','Level','Result scope','Class code','Total samples','Reference class samples','Mapped class samples','OA (%)','UA (%)','PA (%)','Excel export link','Interpretation / limitations','Validation area link / description'],
 'Findings':['Finding ID','Assessment ID','Country','Product','Context key','Scope','Level','Expected ecosystem code','Mapped ecosystem code','Issue category','Location / boundary link','Description / expected result','Method','Evidence link','Confidence','Severity','Action required?','Suggested action','Date'],
 'Reference review':['Review ID','Assessment ID','Country','Product','RDM point ID','Collection ID','Current label','Proposed label','Review reason','Evidence link','Proposed action','Status','RDM update date','Comments']
};
const RDM_FINDING_COUNT_COLUMN = 20; // U; T is reserved for the review priority formula.
const RDM_FINDING_COUNT_HEADERS = ['Affected count','Count metric','RDM run ID'];
const rdmText = x => String(x == null ? '' : x).trim();
// One unambiguous version token, including underscore-delimited map filenames.
function rdmVersionMatches(value,expected){
 const versions=[...new Set(rdmText(value).toUpperCase().match(/(?<![A-Z0-9])V[0-9]+(?![A-Z0-9])/g)||[])];
 return versions.length===1&&versions[0]===expected;
}
const rdmCode = x => /^(?:NA|N\/A|NaN|null)?$/i.test(rdmText(x)) ? '' : rdmText(x).split(/\s+/)[0];
const rdmFail = m => {throw new Error(m);};
function rdmInt(x, label) { if(rdmText(x)==='' || !Number.isSafeInteger(Number(x)) || Number(x)<0) rdmFail('Invalid count: '+label+' = '+x); return Number(x); }
function rdmPercent(x,label) {if(rdmText(x)==='' || !Number.isFinite(Number(x)) || Number(x)<0 || Number(x)>100) rdmFail('Invalid percent: '+label);return Number(x)/100;}
function rdmMeta(rows,label,required=true) {const a=rows.filter(r=>rdmText(r[0]).replace(/:$/,'').toLowerCase()===label.toLowerCase()); if(a.length>1) rdmFail('Duplicate metadata: '+label); if(!a.length || !rdmText(a[0][1])) {if(required)rdmFail('Missing metadata: '+label);return '';} return rdmText(a[0][1]);}
function rdmMethod(x){const m=rdmText(x).toLowerCase(); if(!m)return '';if(m==='onsite')return 'Onsite';if(m==='offsite')return 'Offsite';rdmFail('Unknown validation method: '+x);}
// Distinguish an absent label (legacy) from an explicitly empty field.
function rdmDeclaredMethod(rows){
 const value=rdmMeta(rows,'Validation Method',false);
 const present=rows.some(r=>rdmText(r[0]).replace(/:$/,'').toLowerCase()==='validation method');
 if(present&&!value)rdmFail('Empty Validation Method metadata');
 return rdmMethod(value);
}
function rdmValidRunId(id){
 if(typeof id!=='string')return false;if(/^\d+$/.test(id))return true;
 if(!/^\d{4}-\d{2}-\d{2}T\d{2}-\d{2}-\d{2}-\d{3}Z_[0-9a-f]{8}$/.test(id))return false;
 const t=id.split('_')[0],iso=t.slice(0,13)+':'+t.slice(14,16)+':'+t.slice(17,19)+'.'+t.slice(20),date=new Date(iso);
 return Number.isFinite(date.getTime())&&date.toISOString()===iso;
}
function rdmExportIdentity(name){
 const legacy=rdmText(name).match(/^confusion_matrix_(\d+)(?: \(\d+\))?\.xlsx$/i);
 if(legacy)return {runId:legacy[1],exportKey:'',format:'legacy'};
 const modern=rdmText(name).match(/^confusion_matrix_(\d{4}-\d{2}-\d{2}T\d{2}-\d{2}-\d{2}-\d{3}Z)_([0-9a-f]{8})(?: \(\d+\))?\.xlsx$/i);
 if(!modern)rdmFail('Unrecognized RDM export filename');
 const t=modern[1],iso=t.slice(0,13)+':'+t.slice(14,16)+':'+t.slice(17,19)+'.'+t.slice(20),date=new Date(iso);
 if(!Number.isFinite(date.getTime())||date.toISOString()!==iso)rdmFail('Invalid RDM export timestamp');
 const key=t+'_'+modern[2].toLowerCase();return {runId:key,exportKey:key,format:'timestamped'};
}
function rdmParseMatrix(rows,level){
 const h=rows.findIndex(r=>r.includes('Total') && r.includes('User Accuracy (%)'));
 if(h<0)rdmFail('Missing matrix header at level '+level);
 const tc=rows[h].indexOf('Total'), uc=rows[h].indexOf('User Accuracy (%)');
 if(tc<=2||uc!==tc+1)rdmFail('Unexpected matrix layout');
 const columns=rows[h].slice(2,tc).map(rdmCode);if(columns.some(x=>!x)||new Set(columns).size!==columns.length)rdmFail('Invalid reference class codes');
 const t=rows.findIndex((r,i)=>i>h && rdmText(r[1])==='Total');
 if(t<=h+1 || rdmText(rows[t+1]?.[1])!=='Producer Accuracy (%)')rdmFail('Missing totals or PA row');
 const classes=rows.slice(h+1,t).map(r=>rdmCode(r[1]));if(classes.some(x=>!x)||new Set(classes).size!==classes.length)rdmFail('Invalid map class codes');
 const counts=rows.slice(h+1,t).map((r,i)=>r.slice(2,tc).map((v,j)=>rdmInt(v,classes[i]+'/'+columns[j])));
 const mapped=counts.map(r=>r.reduce((a,b)=>a+b,0));const ref=columns.map((c,j)=>counts.reduce((a,r)=>a+r[j],0));
 mapped.forEach((n,i)=>{if(n!==rdmInt(rows[h+1+i][tc],'row total'))rdmFail('Row total mismatch');});ref.forEach((n,j)=>{if(n!==rdmInt(rows[t][2+j],'column total'))rdmFail('Column total mismatch');});
 const total=rdmInt(rdmMeta(rows,'Total Samples'),'Total Samples');if(mapped.reduce((a,b)=>a+b,0)!==total || total===0)rdmFail('Sample total mismatch/empty result');
 const union=[...new Set([...classes,...columns])];const pairCounts={};let diagonal=0;
 classes.forEach((c,i)=>columns.forEach((r,j)=>{const n=counts[i][j];if(n)pairCounts[JSON.stringify([c,r])]=n;if(c===r)diagonal+=n;}));
 const oa=rdmPercent(rdmMeta(rows,'Overall Accuracy (%)'),'OA');
 const ci=rdmMeta(rows,'Overall Accuracy (CI) ±',false);
 const close=(reported,calc)=>Math.abs(reported-calc)<=0.005001;
 if(!close(oa,diagonal/total))rdmFail('OA differs from unweighted count calculation; unsupported estimator');
 const stats=union.map(c=>{const i=classes.indexOf(c),j=columns.indexOf(c),m=i<0?0:mapped[i],r=j<0?0:ref[j],d=i<0||j<0?0:counts[i][j];const ua=m?rdmPercent(rows[h+1+i][uc],'UA '+c):null,pa=r?rdmPercent(rows[t+1][2+j],'PA '+c):null;if((m&&!close(ua,d/m))||(r&&!close(pa,d/r)))rdmFail('Class accuracy differs from count calculation: '+c);return {code:c,mapped:m,ref:r,correct:d,ua,pa};});
 const mi=rows.findIndex(r=>rdmText(r[0])==='Maps');if(mi<0)rdmFail('Missing Maps metadata');const files=[];for(let i=mi;i<rows.length&&(i===mi||!rdmText(rows[i][0]));i++){const f=rdmText(rows[i][1]);if(f)files.push(f);}if(!files.length||files.some(f=>!f.toLowerCase().endsWith('.tif')))rdmFail('Unexpected map file names');
 const bbox=rdmMeta(rows,'BBox GeoJSON',false);if(bbox)rdmGeometry(JSON.parse(bbox));
 return {level,total,diagonal,oa,ci,stats,pairCounts,files,bbox,refDataset:rdmMeta(rows,'Reference'),typology:rdmMeta(rows,'EO Type').toUpperCase(),mappings:rdmMeta(rows,'EO mappings'),method:rdmDeclaredMethod(rows),runId:rdmMeta(rows,'Validation Run ID',false),date:rdmMeta(rows,'Validation Date',false)};
}
function rdmParse(source,opts={}){
 const levels=[1,2,3].map(l=>{const rows=source['Level'+l+'Results'];if(!rows)rdmFail('Missing Level'+l+'Results');return rdmParseMatrix(rows,l);});
 const m=levels[0], same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 levels.forEach(l=>{if(l.typology!==m.typology||l.refDataset!==m.refDataset||l.mappings!==m.mappings||l.bbox!==m.bbox||!same([...l.files].sort(),[...m.files].sort()))rdmFail('Inconsistent metadata across levels');});
 const models=m.files.map(f=>{for(const [product,pattern] of RDM_MODEL_PATTERNS){const a=f.match(pattern);if(a)return {product,year:Number(a[1]),tile:a[2],version:a[3].toUpperCase()};}rdmFail('Unsupported map filename: '+f);});
 const {tile,...model}=models[0];if(m.typology!==model.product.split(' ')[0]||models.some(({tile,...x})=>!same(x,model)))rdmFail('Mixed or inconsistent model metadata');
 const tiles=[...new Set(models.map(x=>x.tile))].sort();
 const data=source.InputData;if(!data||data.length<2)rdmFail('Missing InputData');const header=data[0].map(rdmText);
 const required=['lat','lng','timestamp','tif_filename','tif_eo_type',...levels.flatMap(l=>['tif_level'+l.level,'ref_eo_level'+l.level])];if(required.some(h=>header.filter(x=>x===h).length!==1))rdmFail('Missing or duplicate InputData headers');
 const hasId=header.includes('Id'),hasCollection=header.includes('collectionId');
 const inferred=/_offsite\.parquet$/i.test(m.refDataset)&&!hasId&&!hasCollection?'Offsite':/^global_validation(?:_\d+)?\.parquet$/i.test(m.refDataset)&&hasId&&hasCollection?'Onsite':'';
 const declared=[...new Set(levels.map(l=>l.method).filter(Boolean))], manual=rdmMethod(opts.method);
 if(declared.length>1)rdmFail('Conflicting Validation Method across levels');
 if(declared.length&&levels.some(l=>!l.method))rdmFail('Validation Method missing from one or more levels');
 // The explicit field is authoritative; legacy naming inference is used only when absent.
 const method=declared[0]||manual||inferred;
 if(!method)rdmFail('Validation method unresolved');
 if(manual&&manual!==method||!declared.length&&manual&&inferred&&manual!==inferred)rdmFail('Conflicting validation method indicators');
 const methodSource=declared.length?'Export':manual?'User supplied':'Filename + schema (inferred)';
 // Structural safeguards are independent of inference. Do not generate reference reviews without IDs.
 if(method==='Onsite'&&(!hasId||!hasCollection))rdmFail('Onsite export lacks point identifiers');
 if(method==='Onsite'&&/_offsite\.parquet$/i.test(m.refDataset))rdmFail('Onsite method conflicts with Offsite dataset suffix');
 if(method==='Offsite'&&(hasId||hasCollection)&&/^global_validation(?:_\d+)?\.parquet$/i.test(m.refDataset))rdmFail('Offsite method conflicts with Onsite dataset and schema');
 const runIds=[...new Set(levels.map(l=>l.runId).filter(Boolean))];if(runIds.length>1||(runIds.length&&opts.runId&&runIds[0]!==String(opts.runId)))rdmFail('Conflicting validation run ID');
 if(runIds.some(id=>!rdmValidRunId(id))||opts.runId&&!rdmValidRunId(String(opts.runId)))rdmFail('Unverified validation run ID format');
 const dates=[...new Set(levels.map(l=>l.date).filter(Boolean))];if(dates.length>1)rdmFail('Conflicting validation dates');
 const rows=data.slice(1).filter(r=>r.some(v=>rdmText(v)!=='')).map(r=>Object.fromEntries(header.map((h,i)=>[h,r[i]])));
 const groups=new Map(),collections=new Set(),years={},aggregates=levels.map(()=>({})),availability=levels.map(()=>({included:0,mapMissing:0,refMissing:0,bothMissing:0}));const points=[];let mismatchRows=0;
 rows.forEach((r,idx)=>{const id=rdmText(r.Id),collection=rdmText(r.collectionId),file=rdmText(r.tif_filename),typ=rdmText(r.tif_eo_type).toUpperCase();
 if(!m.files.includes(file)||(typ!==m.typology&&rdmCode(typ)!=='')||(method==='Onsite'&&(!id||!collection)))rdmFail('Inconsistent point metadata row '+(idx+2));
 const lat=Number(r.lat),lng=Number(r.lng);if(rdmText(r.lat)===''||rdmText(r.lng)===''||!Number.isFinite(lat)||!Number.isFinite(lng)||Math.abs(lat)>90||Math.abs(lng)>180)rdmFail('Invalid coordinates');points.push([lng,lat]);if(collection)collections.add(collection);
 const timestamp=r.timestamp instanceof Date?r.timestamp.toISOString():rdmText(r.timestamp),yr=/^\d{4}/.test(timestamp)?Number(timestamp.slice(0,4)):null;const yearKey=yr===null?'Unknown':String(yr);years[yearKey]=(years[yearKey]||0)+1;
 const comparisons=[];levels.forEach((l,i)=>{const map=rdmCode(r['tif_level'+l.level]),ref=rdmCode(r['ref_eo_level'+l.level]),av=availability[i];if(!map||!ref){av[!map&&!ref?'bothMissing':!map?'mapMissing':'refMissing']++;return;}if(typ!==m.typology)rdmFail('Comparable record has inconsistent EO type');av.included++;const pair=JSON.stringify([map,ref]);aggregates[i][pair]=(aggregates[i][pair]||0)+1;comparisons.push({level:l.level,map,ref,file});});
 if(comparisons.some(c=>c.map!==c.ref))mismatchRows++;
 if(method==='Onsite'){const key=JSON.stringify([collection,id]);if(!groups.has(key))groups.set(key,{id,collection,lat,lng,timestamp,comparisons:[],rows:0});const g=groups.get(key);if(g.lat!==lat||g.lng!==lng)rdmFail('Repeated reference ID with conflicting coordinates');g.rows++;g.comparisons.push(...comparisons);}
 });
 levels.forEach((l,i)=>{const a=aggregates[i],b=l.pairCounts,keys=new Set([...Object.keys(a),...Object.keys(b)]);if([...keys].some(k=>(a[k]||0)!==(b[k]||0))||availability[i].included!==l.total)rdmFail('InputData disagrees with matrix at level '+l.level);l.availability=availability[i];});
 const disagreements=[];let repeated=0,conflicts=0;groups.forEach(g=>{if(g.rows>1)repeated++;const conflict=levels.some(l=>new Set(g.comparisons.filter(c=>c.level===l.level).map(c=>JSON.stringify([c.map,c.ref]))).size>1);if(conflict)conflicts++;const diff=g.comparisons.filter(c=>c.map!==c.ref);if(!diff.length)return;const best=diff.sort((a,b)=>b.level-a.level)[0];disagreements.push({...g,map:best.map,ref:best.ref,levels:[...new Set(diff.map(c=>c.level))].sort(),file:best.file,conflict});});
 return {levels,model,method,methodSource,collections:[...collections].sort(),years,disagreements,rows:rows.length,uniquePoints:method==='Onsite'?groups.size:null,repeated,conflicts,mismatchRows,tiles,areaType:m.bbox?'Polygon':'Tiles',geometry:m.bbox?JSON.parse(m.bbox):null,points,runId:runIds[0]||String(opts.runId||''),validationDate:dates[0]||''};
}
function rdmHasFindingCounts(sh){
 if(sh.getMaxColumns()<RDM_FINDING_COUNT_COLUMN+RDM_FINDING_COUNT_HEADERS.length)return false;
 const [headers]=sh.getRange(4,RDM_FINDING_COUNT_COLUMN+1,1,RDM_FINDING_COUNT_HEADERS.length).getDisplayValues();
 if(headers.every(value=>value===''))return false;
 if(!RDM_FINDING_COUNT_HEADERS.every((value,index)=>value===headers[index]))rdmFail('Unexpected Findings count headers');
 return true;
}
function rdmFindingCountCells(run,count,metric){
 if(!Number.isSafeInteger(count)||count<=0)rdmFail('Invalid affected count');
 return [count,metric,run];
}
function rdmMakeRows(parsed,o,findingCounts=new Map()){
 const p=parsed,m=p.model,a=o.assessmentId,run=String(o.runId),url=o.url,rdm=/^\d+$/.test(run)?'https://weed-rdm.iiasa.ac.at/confusionmatrix/'+run:url,tag='AUTO-'+run+'-'+encodeURIComponent(a)+'-',base=p.levels[0],sourceNote='Automatic evidence; pending expert review.';
 const dataset=[base.refDataset,...p.collections].join('; ');const mapDesc=m.year+' '+m.product+' '+m.version+'; '+base.files.length+' TIF files (see source export)';
 const q=[];p.levels.forEach(l=>{const row=(scope,code,ref,mapped,oa,ua,pa,note)=>[run,a,'','',p.method,o.validationDate||'',dataset,mapDesc,String(l.level),scope,code,l.total,ref,mapped,oa,ua,pa,url,note,rdm];q.push(row('Overall','','','',l.oa,'','',`${l.diagonal}/${l.total} agree; reported OA CI ± ${l.ci||'not provided'} (method unconfirmed). Method source: ${p.methodSource}. ${l.total}/${p.rows} InputData rows comparable. Area: ${p.areaType}; tiles: ${p.tiles.join(', ')}.`));l.stats.forEach(s=>q.push(row('Class',s.code,s.ref,s.mapped,'',s.ua??'',s.pa??'',`${s.correct} matching; ${s.ref} reference; ${s.mapped} mapped. ${!s.ref?'PA undefined. ':''}${!s.mapped?'UA undefined. ':''}Interpret with sample counts.`)));});
 const f=[];
 const frow=(suffix,scope,level,expected,mapped,category,description,action,count,metric)=>{
  const id=tag+'F-'+suffix;
  if(metric)findingCounts.set(id,rdmFindingCountCells(run,count,metric));
  return [id,a,'','','',scope,String(level),expected,mapped,category,rdm,sourceNote+' '+description,'Quantitative',url,'','','Investigation required',action,''];
 };
 const detailed=p.levels[2];Object.entries(detailed.pairCounts).sort().forEach(([key,n])=>{const [map,ref]=JSON.parse(key);if(map===ref)return;f.push(frow('PAIR-'+encodeURIComponent(ref)+'-'+encodeURIComponent(map),'Both',3,ref,map,'Ecosystem confusion',`${n} sample(s) labelled ${ref} are mapped as ${map}. Not a confirmed map error.`, 'Review independent evidence for this confusion; investigate the model only if errors are confirmed.',n,'Mismatching observations'));});
 const distribution=detailed.stats.map(s=>s.code+': '+s.ref).join('; ');
 f.push(frow('COVERAGE','Geographic area',3,'','','Other',`Reference sample distribution (${detailed.total} total): ${distribution}. Counts alone do not establish representativeness.`, 'Review thematic and spatial coverage; consider additional independent reference data if needed.'));
 const dated=Object.entries(p.years).filter(([y])=>y!=='Unknown'&&Number(y)!==m.year).reduce((a,[y,n])=>a+n,0);if(dated)f.push(frow('TIME','Geographic area',3,'','','Temporal inconsistency',`${dated}/${p.rows} InputData row timestamps differ in year from map ${m.year}. Distribution: ${JSON.stringify(p.years)}. Timestamp meaning requires confirmation.`, 'Check timestamp meaning and temporal compatibility before interpreting disagreements.',dated,'Observations with different years'));
 if(p.levels.some(l=>l.oa!==detailed.oa))f.push(frow('HIERARCHY','Geographic area',3,'','','Other',`Reported OA by level: ${p.levels.map(l=>'L'+l.level+' '+Math.round(l.oa*100)+'%').join('; ')}.`, 'Review disagreements at the relevant hierarchical level.'));
 p.levels.forEach(l=>{const av=l.availability;if(av.included<p.rows)f.push(frow('AVAIL-L'+l.level,'Geographic area',l.level,'','','Other',`${av.included}/${p.rows} rows included; mapped label only missing ${av.mapMissing}; reference label only missing ${av.refMissing}; both missing ${av.bothMissing}. Missing labels are not confirmed map gaps.`, 'Review availability and tile duplication before interpreting accuracy.',p.rows-av.included,'Rows missing labels'));});
 if(p.repeated)f.push(frow('REPEATED','Reference data',3,'','','Other',`${p.repeated} reference IDs occur on multiple rows; ${p.conflicts} have conflicting comparable labels at a level.`, 'Inspect tile evaluations; do not equate rows with independent points.',p.conflicts,p.conflicts?'Conflicting reference IDs':''));
 const review=p.method!=='Onsite'||p.disagreements.length>RDM_IMPORT.maxReviewPoints?[]:p.disagreements.map(r=>[tag+'R-'+encodeURIComponent(r.collection)+'-'+encodeURIComponent(r.id),a,'','',r.id,r.collection,r.ref,'',sourceNote+` Map ${r.map}; reference ${r.ref}; disagreement levels ${r.levels.join(', ')}. ${r.conflict?'Conflicting tile evaluations; ':''}Verify independently.`,url,'Investigate','Proposed','',`Run ${run}; lat ${r.lat}; lng ${r.lng}; timestamp ${r.timestamp}; map ${r.file}`]);
 return {'Quantitative results':q,'Findings':f,'Reference review':review};

}
function rdmSource(url){
 const match=rdmText(url).match(/^https:\/\/(?:docs\.google\.com\/spreadsheets\/d\/|drive\.google\.com\/file\/d\/)([\w-]+)(?:[/?#].*)?$/);if(!match)rdmFail('Use a Drive file or Google Sheets URL.');const id=match[1],file=DriveApp.getFileById(id);let temp='';
 try{let src;if(file.getMimeType()==='application/vnd.google-apps.spreadsheet'){src=SpreadsheetApp.openById(id);}else if(file.getMimeType()==='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'){temp=Drive.Files.create({name:'WEED RDM temporary '+Utilities.getUuid(),mimeType:'application/vnd.google-apps.spreadsheet'},file.getBlob(),{fields:'id'}).id;src=SpreadsheetApp.openById(temp);}else rdmFail('Unsupported file type: '+file.getMimeType());
 const result={};['Level1Results','Level2Results','Level3Results','InputData'].forEach(n=>{const s=src.getSheetByName(n);if(!s)rdmFail('Missing tab '+n);if(s.getLastRow()>RDM_IMPORT.maxInputRows||s.getLastColumn()>500)rdmFail('Export too large for pilot importer');result[n]=s.getDataRange().getValues().map(row=>row.map(v=>v instanceof Date?Utilities.formatDate(v,src.getSpreadsheetTimeZone(),"yyyy-MM-dd'T'HH:mm:ss"):v));});return {data:result,name:file.getName(),id};
 }finally{if(temp)DriveApp.getFileById(temp).setTrashed(true);}
}
function rdmReadTable(ss,name){
 const sh=ss.getSheetByName(name);
 if(!sh)rdmFail('Missing register tab: '+name);
 const h=RDM_HEADERS[name];
 const actual=sh.getRange(4,1,1,h.length).getDisplayValues()[0];
 const productColumn=h.indexOf('Product');
 const model=productColumn!==-1&&actual[productColumn]==='Model'&&
  !actual.includes('Product')&&actual.filter(value=>value==='Model').length===1;
 if(h.some((value,index)=>value!==actual[index]&&!(model&&index===productColumn)))
  rdmFail('Unexpected register headers: '+name);
 const range=sh.getRange(5,1,sh.getMaxRows()-4,h.length);
 return {sh,h,values:range.getValues(),formulas:range.getFormulas()};
}
function rdmKey(name,row){if(name==='Quantitative results')return [row[0],row[1],row[8],row[9],row[10]].map(rdmText).join('|');if(name==='Reference review')return [row[0]].map(rdmText).join('|');return rdmText(row[0]);}
function rdmPlan(ss,parsed,opts){
 if(!rdmValidRunId(String(opts.runId||''))||String(opts.runId)!==parsed.runId)rdmFail('Verified RDM run ID required for import');
 if(!/^\d+$/.test(parsed.runId)&&!opts.approvedRule)rdmFail('Timestamped run requires explicit coordinator approval');
 const a=rdmReadTable(ss,'Assessment register');const matches=a.values.map((r,i)=>({r,row:i+5})).filter(x=>rdmText(x.r[0])===opts.assessmentId);if(matches.length!==1)rdmFail('Assessment ID must identify exactly one row.');const ar=matches[0];const metadataRequests=[];const metadataFilled=[];
 const effective=ar.r.slice();
 if(opts.approvedRule){const rule=opts.approvedRule;rdmApprovalAssert(rule.assessmentId===opts.assessmentId&&rule.runId===parsed.runId,'approval target mismatch');rdmApprovalCheckTarget(ss,rule);for(const [field,change] of Object.entries(rule.metadataUpdates||{})){const j=a.h.indexOf(field);if(j<0||!['Map year','Map version / filename'].includes(field))rdmFail('Invalid approved map metadata field');if(String(ar.r[j]??'')===change.old){if(a.formulas[ar.row-5][j])rdmFail('Cannot fill formula-backed map metadata');effective[j]=change.new;metadataRequests.push({updateCells:{start:{sheetId:a.sh.getSheetId(),rowIndex:ar.row-1,columnIndex:j},rows:[{values:[rdmCell(field==='Map year'?Number(change.new):change.new)]}],fields:'userEnteredValue'}});metadataFilled.push(field);}else if(String(ar.r[j]??'')!==change.new)rdmFail('Approved map metadata changed');}}
 if(rdmText(effective[4])!==parsed.model.product||rdmText(effective[11])!==String(parsed.model.year)||!rdmVersionMatches(effective[12],parsed.model.version))rdmFail('Product, map year or version differs from selected assessment.');
 const qt=rdmReadTable(ss,'Quantitative results');if(qt.values.some(r=>rdmText(r[0])===String(opts.runId)&&rdmText(r[1])!==opts.assessmentId))rdmFail('Run already associated with a different assessment');
 const requests=[...metadataRequests],summary={},warnings=[];const findingCounts=new Map(),rows=rdmMakeRows(parsed,opts,findingCounts);const esc=String(opts.assessmentId);if(parsed.method==='Offsite')warnings.push('Offsite: no individual RDM reference correction requests generated.');if(parsed.disagreements.length>RDM_IMPORT.maxReviewPoints)warnings.push('Point review not populated: '+parsed.disagreements.length+' disagreements exceed cap '+RDM_IMPORT.maxReviewPoints+'. See original InputData.');
 if(ar.row===5)warnings.push('Example is in row 5. Existing lookup formulas may omit it; new imported rows will use a lookup starting at row 5.');
 Object.entries(rows).forEach(([name,items])=>{const t=rdmReadTable(ss,name);
 const hasCounts=name==='Findings'&&rdmHasFindingCounts(t.sh);
 const countRange=hasCounts?t.sh.getRange(5,RDM_FINDING_COUNT_COLUMN+1,t.values.length,RDM_FINDING_COUNT_HEADERS.length):null;
 const countValues=countRange?.getValues(),countFormulas=countRange?.getFormulas();
 const lookup=name==='Findings'?[2,3,4]:[2,3],existing=new Map(),vacant=[];t.values.forEach((r,i)=>{
 if(hasCounts&&!rdmText(r[0])&&(countValues[i].some(v=>v!=='')||countFormulas[i].some(Boolean)))
  rdmFail('Findings count cells are occupied without a Finding ID');
 const nonLookup=r.some((v,j)=>!lookup.includes(j)&&(rdmText(v)!==''||rdmText(t.formulas[i][j])!==''));if(nonLookup){const k=rdmKey(name,r);if(rdmText(r[0])){if(existing.has(k))rdmFail(name+': duplicate existing key '+k);existing.set(k,r);}}else if(lookup.every(j=>rdmText(r[j])==='')&&!opts.reservedRows?.[name]?.has(i+5))vacant.push(i+5);});
 if(name==='Findings'){
 const run=String(opts.runId),legacy=[...existing.values()].filter(r=>rdmLegacyFinding(r,run));
 for(const old of legacy){if(rdmText(old[1])!==opts.assessmentId)rdmFail('Legacy finding associated with a different assessment: '+rdmText(old[0]));const matches=items.filter(item=>rdmFindingEquivalent(old,item));if(matches.length!==1)rdmFail('Legacy finding '+rdmText(old[0])+' cannot be reconciled uniquely; review before import');}
 }
 let inserted=0,skipped=0;items.forEach(item=>{const key=rdmKey(name,item),old=existing.get(key);
 if(name==='Findings'){const aliases=rdmLegacyFindingMatch(existing,item,String(opts.runId));if(aliases.length){skipped++;warnings.push('Preserved legacy finding '+aliases.map(r=>rdmText(r[0])).join(', ')+(old?'; existing duplicate '+key+' requires review':''));return;}}
if(old){skipped++;if(name==='Quantitative results'){[4,11,12,13,14,15,16].forEach(j=>{const x=old[j],y=item[j];const equal=rdmText(x)===rdmText(y)||(y===''&&['—','N/A','-'].includes(rdmText(x)));if(!equal)rdmFail(name+' existing '+key+' differs in '+t.h[j]+': '+rdmText(x)+' vs '+rdmText(y));});if(rdmText(old[3])!==parsed.model.product)warnings.push(name+' existing '+key+' has noncanonical product '+rdmText(old[3]));}return;}
 if(!vacant.length)rdmFail('Not enough preformatted empty rows in '+name+'; extend the register before importing.');const row=vacant.shift();const vals=item.map((v,j)=>{if(lookup.includes(j)){const col=j===2?2:j===3?5:3;return {userEnteredValue:{formulaValue:`=IF(B${row}="","",IFERROR(VLOOKUP(B${row},'Assessment register'!$A$5:$G$${a.sh.getMaxRows()},${col},FALSE),"Check ID"))`}};}if(v===''||v==null)return {};if(typeof v==='number')return {userEnteredValue:{numberValue:v}};return {userEnteredValue:{stringValue:String(v)}};});requests.push({updateCells:{start:{sheetId:t.sh.getSheetId(),rowIndex:row-1,columnIndex:0},rows:[{values:vals}],fields:'userEnteredValue'}});
  const counts=hasCounts?findingCounts.get(item[0]):null;
  if(counts)requests.push({updateCells:{start:{sheetId:t.sh.getSheetId(),rowIndex:row-1,columnIndex:RDM_FINDING_COUNT_COLUMN},rows:[{values:counts.map(rdmCell)}],fields:'userEnteredValue'}});
  inserted++;existing.set(key,item);});summary[name]={new:inserted,skipped};});
 return {requests,summary,metadataFilled,warnings:[...new Set(warnings)],assessment:esc,model:parsed.model,method:parsed.method,methodSource:parsed.methodSource,years:parsed.years,disagreements:parsed.disagreements.length};
}

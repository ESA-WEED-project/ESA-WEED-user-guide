// Deliberately conservative: exact approved geometries/tile sets, or a run-specific
// coordinator-approved association. No nearest-centroid or majority-country guess.
function rdmGeometry(g){
 if(!g||!['Polygon','MultiPolygon'].includes(g.type)||!Array.isArray(g.coordinates))rdmFail('Invalid polygon geometry');
 const polys=g.type==='Polygon'?[g.coordinates]:g.coordinates;
 if(!polys.length||polys.some(p=>!Array.isArray(p)||!p.length||p.some(r=>!Array.isArray(r)||r.length<4||r.some(pt=>!Array.isArray(pt)||pt.length<2||!Number.isFinite(pt[0])||!Number.isFinite(pt[1])||Math.abs(pt[0])>180||Math.abs(pt[1])>90)||JSON.stringify(r[0].slice(0,2))!==JSON.stringify(r[r.length-1].slice(0,2)))))rdmFail('Invalid polygon coordinates');
 return g;
}
function rdmAreaKey(p){return p.areaType==='Polygon'?'Polygon:'+JSON.stringify(p.geometry):'Tiles:'+JSON.stringify([...p.tiles].sort());}
function rdmAssociate(p,rules){
 const overrides=(rules.runs||[]).filter(r=>String(r.runId)===p.runId);
 const exact=(rules.areas||[]).filter(r=>r.product===p.model.product&&Number(r.year)===p.model.year&&r.version===p.model.version&&r.areaType===p.areaType&&rdmAreaKey(r)===rdmAreaKey(p));
 const matches=overrides.length?overrides:exact;
 if(matches.length!==1)return {status:'Requires review',reason:matches.length?'Ambiguous association':'No approved context match; geometry/tile mapping needed'};
 const a=matches[0];if(!a.assessmentId||!a.country)return {status:'Requires review',reason:'Incomplete approved association'};
 return {status:'Matched',assessmentId:String(a.assessmentId),country:String(a.country),validationId:String(a.country).replace(/\s+/g,'_')+'_'+p.runId,source:overrides.length?'Coordinator run mapping':'Exact approved area'};
}

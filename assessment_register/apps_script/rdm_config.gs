// Keep deployment IDs and approved association rules in private Script Properties.
const RDM_MODEL_PATTERNS = [
 ['GET RB',/^WEED-RB-IUCNGET_.*_year(\d{4})_([^_]+)_(V\d+)_.*\.tif$/i],
 ['GET ML',/^extent-map-IUCNGET_year(\d{4})_([^_]+)_(V\d+)_.*\.tif$/i],
 ['EUNIS ML',/^extent-map-EUNIS2021plus_year(\d{4})_([^_]+)_(V\d+)_.*\.tif$/i]
];
function rdmConfig(){
 const p=PropertiesService.getScriptProperties().getProperties();
 if(!p.REGISTER_ID||!p.UPLOAD_FOLDER_ID)rdmFail('Set REGISTER_ID and UPLOAD_FOLDER_ID in Script Properties');
 if(p.DEPLOYMENT_MODE!=='TEST'&&p.DEPLOYMENT_MODE!=='PRODUCTION')rdmFail('Set DEPLOYMENT_MODE to TEST or PRODUCTION');
 return {registerId:p.REGISTER_ID,folderId:p.UPLOAD_FOLDER_ID,mode:p.DEPLOYMENT_MODE,associationFileId:p.ASSOCIATION_FILE_ID||'',revision:p.CONFIG_REVISION||'1'};
}

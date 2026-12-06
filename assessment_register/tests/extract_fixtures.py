"""Convert local RDM exports into JSON for offline JS regression tests (not committed)."""
import argparse, datetime, json, pathlib, re
import openpyxl
p=argparse.ArgumentParser();p.add_argument('folder',type=pathlib.Path);p.add_argument('output',type=pathlib.Path);a=p.parse_args()
fixtures={}
for f in sorted(a.folder.glob('confusion_matrix_*.xlsx')):
    m=re.match(r'confusion_matrix_(\d+)(?: \(\d+\))?\.xlsx$',f.name)
    key=m[1] if m else f.stem.removeprefix('confusion_matrix_')
    if key in fixtures: raise ValueError(f'Duplicate fixture {key}')
    w=openpyxl.load_workbook(f,read_only=True,data_only=True)
    try:
        fixtures[key]={}
        for s in w:
            s.reset_dimensions();fixtures[key][s.title]=list(s.values)
    finally: w.close()
a.output.write_text(json.dumps(fixtures,default=lambda x:x.isoformat() if isinstance(x,(datetime.date,datetime.datetime)) else str(x)),encoding='utf-8')

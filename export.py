from pathlib import Path
import pandas as pd
import json
root=Path(__file__).resolve().parent
d=pd.read_csv(root/'telemetry.csv')
p=pd.read_csv(root/'predictions.csv')
assert set(d.source)=={'SYNTHETIC'} and len(d)==43200
d=d[d.timestamp.between('2026-09-29 23','2026-09-30 23')]
fields=['cell_id','timestamp']
a=d.merge(p[fields+['risk_score','forecast_prb']],on=fields,how='left',validate='1:1')
assert a.risk_score.isna().equals(a.fault.eq(1)) and len(a)==1440
a['time']=a.timestamp.str[11:16]
cols='cell_id city technology time throughput latency prb fault risk_score forecast_prb rsrp rsrq sinr loss handover temperature next_fault'.split()
(root/'data.js').write_text('const rows='+a[cols].rename(columns=dict(zip(cols,'id city tech time rate delay load fault score forecast rsrp rsrq sinr loss handover temp next'.split()))).to_json(orient='records',double_precision=6)+';\nconst metrics='+(root/'metrics.json').read_text()+';')

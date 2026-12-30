from pathlib import Path
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier, RandomForestRegressor, IsolationForest
from sklearn.metrics import classification_report, average_precision_score, roc_auc_score, mean_absolute_error, confusion_matrix
import joblib, json
ROOT=Path(__file__).resolve().parent
FEATURES=['rsrp','rsrq','sinr','prb','latency','loss','throughput','handover','temperature','hour']
def generate():
    rng=np.random.default_rng(42); rows=[]
    for i in range(60):
        stress=0.; fault=0
        for t in pd.date_range('2026-09-01',periods=24*30,freq='h'):
            stress=max(0, .8*stress+rng.normal(0,.3)+(rng.random()<.025)*2)
            fault=int(rng.random()<min(.8,.008+.16*stress+.35*fault))
            load=np.clip(48+25*np.cos((t.hour-20)*np.pi/12)+rng.normal(0,9)+stress*12,2,100)
            rsrp=-90+rng.normal(0,6)-stress*4; sinr=20+rng.normal(0,3)-stress*3
            rows.append([t,f'SIM-{i:03}', ['Pune','Mumbai','Nashik'][i%3], '5G' if i%2 else '4G',rsrp,-10+rng.normal(0,2)-stress,sinr,load, max(3,12+load*.25+stress*8+fault*35+rng.normal(0,4)),max(0,.2+stress*.5+fault*3+rng.normal(0,.2)),max(0,(110-load)*(2 if i%2 else 1)+rng.normal(0,5)-fault*20),np.clip(99-stress*2-fault*8+rng.normal(0,1),0,100),35+load*.2+stress*4+rng.normal(0,2),t.hour,fault])
    d=pd.DataFrame(rows,columns=['timestamp','cell_id','city','technology',*FEATURES,'fault']); d['next_fault']=d.groupby('cell_id').fault.shift(-1); d['next_prb']=d.groupby('cell_id').prb.shift(-1); d['availability_pct']=100*(1-d.fault); d['source']='SYNTHETIC'; return d

def main():
    d=generate(); d.to_csv(ROOT/'telemetry.csv',index=False); x=d.dropna().copy(); x=x[x.fault==0].copy(); train=x[x.timestamp<'2026-09-21']; test=x[x.timestamp>='2026-09-22'].copy(); model=RandomForestClassifier(n_estimators=100,min_samples_leaf=20,random_state=42,n_jobs=2,class_weight='balanced'); model.fit(train[FEATURES],train.next_fault); p=model.predict_proba(test[FEATURES])[:,1]; pred=(p>=.5).astype(int); reg=RandomForestRegressor(n_estimators=60,min_samples_leaf=15,random_state=42,n_jobs=2).fit(train[FEATURES],train.next_prb); q=reg.predict(test[FEATURES]); iso=IsolationForest(contamination=.05,random_state=42).fit(train[FEATURES]); test['risk_score']=p; test['forecast_prb']=q; test['anomaly']=iso.predict(test[FEATURES])==-1; test['health_score']=100*(1-p); test['possible_cause']=np.select([test.prb>85,test.sinr<10,test.temperature>60,test.loss>2],['High utilization','Poor radio quality','High temperature','Packet loss'],default='Review telemetry'); test.to_csv(ROOT/'predictions.csv',index=False); metrics={'train_rows':len(train),'test_rows':len(test),'test_prevalence':float(test.next_fault.mean()),'average_precision':average_precision_score(test.next_fault,p),'roc_auc':roc_auc_score(test.next_fault,p),'confusion_matrix':confusion_matrix(test.next_fault,pred).tolist(),'classification':classification_report(test.next_fault,pred,output_dict=True,zero_division=0),'prb_mae':mean_absolute_error(test.next_prb,q),'persistence_mae':mean_absolute_error(test.next_prb,test.prb)}; (ROOT/'metrics.json').write_text(json.dumps(metrics,indent=2)); joblib.dump({'classifier':model,'regressor':reg,'anomaly':iso,'features':FEATURES},ROOT/'models.joblib'); print(json.dumps(metrics,indent=2))
if __name__=='__main__': main()

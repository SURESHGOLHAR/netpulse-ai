const $=s=>document.querySelector(s), times=[...new Set(rows.map(r=>r.time))],
avg=(a,k)=>a.reduce((s,r)=>s+r[k],0)/a.length,
fmt=n=>n==null?'—':n.toFixed(1), risk=r=>r.score==null?'—':Math.round(r.score*100),
status=r=>r.fault?'Fault':r.score>=.5?'Watch':'Normal',
colors=['#2861ed','#079c90','#8756de','#e56946'],
icons=['M5 19V14M10 19V10M15 19V6M20 19V3','M3 16a9 9 0 1 1 18 0M12 14l5-6M4 19h16','M12 3a9 9 0 1 0 .01 0M12 7v6l4 2','M12 3L2 21H22ZM12 9v5M12 17v1'],
units={rate:'Mbps',load:'%',delay:'ms',sinr:'dB'},labels={rate:'Throughput',load:'PRB utilization',delay:'Latency',sinr:'SINR'};
let page=0,metric='rate',now=[],historyRows=[],filter='',query='',reviewed=new Set();
const current=()=>historyRows.filter(r=>r.time==='22:00'), series=(k,tech)=>times.map(t=>avg(historyRows.filter(r=>r.time===t&&(!tech||r.tech===tech)),k));
function card(label,v,u,caption,i,a){
 let m=a?Math.min(...a):0;
 return '<article><label><span class="ico" style="--bg:'+colors[i]+'14;--c:'+colors[i]+'"><svg width="21" height="21" viewBox="0 0 24 24"><path d="'+icons[i]+'" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"/></svg></span>'+label+'</label><div class="num">'+v+' <span>'+u+'</span></div><small>'+caption+'</small>'+(a?'<svg class="spark" viewBox="0 0 100 39" preserveAspectRatio="none"><polyline points="'+a.map((x,j)=>j*99/23+','+(35-31*(x-m)/(Math.max(...a)-m||1))).join(' ')+'" fill="none" stroke="'+colors[i]+'" stroke-width="2" stroke-linejoin="round"/></svg>':'')+'</article>'
}
function trend(){
 let lines=[$('#tech').value].filter(Boolean);if(!lines.length)lines=['4G','5G'];
 let vals=lines.map(t=>series(metric,t)), max=Math.ceil(Math.max(...vals.flat())/20)*20;
 let x=i=>49+i*26,y=v=>209-v*192/max;
 let svg='<svg class="chart" viewBox="0 0 680 245" role="img" aria-label="Hourly mean '+labels[metric]+'">';
 for(let i=0;i<=4;i++){let v=max*i/4;svg+='<path d="M49 '+y(v)+'H647" stroke="#dfe7f2" stroke-dasharray="4 4"/><text x="39" text-anchor="end" y="'+(y(v)+5)+'" fill="#61738d" font-size="13">'+v+'</text>'}
 for(let i of [0,4,8,12,16,20,23])svg+='<text x="'+x(i)+'" y="234" text-anchor="middle" font-size="13" fill="#61738d">'+times[i]+'</text>';
 let legend='';
 vals.forEach((a,j)=>{
 let c=colors[+(lines[j]==='5G')],path=a.map((v,i)=>(i?'L':'M')+x(i)+' '+y(v)).join(' ');
 legend+='<span><i class="dot" style="background:'+c+'"></i>'+lines[j]+'</span>';
 svg+='<defs><linearGradient id="g'+j+'" x2="0" y2="1"><stop stop-color="'+c+'" stop-opacity=".16"/><stop offset="1" stop-color="'+c+'" stop-opacity=".01"/></linearGradient></defs><path d="'+path+' L647 209H49Z" fill="url(#g'+j+')"/><path d="'+path+'" stroke="'+c+'" stroke-width="3" stroke-linejoin="round" fill="none"/><circle cx="647" cy="'+y(a[23])+'" r="5" stroke="white" stroke-width="2" fill="'+c+'"/>'
 });
 svg+=times.map((t,i)=>'<rect x="'+(x(i)-13)+'" width="26" height="210" fill="transparent" onpointerenter="hint('+i+')" onclick="hint('+i+')"/>').join('')+'</svg>';
 window.hint=i=>$('#hint').textContent=times[i]+'   ·   '+lines.map((t,j)=>t+'   '+fmt(vals[j][i])+' '+units[metric]).join('   /   ');
 return '<section><div class="flex"><h2>Network performance</h2><select aria-label="Performance metric" onchange="metric=this.value;render()">'+Object.keys(labels).map(k=>'<option value="'+k+'" '+(metric===k?'selected':'')+'>'+labels[k]+'</option>').join('')+'</select></div><div class="legend">'+legend+'<small>Hourly mean · '+units[metric]+'</small></div><div class="plot">'+svg+'</div><div id="hint"></div></section>'
}
function queue(){
 let ranked=now.filter(r=>!r.fault).sort((a,b)=>b.score-a.score);
 return '<section><div class="flex"><h2>Next-hour risk</h2><button class="link" onclick="go(1)">View all</button></div><p class="muted">Top scores out of 100 · 23:00 IST</p>'+ranked.slice(0,5).map(r=>'<button class="risk" onclick="openCell(\''+r.id+'\')"><span>'+r.id+'<small>'+r.city+' · '+r.tech+'</small></span><span class="rail"><i style="width:'+risk(r)+'%;background:'+(r.score>=.7?'#eb5862':r.score>=.5?'#f39b35':'#3786dc')+'"></i></span>'+risk(r)+'</button>').join('')+'<small>Watch threshold ≥ 50 · Active faults excluded</small></section>'
}
function filtered(){return now.filter(r=>(!filter||status(r)===filter||filter==='Reviewed'&&reviewed.has(r.id))&&(r.id+' '+r.city).toLowerCase().includes(query.toLowerCase()))}
function table(){
 let a=filtered();$('#body').innerHTML=a.map(r=>'<tr><td><button class="link" onclick="openCell(\''+r.id+'\')">'+r.id+'</button></td><td>'+r.city+'</td><td>'+r.tech+'</td><td><span class="pill '+(r.fault?'red':r.score>=.5?'orange':'')+'">'+status(r)+'</span>'+(reviewed.has(r.id)?' ✓':'')+'</td><td>'+fmt(r.rate)+'</td><td>'+fmt(r.delay)+'</td><td>'+fmt(r.load)+'</td><td>'+risk(r)+'</td><td><button class="link" onclick="openCell(\''+r.id+'\')">Inspect</button></td></tr>').join('')||'<tr><td colspan="9">No matching cells. Try another status or cell ID.</td></tr>';$('#count').textContent=a.length
}
function render(){
 historyRows=rows.filter(r=>(!$('#city').value||r.city===$('#city').value)&&(!$('#tech').value||r.tech===$('#tech').value));
 now=current().sort((a,b)=>b.fault-a.fault||b.score-a.score);
 let f=now.filter(r=>r.fault).length,n=now.length;
 $('#heading').textContent=['Network overview','Cells & faults','Model evaluation'][page];
 $('#date').textContent=page===2?'Held-out simulation · 22–30 Sep 2026 · All cities and networks':'Maharashtra  /  30 Sep 2026, 22:00 IST  ·  '+n+' cells';
 $('#controls').style.display=page===2?'none':'flex';
 document.querySelectorAll('nav button').forEach((b,i)=>b.classList.toggle('on',i===page));
 if(page===2)return evaluation();
 $('#view').innerHTML='<div class="cards">'+card('Availability',fmt(100*(1-f/n)),'% ',n-f+' of '+n+' cells online',0,series('fault').map(v=>1-v))+card('Throughput',fmt(avg(now,'rate')),'Mbps','Mean per cell',1,series('rate'))+card('Latency',fmt(avg(now,'delay')),'ms','Mean per cell',2,series('delay'))+card('Active faults',f,'',now.filter(r=>r.score>=.5).length+' on watch for 23:00',3,series('fault'))+'</div>'+(page===0?'<div class="grid">'+trend()+queue()+'</div>':'')+
 '<section><div class="flex"><h2>Cell status <span class="pill blue" id="count"></span></h2><div class="actions"><input type="search" id="search" placeholder="Find cell or city" aria-label="Find cell or city"><select id="status" aria-label="Cell status"><option value="">All statuses</option><option>Fault</option><option>Watch</option><option>Normal</option><option>Reviewed</option></select></div></div><div class="scroll pad"><table><thead><tr>'+['Cell ID','City','Network','Status','Mbps','Latency (ms)','PRB (%)','Risk / 100','Details'].map(v=>'<th>'+v+'</th>').join('')+'</tr></thead><tbody id="body"></tbody></table></div><small>Risk scores are rounded. A dash means the cell is already in fault. Review marks last until you reload.</small></section>';
 $('#search').value=query;$('#search').oninput=e=>{query=e.target.value;table()};$('#status').value=filter;$('#status').onchange=e=>{filter=e.target.value;table()};table();if(!page)hint(23)
}
function go(i){page=i;filter=query='';render();window.scrollTo(0,0)}
function dataGrid(obj){return '<div class="data">'+Object.entries(obj).map(([k,v])=>'<div><small>'+k+'</small><strong>'+v+'</strong></div>').join('')+'</div>'}
function openCell(id){
 let r=now.find(r=>r.id===id),d=$('#detail'),action=r.fault?'Check the current alarm and compare packet loss and handovers with prior hours.':r.load>85?'Review capacity and load balancing. PRB utilization exceeds 85%.':r.sinr<10?'Check interference and radio coverage. SINR is below 10 dB.':r.temp>60?'Inspect cooling. Simulated temperature exceeds 60 °C.':'Compare neighboring cells and review recent trends before escalating.';
 d.innerHTML='<div class="flex"><h2>'+id+' · '+r.city+' · '+r.tech+'</h2><button onclick="document.querySelector(\'dialog\').close()">Close</button></div><p>'+status(r)+' at 22:00 IST</p>'+dataGrid({'Next-hour risk':r.fault?'Unscored':risk(r)+' / 100','PRB forecast':r.fault?'Unscored':fmt(r.forecast)+'%','RSRP':fmt(r.rsrp)+' dBm','RSRQ':fmt(r.rsrq)+' dB','SINR':fmt(r.sinr)+' dB','Packet loss':fmt(r.loss)+'%','Handover success':fmt(r.handover)+'%','Temperature':fmt(r.temp)+' °C'})+'<b>Suggested review</b><p>'+action+'</p><details class="pad"><summary>Reveal simulated outcome at 23:00</summary><p>'+(r.next?'Fault recorded':'No fault recorded')+(r.fault?' · Excluded from prediction':(r.score>=.5)===!!r.next?' · Correct classification':r.next?' · Missed fault':' · False alert')+'</p></details><button class="primary" id="ack">'+(reviewed.has(id)?'Undo review':'Mark reviewed')+'</button>';
 $('#ack').onclick=()=>{reviewed.has(id)?reviewed.delete(id):reviewed.add(id);d.close();table()};d.showModal()
}
function evaluation(){
 let [[tn,fp],[fn,tp]]=metrics.confusion_matrix;
 $('#view').innerHTML='<div class="cards">'+card('Precision',fmt(100*tp/(tp+fp)),'%','Alerts followed by a fault',0)+card('Recall',fmt(100*tp/(tp+fn)),'%','Faults caught in advance',1)+card('ROC AUC',metrics.roc_auc.toFixed(3),'','Fault ranking quality',2)+card('PRB error',fmt(metrics.prb_mae),'pp','Mean absolute error',3)+'</div><div class="grid"><section><h2>Next-hour fault classification</h2><p>Random forest · 50/100 cutoff · '+metrics.test_rows.toLocaleString()+' scored cell-hours</p>'+dataGrid({'Correct alerts':tp,'False alerts':fp,'Missed faults':fn,'Correct negatives':tn})+'<p>Only '+tp+' of '+(tp+fn)+' faults were flagged. Use the model for exploratory ranking. A high score is not a calibrated probability.</p></section><section><h2>Load forecast</h2><p class="pad">Lower error is better. Values are percentage points of PRB utilization.</p>'+[["Random forest",metrics.prb_mae],["Repeat current load",metrics.persistence_mae]].map(([k,v])=>'<div class="pad">'+k+' · '+v.toFixed(2)+'<div class="rail"><i style="background:#2760e8;width:'+v*7+'%"></i></div></div>').join('')+'<p>The forecast reduced mean absolute error by '+fmt(100*(1-metrics.prb_mae/metrics.persistence_mae))+'% on this simulation.</p></section></div><section><h2>How the model was tested</h2><p class="pad">Training used 1–20 September. A one-day gap separated training and testing. The model used signal, traffic, temperature and hour features from functioning cells to predict the next hour. All 60 simulated cells occur in both periods.</p><p>Average precision was '+metrics.average_precision.toFixed(3)+' against a fault prevalence of '+fmt(100*metrics.test_prevalence)+'%. These results do not establish accuracy on real networks.</p></section>'
}
$('#save').onclick=()=>{
 let a=filtered();if(!a.length){alert('No cells match your filters.');return}
 let keys=Object.keys(a[0]).filter(k=>k!=='next'),link=document.createElement('a');
 link.href=URL.createObjectURL(new Blob([['source,date_IST,'+keys.join(',')+',status,reviewed',...a.map(r=>['SYNTHETIC','2026-09-30',...keys.map(k=>r[k]),status(r),reviewed.has(r.id)].join(','))].join('\n')],{type:'text/csv'}));link.download='netpulse-synthetic-2200.csv';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000)
};
document.querySelectorAll('nav button').forEach((b,i)=>b.onclick=()=>go(i));$('#tech').onchange=$('#city').onchange=render;render()

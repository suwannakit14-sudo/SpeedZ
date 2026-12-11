(() => {
"use strict";
const $ = id => document.getElementById(id);
const els = {
 start:$("startBtn"), startText:$("startBtnText"), status:$("statusText"), pill:$("statusPill"),
 gauge:$("gaugeValue"), label:$("gaugeLabel"), phase:$("gaugePhase"), ring:$("gaugeRing"),
 dl:$("downloadValue"), ul:$("uploadValue"), ping:$("pingValue"), jitter:$("jitterValue"),
 serverSelect:$("serverSelect"), serverName:$("serverName"), chart:$("speedChart"),
 chartPhase:$("chartPhase"), chartCurrent:$("chartCurrent"), history:$("historyList"),
 share:$("shareBtn"), copy:$("copyBtn"), export:$("exportBtn"), toast:$("toast")
};
const state={busy:false,servers:[],chosen:null,result:null,points:[],history:loadHistory(),current:0};
const fmt=(n,d=2)=>Number.isFinite(n)?n.toFixed(d):"—";
function toast(msg){els.toast.textContent=msg;els.toast.classList.add("show");clearTimeout(toast.t);toast.t=setTimeout(()=>els.toast.classList.remove("show"),2600)}
function loadHistory(){try{return JSON.parse(localStorage.getItem("zenya-speedtest-history")||"[]")}catch{return[]}}
function saveHistory(){localStorage.setItem("zenya-speedtest-history",JSON.stringify(state.history.slice(0,20)));renderHistory()}
function renderHistory(){
 if(!state.history.length){els.history.innerHTML='<div class="empty-state">Your test sessions will appear here.</div>';els.export.disabled=true;return}
 els.export.disabled=false;
 els.history.innerHTML=state.history.slice(0,8).map(x=>`<div class="history-item"><div><strong>${x.down} ↓ &nbsp; ${x.up} ↑ Mbps</strong><small>${new Date(x.date).toLocaleString()}</small></div><div class="history-speeds">${x.ping} ms</div></div>`).join("");
}
function updateNetwork(){
 const c=navigator.connection||navigator.mozConnection||navigator.webkitConnection;
 $("connectionType").textContent=navigator.onLine?"Online":"Offline";
 $("effectiveType").textContent=c?.effectiveType?.toUpperCase()||"Not available";
 $("downlinkEstimate").textContent=c?.downlink?c.downlink+" Mbps":"Not available";
}
function drawChart(){
 const canvas=els.chart,ctx=canvas.getContext("2d"),ratio=window.devicePixelRatio||1,w=canvas.clientWidth,h=116;
 canvas.width=w*ratio;canvas.height=h*ratio;ctx.scale(ratio,ratio);ctx.clearRect(0,0,w,h);
 ctx.strokeStyle="rgba(255,255,255,.07)";ctx.lineWidth=1;
 for(let i=1;i<4;i++){let y=h*i/4;ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y);ctx.stroke()}
 const pts=state.points;if(pts.length<2)return;
 const max=Math.max(10,...pts)*1.15;
 const coords=pts.map((v,i)=>({x:i/(Math.max(pts.length-1,1))*w,y:h-(v/max)*(h-8)-4}));
 const grad=ctx.createLinearGradient(0,0,0,h);grad.addColorStop(0,"rgba(167,107,255,.35)");grad.addColorStop(1,"rgba(167,107,255,0)");
 ctx.beginPath();coords.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.lineTo(w,h);ctx.lineTo(0,h);ctx.closePath();ctx.fillStyle=grad;ctx.fill();
 ctx.beginPath();coords.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.strokeStyle="#b68aff";ctx.lineWidth=2;ctx.shadowColor="#9d5cff";ctx.shadowBlur=9;ctx.stroke();ctx.shadowBlur=0;
}
function setStatus(text,busy=false){els.status.textContent=text.toUpperCase();els.pill.classList.toggle("busy",busy);els.start.disabled=busy;els.startText.textContent=busy?"TEST IN PROGRESS":"START SPEED TEST"}
function setGauge(label,value,phase){els.label.textContent=label;els.gauge.textContent=fmt(value);els.phase.textContent=phase;state.current=value||0;els.chartCurrent.textContent=fmt(value)+" Mbps"}
function setMetric(name,value,unit){const el=$(name+"Value");el.textContent=fmt(value,name==="ping"||name==="jitter"?1:2);const bar=$(name+"Bar");if(bar){let pct=name==="ping"||name==="jitter"?Math.max(8,100-Math.min(value,100)):Math.min(100,value/1000*100);bar.style.width=pct+"%"}}
function urlFor(s,key){return new URL(s[key],s.server.endsWith("/")?s.server:s.server+"/").href}
function xhr({url,method="GET",body=null,onProgress,timeout=30000,responseType="text"}){
 return new Promise((resolve,reject)=>{
  const x=new XMLHttpRequest();x.open(method,url,true);x.timeout=timeout;x.responseType=responseType;
  x.onload=()=>{if(x.status>=200&&x.status<300)resolve(x);else reject(new Error("เซิร์ฟเวอร์ตอบกลับ HTTP "+x.status))};
  x.onerror=()=>reject(new Error("เชื่อมต่อเซิร์ฟเวอร์ไม่ได้ (อาจติด CORS หรือเซิร์ฟเวอร์ปิด)"));
  x.ontimeout=()=>reject(new Error("เซิร์ฟเวอร์ตอบสนองช้าเกินไป"));
  x.onabort=()=>reject(new Error("ยกเลิกการทดสอบ"));
  if(onProgress){if(method==="GET")x.onprogress=e=>onProgress(e.loaded);else x.upload.onprogress=e=>onProgress(e.loaded)}
  x.send(body);
 });
}
async function pingServer(s){
 const samples=[];
 for(let i=0;i<3;i++){
  const u=urlFor(s,"pingURL")+"?cors=true&zenya="+Date.now()+"_"+i;
  const t=performance.now();await xhr({url:u,timeout:10000});samples.push(performance.now()-t);
 }
 const avg=samples.reduce((a,b)=>a+b,0)/samples.length;
 const jitter=samples.slice(1).reduce((a,b,i)=>a+Math.abs(b-samples[i]),0)/(samples.length-1);
 return {avg,jitter};
}
async function chooseServer(){
 const value=els.serverSelect.value;
 if(value!=="auto"){const s=state.servers.find(x=>x.name===value);if(!s)throw new Error("ไม่พบเซิร์ฟเวอร์ที่เลือก");const p=await pingServer(s);return {...s,ping:p.avg,jitter:p.jitter}}
 setStatus("Finding best server",true);els.phase.textContent="กำลังค้นหาเซิร์ฟเวอร์";
 const tested=await Promise.allSettled(state.servers.map(async s=>({...s,...await pingServer(s)})));
 const good=tested.filter(x=>x.status==="fulfilled").map(x=>x.value).sort((a,b)=>a.avg-b.avg);
 if(!good.length)throw new Error("ไม่พบเซิร์ฟเวอร์ที่เชื่อมต่อได้ ลองใหม่ภายหลัง");
 return good[0];
}
async function downloadTest(s){
 const url=urlFor(s,"dlURL")+"?cors=true&ckSize=12000000&zenya="+Date.now();
 const start=performance.now();let last=0;let latest=0;
 await xhr({url,timeout:45000,responseType:"arraybuffer",onProgress:loaded=>{
  const now=performance.now();if(now-last>180){latest=loaded;last=now;const mbps=loaded*8/((now-start)/1000)/1e6;setGauge("DOWNLOAD",mbps,"กำลังวัด Download");state.points.push(mbps);if(state.points.length>42)state.points.shift();drawChart()}
 }});
 const seconds=(performance.now()-start)/1000;
 return 12*8/seconds;
}
async function uploadTest(s){
 const size=5*1024*1024;const data=new Uint8Array(size);crypto.getRandomValues(data.subarray(0,Math.min(size,65536)));
 for(let i=65536;i<size;i++)data[i]=data[i%65536];
 const blob=new Blob([data],{type:"application/octet-stream"});
 const url=urlFor(s,"ulURL")+"?cors=true&zenya="+Date.now();
 const start=performance.now();
 await xhr({url,method:"POST",body:blob,timeout:45000,onProgress:loaded=>{
  const elapsed=(performance.now()-start)/1000;const mbps=elapsed>0?loaded*8/elapsed/1e6:0;
  setGauge("UPLOAD",mbps,"กำลังวัด Upload");state.points.push(mbps);if(state.points.length>42)state.points.shift();drawChart();
 }});
 return size*8/((performance.now()-start)/1000)/1e6;
}
async function runTest(){
 if(state.busy)return;state.busy=true;state.points=[];drawChart();state.result=null;els.share.disabled=els.copy.disabled=true;
 [els.dl,els.ul,els.ping,els.jitter].forEach(e=>e.textContent="—");
 try{
  setStatus("Finding server",true);
  const s=await chooseServer();state.chosen=s;els.serverName.textContent=s.name;els.ping.textContent=fmt(s.ping,1);els.jitter.textContent=fmt(s.jitter,1);
  setMetric("ping",s.ping);setMetric("jitter",s.jitter);
  els.chartPhase.textContent="DOWNLOAD";
  setStatus("Download test",true);const down=await downloadTest(s);setMetric("download",down);els.summaryDown.textContent=fmt(down)+" Mbps";
  els.chartPhase.textContent="UPLOAD";
  setStatus("Upload test",true);const up=await uploadTest(s);setMetric("upload",up);els.summaryUp.textContent=fmt(up)+" Mbps";
  els.summaryPing.textContent=fmt(s.ping,1)+" ms";$("sessionTag").textContent="COMPLETED";
  state.result={down:fmt(down),up:fmt(up),ping:fmt(s.ping,1),jitter:fmt(s.jitter,1),server:s.name,date:new Date().toISOString()};
  state.history.unshift(state.result);saveHistory();els.share.disabled=els.copy.disabled=false;
  setGauge("COMPLETE",down,"ทดสอบเสร็จสิ้น");setStatus("Test completed",false);toast("ทดสอบเสร็จเรียบร้อย");
 }catch(err){setStatus("Test failed",false);els.phase.textContent="เกิดข้อผิดพลาด";toast(err.message||"เกิดข้อผิดพลาด");console.error(err)}
 finally{state.busy=false;els.start.disabled=false;els.startText.textContent="START SPEED TEST"}
}
function resultText(){const r=state.result;if(!r)return"";return `ZENYA SPEEDTEST\nDownload: ${r.down} Mbps\nUpload: ${r.up} Mbps\nPing: ${r.ping} ms\nJitter: ${r.jitter} ms\nServer: ${r.server}\n${new Date(r.date).toLocaleString()}`}
async function copyResult(){try{await navigator.clipboard.writeText(resultText());toast("คัดลอกผลทดสอบแล้ว")}catch{toast("เบราว์เซอร์ไม่อนุญาตให้คัดลอก")}}
async function shareResult(){if(!state.result)return;try{if(navigator.share)await navigator.share({title:"ZENYA SPEEDTEST",text:resultText()});else await copyResult()}catch(e){if(e.name!=="AbortError")toast("ไม่สามารถแชร์ได้")}}
function exportCSV(){
 const rows=[["Date","Download Mbps","Upload Mbps","Ping ms","Jitter ms","Server"],...state.history.map(r=>[r.date,r.down,r.up,r.ping,r.jitter,r.server])];
 const csv="\uFEFF"+rows.map(row=>row.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(",")).join("\r\n");
 const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"}));a.download="zenya-speedtest-history.csv";a.click();URL.revokeObjectURL(a.href)
}
async function init(){
 try{
  const res=await fetch("servers.json",{cache:"no-store"});if(!res.ok)throw Error("server list unavailable");
  const list=await res.json();state.servers=list.filter(s=>s.server?.startsWith("https://")&&s.dlURL&&s.ulURL&&s.pingURL);
  state.servers.forEach(s=>{const o=document.createElement("option");o.value=s.name;o.textContent=s.name;els.serverSelect.append(o)});
 }catch(e){toast("โหลดรายชื่อเซิร์ฟเวอร์ไม่สำเร็จ")}
 renderHistory();updateNetwork();drawChart();
}
els.start.addEventListener("click",runTest);els.copy.addEventListener("click",copyResult);els.share.addEventListener("click",shareResult);els.export.addEventListener("click",exportCSV);
$("clearHistoryBtn").addEventListener("click",()=>{state.history=[];saveHistory();toast("ล้างประวัติแล้ว")});
$("themeBtn").addEventListener("click",()=>document.body.classList.toggle("soft-glow"));
els.serverSelect.addEventListener("change",()=>{const v=els.serverSelect.value;els.serverName.textContent=v==="auto"?"Auto select when testing":v});
window.addEventListener("resize",drawChart);window.addEventListener("online",updateNetwork);window.addEventListener("offline",updateNetwork);
if(navigator.connection)navigator.connection.addEventListener?.("change",updateNetwork);
init();
})();
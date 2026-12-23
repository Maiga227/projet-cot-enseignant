import http from "node:http";
import { WebSocket } from "ws";
function sleep(ms){ return new Promise(r=>setTimeout(r,ms)); }
function fetchJson(url, method="GET"){ return new Promise((resolve,reject)=>{ const req = http.request(url, { method }, res=>{ let d=""; res.on("data",c=>d+=c); res.on("end",()=>{ try{resolve(JSON.parse(d));}catch(e){reject(new Error(d.slice(0,200)));} }); }); req.on("error",reject); req.end(); }); }
async function newTab(url){ return fetchJson(`http://127.0.0.1:9223/json/new?${encodeURIComponent(url)}`, "PUT"); }
async function cdp(wsUrl, commands){ return new Promise((resolve,reject)=>{ const ws = new WebSocket(wsUrl); let id=0; const pending=new Map(); const results=[]; const send=(method,params)=>new Promise((res,rej)=>{ const i=++id; pending.set(i,{res,rej}); ws.send(JSON.stringify({id:i,method,params})); }); ws.on("open", async ()=>{ try { for (const c of commands){ const r = await send(c.method, c.params||{}); results.push(r); } ws.close(); resolve(results); } catch(e){ ws.close(); reject(e); } }); ws.on("message", (data)=>{ const m=JSON.parse(data.toString()); if (m.id && pending.has(m.id)){ const {res,rej}=pending.get(m.id); pending.delete(m.id); if(m.error) rej(new Error(JSON.stringify(m.error))); else res(m.result); } }); ws.on("error", reject); }); }
export { newTab, cdp, sleep };

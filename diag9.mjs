import { newTab } from "./cdp.mjs";
import { WebSocket } from "ws";
const SCREEN = process.env.SCREEN || "/enseignant/messages";
const tab = await newTab("about:blank");
const pageWs = new WebSocket(tab.webSocketDebuggerUrl);
await new Promise((res) => pageWs.on("open", res));
let pid = 0; const pp = new Map();
pageWs.on("message", (d) => { const m = JSON.parse(d); if (m.id && pp.has(m.id)) { const {res}=pp.get(m.id); pp.delete(m.id); res(m.result); } });
function psend(m,p){ return new Promise((res,rej)=>{const i=++pid;pp.set(i,{res,rej});pageWs.send(JSON.stringify({id:i,method:m,params:p}));});}
await psend("Network.enable", {});
await psend("Page.enable", {});
await psend("Network.setCookie", { name: "uconnect_teacher_session", value: "E-_R4uTgHfjw6pK-lgeo2oK6vmCznyPBykALzP5ul14", domain: "172.16.10.63", path: "/", httpOnly: true });
await psend("Page.navigate", { url: "http://172.16.10.63:3000" + SCREEN });
await new Promise(r=>setTimeout(r,7000));
const r = await psend("Runtime.evaluate", { expression: "JSON.stringify({url:location.href, vw:innerWidth, title:document.title, sw:document.documentElement.scrollWidth})", returnByValue: true });
console.log("RESULT:", r.result.value);
pageWs.close();

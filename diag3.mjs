import { newTab, cdp, sleep } from "./cdp.mjs";
import fs from "node:fs";
import { WebSocket } from "ws";

const BASE = process.env.BASE || "http://172.16.10.63:3000";
const W = parseInt(process.env.CAP_W || "375", 10);
const H = parseInt(process.env.CAP_H || "812", 10);
const SCREEN = process.env.SCREEN || "/enseignant/messages";
const TOKEN = process.env.TOKEN;

const tab = await newTab("about:blank");
const wsUrl = tab.webSocketDebuggerUrl;
const pageWs = new WebSocket(tab.webSocketDebuggerUrl);
await new Promise((res) => pageWs.on("open", res));
let pid = 0;
const pp = new Map();
pageWs.on("message", (d) => {
  const m = JSON.parse(d);
  if (m.id && pp.has(m.id)) {
    const { res } = pp.get(m.id);
    pp.delete(m.id);
    res(m.result);
  }
});
function psend(method, params) {
  return new Promise((res, rej) => {
    const i = ++pid;
    pp.set(i, { res, rej });
    pageWs.send(JSON.stringify({ id: i, method, params }));
  });
}

await psend("Network.enable", {});
await psend("Page.enable", {});
const sc = await psend("Network.setCookie", { name: "uconnect_teacher_session", value: TOKEN, domain: "172.16.10.63", path: "/", httpOnly: true });
console.log("setCookie", JSON.stringify(sc));
await psend("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: 1, mobile: W < 768 });
await psend("Page.navigate", { url: BASE + SCREEN });
await sleep(7000);

const diag = await psend("Runtime.evaluate", {
  expression: `
    (function(){
      const vw = window.innerWidth;
      const doc = document.documentElement;
      const body = document.body;
      const overflow = [];
      const all = document.querySelectorAll('*');
      for (const el of all) {
        const r = el.getBoundingClientRect();
        if (r.right > vw + 1) {
          overflow.push({ tag: el.tagName, cls: (el.className||'').toString().slice(0,80), right: Math.round(r.right), width: Math.round(r.width), left: Math.round(r.left) });
        }
      }
      const calcEls = [];
      for (const el of all) {
        const cs = getComputedStyle(el);
        for (const prop of ['width','maxWidth','minWidth','left','right','margin','padding']) {
          const v = cs[prop];
          if (v && v.includes('100vw')) calcEls.push({ tag: el.tagName, cls: (el.className||'').toString().slice(0,60), prop, value: v });
        }
      }
      const fab = document.querySelector('.mailFab, .mailFabFolders, .mailFabInContent');
      const fabRect = fab ? fab.getBoundingClientRect() : null;
      return {
        vw, scrollWidth: doc.scrollWidth, bodyScrollWidth: body.scrollWidth,
        overflowCount: overflow.length,
        overflow: overflow.slice(0,40),
        calcCount: calcEls.length,
        calc: calcEls.slice(0,40),
        fab: fab ? { cls: fab.className, right: Math.round(fabRect.right), width: Math.round(fabRect.width), left: Math.round(fabRect.left) } : null,
        title: document.title,
        url: location.href
      };
    })()
  `,
  returnByValue: true,
});
console.log(JSON.stringify(diag.result.value, null, 2));

pageWs.close();
try { await fetch(`http://127.0.0.1:9223/json/close/${tab.id}`); } catch (e) {}
console.log("done");

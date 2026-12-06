/**
 * Escala → seletor de feriado do CO: aviso de feriado que ainda não aconteceu
 * (2026-12-06). SÓ AVISO — nunca bloqueia (decisão do usuário).
 *
 * Caso real: Mariana (Pengold) — CO de 03/12/2026 ligado a Finados 2027
 * (02/11/2027) enquanto Finados 2026 seguia Pendente (ano errado no seletor).
 *
 * Cobre (Chrome real, perfil temporário, fixtures — nunca a produção):
 *  - opção de feriado posterior ao dia do CO marcada "ainda não aconteceu";
 *  - escolher Finados 2027 mostra o aviso e sugere Finados 2026 da lista;
 *  - escolher Finados 2026 (já ocorrido) não mostra aviso;
 *  - confirmar com o feriado futuro NÃO é bloqueado: rascunho com o CO,
 *    toast de aviso; salvar grava o CO ligado ao feriado escolhido;
 *  - feriado futuro sem homônimo na lista: aviso sem sugestão.
 * Parte 2 — Controle de Feriados (campo "Data de compensação" da linha):
 *  - data antes do feriado: grava normalmente (não bloqueia) + toast de aviso
 *    sugerindo o homônimo pendente do funcionário;
 *  - data depois do feriado: sem aviso.
 *
 * Uso: node scripts/verify-co-feriado-futuro.mjs
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import puppeteer from "puppeteer-core";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
let passed = 0;
let failed = 0;
function assert(cond, msg) {
  if (cond) { passed += 1; console.log(`  ✓ ${msg}`); }
  else { failed += 1; console.error(`  ✗ FALHOU: ${msg}`); }
}

const pending = (employeeId) => ({ employeeId, compensationDate: "", scheduledCoDate: "", status: "Pendente", origin: "Manual" });
const fixture = () => ({
  employees: [
    { id: "mari", name: "Mariana Fixture", status: "Ativo", admissionDate: "2020-01-01", fixedDay: "Segunda-feira", department: "COZINHA" }
  ],
  manualScale: {},
  manualScaleMeta: {},
  vacations: [],
  absences: [],
  holidays: [
    { id: "h-fin26", name: "Finados", date: "2026-11-02", workedEmployees: [pending("mari")] },
    { id: "h-fin27", name: "Finados", date: "2027-11-02", workedEmployees: [pending("mari")] },
    { id: "h-carn27", name: "Carnaval 2027", date: "2027-02-09", workedEmployees: [pending("mari")] }
  ]
});

const chrome = [
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Microsoft/Edge/Application/msedge.exe"
].find((p) => fs.existsSync(p));
if (!chrome) {
  console.error("Chrome/Edge não encontrado — instale o Chrome para rodar esta suíte.");
  process.exit(1);
}
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "rh-co-futuro-"));
const fileUrl = (rel) => pathToFileURL(path.join(root, rel)).href;
const html = path.join(tmp, "escala.html");
fs.writeFileSync(html, `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8">
<link rel="stylesheet" href="${fileUrl("css/style.css")}"></head><body>
<div id="toastContainer"></div><section id="escala"></section>
<script>
  window.__toasts = []; window.confirm = () => true; window.alert = () => {};
  window.App = { renderCurrent: () => {}, toast: (m, t) => window.__toasts.push({ m, t }), formatDisplayName: (n) => String(n || ""),
    escapeHTML: (v) => String(v == null ? "" : v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])) };
</script>
${["js/import-utils.js", "js/data.js", "js/scale-rules.js", "js/scale-5x2.js", "js/escala.js"].map((s) => `<script src="${fileUrl(s)}"></script>`).join("\n")}
</body></html>`);
const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), "rh-co-futuro-profile-"));
const browser = await puppeteer.launch({ executablePath: chrome, headless: "new", userDataDir, args: ["--no-sandbox", "--allow-file-access-from-files"] });
try {
  console.log("\n=== TESTE: Escala — aviso de CO com feriado que ainda não aconteceu ===\n");
  const page = await browser.newPage();
  await page.setViewport({ width: 1600, height: 1000 });
  const pageErrors = [];
  page.on("pageerror", (err) => pageErrors.push(String(err)));
  await page.goto(pathToFileURL(html).href, { waitUntil: "load" });
  await page.evaluate((fx) => {
    const A = window.AppData;
    A.setActiveCompany?.("Chez Pitu");
    A.setPageCompany?.("escala", "Chez Pitu");
    Object.assign(A.getCompanyData("Chez Pitu"), fx);
    window.EscalaModule.render(document.getElementById("escala"), "2026-12");
  }, fixture());

  const openPicker = (date) => page.evaluate((date) => {
    document.getElementById("coHolidayPicker")?.closest(".modal-backdrop")?.remove();
    document.querySelector("#editScale")?.click();
    const select = document.querySelector(`.scale-select[data-employee="mari"][data-date="${date}"]`);
    select.value = "CO";
    select.dispatchEvent(new Event("change", { bubbles: true }));
    return [...document.querySelectorAll("#coHolidaySelect option")].map((o) => ({ v: o.value, t: o.textContent }));
  }, date);
  const choose = (id) => page.evaluate((id) => {
    const sel = document.querySelector("#coHolidaySelect");
    sel.value = id;
    sel.dispatchEvent(new Event("change", { bubbles: true }));
    const w = document.getElementById("coPickerWarning");
    return { hidden: w.hidden, text: w.textContent, visible: w.getBoundingClientRect().height > 0 };
  }, id);

  console.log("[1] Lista do seletor (CO em 03/12/2026)");
  const opts = await openPicker("2026-12-03");
  const label = (id) => opts.find((o) => o.v === id)?.t || "";
  assert(/ainda não aconteceu/.test(label("h-fin27")), `Finados 2027 marcado (${label("h-fin27")})`);
  assert(/ainda não aconteceu/.test(label("h-carn27")), "Carnaval 2027 marcado");
  assert(label("h-fin26") && !/ainda não aconteceu/.test(label("h-fin26")), `Finados 2026 sem marca (${label("h-fin26")})`);
  let w = await page.evaluate(() => document.getElementById("coPickerWarning").hidden);
  assert(w === true, "Sem feriado escolhido: sem aviso");

  console.log("[2] Aviso ao escolher");
  w = await choose("h-fin27");
  assert(!w.hidden && w.visible, "Finados 2027: aviso visível");
  assert(/Finados \(02\/11\/2027\) ainda não aconteceu no dia deste CO \(03\/12\/2026\)/.test(w.text), `Texto com feriado e dia do CO (${w.text.slice(0, 90)})`);
  assert(/Na lista também há Finados \(02\/11\/2026\)/.test(w.text), "Sugere Finados 2026 da lista");
  assert(/só um aviso/.test(w.text), "Diz que é só aviso");
  w = await choose("h-fin26");
  assert(w.hidden && !w.visible, "Finados 2026 (já ocorrido): aviso some");
  w = await choose("h-carn27");
  assert(!w.hidden && !/Na lista também há/.test(w.text), "Carnaval 2027 sem homônimo: aviso sem sugestão");

  console.log("[3] Não bloqueia");
  await choose("h-fin27");
  const toastsAntes = await page.evaluate(() => window.__toasts.length);
  await page.evaluate(() => document.querySelector("#coPickerConfirm").click());
  let s = await page.evaluate(() => ({
    picker: Boolean(document.getElementById("coHolidayPicker")),
    toast: window.__toasts.slice(-1)[0]
  }));
  assert(!s.picker, "Confirmar fecha o seletor (não bloqueia)");
  assert(s.toast?.t === "warning" && /ainda não aconteceu/.test(s.toast.m) && (await page.evaluate(() => window.__toasts.length)) > toastsAntes, "Toast de aviso ao confirmar");
  await page.evaluate(() => document.querySelector("#saveScale").click());
  s = await page.evaluate(() => window.AppData.getCompanyData("Chez Pitu").manualScale["mari|2026-12-03"]);
  assert(s?.code === "CO" && s?.linkedHolidayId === "h-fin27", "Salvar grava o CO ligado ao feriado escolhido (sem bloqueio)");

  console.log("[4] Feriado já ocorrido não avisa no confirmar");
  await openPicker("2026-12-10");
  await choose("h-fin26");
  const n = await page.evaluate(() => window.__toasts.length);
  await page.evaluate(() => document.querySelector("#coPickerConfirm").click());
  s = await page.evaluate((n) => window.__toasts.slice(n).filter((t) => /ainda não aconteceu/.test(t.m)).length, n);
  assert(s === 0, "CO com Finados 2026: nenhum aviso");
  assert(pageErrors.length === 0, `Sem erros de JavaScript (${pageErrors.join(" | ")})`);

  // ── Parte 2: Controle de Feriados ─────────────────────────────────────────
  console.log("[5] Controle de Feriados — data de compensação digitada");
  const fhtml = path.join(tmp, "feriados.html");
  const fscripts = ["js/import-utils.js", "js/data.js", "js/company-ui.js", "js/inactive-employees.js", "js/lixeira.js",
    "js/scale-rules.js", "js/scale-5x2.js", "js/feriados-report.js", "js/feriados.js"];
  fs.writeFileSync(fhtml, `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8">
<link rel="stylesheet" href="${fileUrl("css/style.css")}"></head><body><section id="feriados"></section>
<script>window.__toasts=[];window.confirm=()=>true;window.alert=()=>{};
window.AppAuth={isLoggedIn:()=>true,getUser:()=>({email:"tela@teste.com"})};
window.App={renderCurrent:()=>{},toast:(m,t)=>window.__toasts.push({m,t}),formatDisplayName:(n)=>String(n||""),escapeHTML:(v)=>String(v==null?"":v).replace(/[&<>"']/g,(c)=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))};</script>
${fscripts.map((s) => `<script src="${fileUrl(s)}"></script>`).join("\n")}</body></html>`);
  const fpage = await browser.newPage();
  await fpage.setViewport({ width: 1600, height: 1000 });
  const ferrors = [];
  fpage.on("pageerror", (e) => ferrors.push(String(e)));
  await fpage.goto(pathToFileURL(fhtml).href, { waitUntil: "load" });
  await fpage.evaluate((fx) => {
    const A = window.AppData;
    A.setActiveCompany?.("Pengold");
    A.setPageCompany?.("feriados", "Pengold");
    Object.assign(A.getCompanyData("Pengold"), fx);
    window.FeriadosModule.render(document.getElementById("feriados"));
  }, fixture());
  const typeComp = (holidayId, value) => fpage.evaluate((holidayId, value) => {
    const input = document.querySelector(`[data-compensation-date="${holidayId}|mari"]`);
    if (!input) return { missing: true };
    const n = window.__toasts.length;
    input.focus();
    input.value = value;
    input.dispatchEvent(new Event("blur"));
    const row = window.AppData.getCompanyData("Pengold").holidays.find((h) => h.id === holidayId).workedEmployees.find((w) => w.employeeId === "mari");
    return { saved: row.compensationDate, toasts: window.__toasts.slice(n) };
  }, holidayId, value);
  let f = await typeComp("h-fin27", "2026-12-20");
  assert(!f.missing, "Campo de data de compensação de Finados 2027 na tabela");
  assert(f.saved === "2026-12-20", `Data gravada normalmente — não bloqueia (${f.saved})`);
  const aviso = (f.toasts || []).find((t) => /ainda não aconteceu/.test(t.m));
  assert(aviso?.t === "warning", "Toast de aviso: feriado ainda não aconteceu");
  assert(/Finados \(02\/11\/2027\) ainda não aconteceu na data de compensação informada \(20\/12\/2026\)/.test(aviso?.m || ""), `Texto do aviso (${(aviso?.m || "").slice(0, 100)})`);
  assert(/Esse funcionário também tem Finados \(02\/11\/2026\) pendente/.test(aviso?.m || ""), "Sugere Finados 2026 pendente do funcionário");
  f = await typeComp("h-fin26", "2026-12-21");
  assert(f.saved === "2026-12-21" && !(f.toasts || []).some((t) => /ainda não aconteceu/.test(t.m)), "Finados 2026 com data depois do feriado: sem aviso");
  assert(ferrors.length === 0, `Sem erros de JavaScript no Controle de Feriados (${ferrors.join(" | ")})`);
} finally {
  await browser.close();
  fs.rmSync(tmp, { recursive: true, force: true });
  try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}
}

console.log(`\nResultado: ${passed} passou, ${failed} falhou\n`);
process.exit(failed ? 1 : 0);

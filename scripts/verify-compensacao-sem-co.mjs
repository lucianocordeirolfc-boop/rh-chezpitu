/**
 * Alerta "Compensação de feriado sem CO na escala" (2026-11-29).
 *
 * Caso real: Edna 16/11 e Tatiane 19/11 — o feriado registrava a compensação
 * no dia, mas a escala tinha FOLGA lançada à mão (prevalece sobre o CO
 * automático). O alerta é SÓ AVISO: não altera dado nenhum.
 *
 * Cobre:
 *  - lógica (AppData.getCompensationScaleConflicts): FOLGA manual, código de
 *    trabalho (TR), dia em branco ("" manual) e FÉRIAS geram alerta; CO manual
 *    ligado, CO automático (sem manual) e feriado excluído não geram; dias fora
 *    do mês não entram; nada é gravado;
 *  - tela (Chrome real, perfil temporário, sem Firebase): painel aparece com
 *    nome/feriado/código; some quando o dia passa a CO no rascunho e é salvo.
 *
 * Fixtures — nunca a base de produção.
 * Uso: node scripts/verify-compensacao-sem-co.mjs
 */
import vm from "node:vm";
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

const CO = "Chez Pitu";
const fixture = () => ({
  employees: [
    { id: "edna", name: "Edna Fixture", status: "Ativo", admissionDate: "2020-01-01", fixedDay: "Terça-feira", department: "GOVERNANÇA" },
    { id: "tati", name: "Tatiane Fixture", status: "Ativo", admissionDate: "2020-01-01", fixedDay: "Quarta-feira", department: "GOVERNANÇA" },
    { id: "jeff", name: "Jefferson Fixture", status: "Ativo", admissionDate: "2020-01-01", fixedDay: "Segunda-feira", department: "RECEPÇÃO" },
    { id: "ok1", name: "Ok Manual", status: "Ativo", admissionDate: "2020-01-01", fixedDay: "Segunda-feira", department: "RECEPÇÃO" },
    { id: "ok2", name: "Ok Auto", status: "Ativo", admissionDate: "2020-01-01", fixedDay: "Segunda-feira", department: "RECEPÇÃO" },
    { id: "vac", name: "Ferias Fixture", status: "Ativo", admissionDate: "2020-01-01", fixedDay: "Segunda-feira", department: "RECEPÇÃO" },
    { id: "blank", name: "Branco Fixture", status: "Ativo", admissionDate: "2020-01-01", fixedDay: "Segunda-feira", department: "RECEPÇÃO" }
  ],
  manualScale: {
    "edna|2026-11-16": "FOLGA",
    "tati|2026-11-19": "FOLGA",
    "jeff|2026-11-10": "TR",
    "ok1|2026-11-11": { code: "CO", linkedHolidayId: "h-natal" },
    "blank|2026-11-24": ""
  },
  manualScaleMeta: {},
  vacations: [{ id: "v1", employeeId: "vac", startDate: "2026-11-20", endDate: "2026-11-30" }],
  absences: [],
  holidays: [
    { id: "h-natal", name: "Natal", date: "2026-12-25", workedEmployees: [
      { employeeId: "edna", compensationDate: "2026-11-16", status: "Compensado" },
      { employeeId: "ok1", compensationDate: "2026-11-11", status: "Compensado", linkedFromScale: true, scaleCoDate: "2026-11-11" }
    ] },
    { id: "h-aniv", name: "Aniversário de Búzios", date: "2026-11-12", workedEmployees: [
      { employeeId: "tati", compensationDate: "2026-11-19", status: "Compensado" },
      { employeeId: "ok2", compensationDate: "2026-11-18", status: "Compensado" },
      { employeeId: "vac", compensationDate: "2026-11-25", status: "Compensado" },
      { employeeId: "blank", compensationDate: "2026-11-24", status: "Compensado" },
      { employeeId: "edna", compensationDate: "2026-12-02", status: "Compensado" }
    ] },
    { id: "h-ind", name: "Independência", date: "2026-09-07", workedEmployees: [
      { employeeId: "jeff", compensationDate: "2026-11-10", status: "Compensado" }
    ] },
    { id: "h-del", name: "Excluído", date: "2026-10-01", isDeleted: true, workedEmployees: [
      { employeeId: "ok2", compensationDate: "2026-11-05", status: "Compensado" }
    ] }
  ]
});

// ── 1. Lógica ───────────────────────────────────────────────────────────────
{
  console.log("[1] Lógica — AppData.getCompensationScaleConflicts");
  const store = {};
  const ctx = {
    localStorage: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } },
    console, setTimeout, clearTimeout, queueMicrotask: (fn) => fn(), Date, JSON, Math, Object, Array, Set, Map, String, Number,
    parseInt, parseFloat, isNaN, undefined, navigator: { onLine: true }
  };
  ctx.window = ctx;
  const sb = vm.createContext(ctx);
  for (const file of ["js/import-utils.js", "js/data.js", "js/scale-rules.js", "js/scale-5x2.js"]) {
    vm.runInContext(fs.readFileSync(path.join(root, file), "utf8"), sb, { filename: file });
  }
  const A = sb.AppData;
  const data = A.getCompanyData(CO);
  Object.assign(data, fixture());
  const before = JSON.stringify({ m: data.manualScale, h: data.holidays });
  const days = A.getDaysInMonth("2026-11");
  const list = A.getCompensationScaleConflicts(data.employees, days, data);
  const find = (id, date) => list.find((item) => item.employeeId === id && item.date === date);
  assert(find("edna", "2026-11-16")?.scaleCode === "FOLGA" && find("edna", "2026-11-16")?.holidayName === "Natal", "Edna 16/11: FOLGA manual com compensação do Natal → alerta");
  assert(find("tati", "2026-11-19")?.scaleCode === "FOLGA" && find("tati", "2026-11-19")?.holidayDate === "2026-11-12", "Tatiane 19/11: FOLGA manual com compensação do Aniversário → alerta");
  assert(find("jeff", "2026-11-10")?.scaleCode === "TR", "Código de trabalho (TR) no dia da compensação → alerta");
  assert(find("blank", "2026-11-24")?.scaleCode === "", "Dia em branco (manual vazio) → alerta");
  assert(find("vac", "2026-11-25")?.scaleCode === "FÉRIAS", "Compensação em dia de férias → alerta");
  assert(!find("ok1", "2026-11-11"), "CO manual ligado ao feriado → sem alerta");
  assert(!find("ok2", "2026-11-18"), "CO automático (sem lançamento manual) → sem alerta");
  assert(!find("ok2", "2026-11-05"), "Feriado excluído → sem alerta");
  assert(!find("edna", "2026-12-02"), "Compensação fora do mês avaliado não entra");
  assert(list.length === 5, `Total de alertas = 5 (${list.length})`);
  assert(list[0].date <= list[list.length - 1].date, "Ordenado por data");
  const draft = A.getCompensationScaleConflicts(data.employees, days, data, (e, d) => (e.id === "edna" && d === "2026-11-16" ? "CO" : A.getScaleCode(e, d, data)));
  assert(!draft.some((item) => item.employeeId === "edna"), "Com getCode do rascunho (CO), o alerta da Edna some");
  assert(JSON.stringify({ m: data.manualScale, h: data.holidays }) === before, "Só leitura: escala e feriados intactos");
}

// ── 2. Tela ─────────────────────────────────────────────────────────────────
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
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "rh-comp-sem-co-"));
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
const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), "rh-comp-sem-co-profile-"));
const browser = await puppeteer.launch({ executablePath: chrome, headless: "new", userDataDir, args: ["--no-sandbox", "--allow-file-access-from-files"] });
try {
  console.log("[2] Tela — painel na Escala");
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
    window.EscalaModule.render(document.getElementById("escala"), "2026-11");
  }, fixture());
  const panel = () => page.evaluate(() => document.getElementById("scaleCompensationConflictPanel")?.textContent || "");
  let text = await panel();
  assert(/Compensação de feriado sem CO na escala/.test(text) && /5 alertas/.test(text), "Painel aparece com 5 alertas");
  assert(/Edna Fixture — 16\/11\/2026: o feriado Natal \(25\/12\/2026\) está compensado neste dia, mas a escala mostra (F|FOLGA) em vez de CO/i.test(text.replace(/\s+/g, " ")), "Edna: nome, data, feriado e código");
  assert(/em branco/.test(text), "Dia em branco descrito como 'em branco'");
  assert(/Só aviso/.test(text), "Painel diz que é só aviso");

  await page.evaluate(() => document.querySelector("#editScale").click());
  await page.evaluate(() => {
    const select = document.querySelector('.scale-select[data-employee="edna"][data-date="2026-11-16"]');
    select.value = "CO";
    select.dispatchEvent(new Event("change", { bubbles: true }));
  });
  // Seletor de feriado do CO: o Natal (compensado em 16/11, ainda sem ligação
  // com a escala) precisa estar disponível para religar pela tela.
  const options = await page.evaluate(() => [...document.querySelectorAll("#coHolidaySelect option")].map((o) => o.value));
  assert(options.includes("h-natal"), `Seletor do CO oferece o Natal para religar (${options.join(",")})`);
  await page.evaluate(() => {
    document.querySelector("#coHolidaySelect").value = "h-natal";
    document.querySelector("#coPickerConfirm").click();
  });
  text = await panel();
  assert(/4 alertas/.test(text) && !/Edna Fixture/.test(text), "Rascunho com CO: alerta da Edna some antes de salvar");
  await page.evaluate(() => document.querySelector("#saveScale").click());
  text = await panel();
  const saved = await page.evaluate(() => window.AppData.getCompanyData("Chez Pitu").manualScale["edna|2026-11-16"]);
  assert(/4 alertas/.test(text) && !/Edna Fixture/.test(text), "Depois de salvar o CO, Edna fora do painel");
  assert(saved?.code === "CO" && saved?.linkedHolidayId === "h-natal", "CO da Edna gravado ligado ao Natal pelo Salvar normal");
  const item = await page.evaluate(() => window.AppData.getCompanyData("Chez Pitu").holidays.find((h) => h.id === "h-natal").workedEmployees.find((w) => w.employeeId === "edna"));
  assert(item.compensationDate === "2026-11-16" && item.scaleCoDate === "2026-11-16" && item.linkedFromScale === true, "Vínculo do Natal religado à escala, mesma data");
  assert(pageErrors.length === 0, `Sem erros de JavaScript (${pageErrors.join(" | ")})`);
} finally {
  await browser.close();
}

console.log(`\nResultado: ${passed} passou, ${failed} falhou\n`);
process.exit(failed ? 1 : 0);

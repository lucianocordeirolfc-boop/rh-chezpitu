/**
 * Homologação: REGRA DE SEGURANÇA — operador e data/hora em que a DATA DE
 * COMPENSAÇÃO do feriado foi informada (2026-11-30).
 *
 * Somente FIXTURES em memória — nenhum dado de produção é lido ou alterado.
 *  1. criar vínculo (manual ou automático) NÃO carimba ninguém;
 *  2. compensação pela Escala (CO): lançada / mesma data não recarimba /
 *     removida, com o operador logado;
 *  3. compensação pelo Controle de Feriados (stampWorkedCompensation) e
 *     importação; troca de operador registra o novo autor ("alterada");
 *  4. vínculo antigo sem carimbo continua sem carimbo (não se inventa autor) e
 *     a reconciliação automática do CO não carimba;
 *  5. merge entre PCs: vale o carimbo mais recente, com os 4 campos do mesmo
 *     autor;
 *  6. Firebase: os campos sobrevivem a stateToFirebase → firebaseToState;
 *  7. tela: "Lançada por" só onde há data de compensação informada.
 *
 * Uso: node scripts/verify-feriados-operador.mjs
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

const user = { email: "operador1@teste.com" };
function loadSandbox() {
  const store = {};
  const ctx = {
    document: { addEventListener() {}, querySelector: () => null, querySelectorAll: () => [], getElementById: () => null },
    localStorage: {
      getItem: (k) => (k in store ? store[k] : null),
      setItem: (k, v) => { store[k] = String(v); },
      removeItem: (k) => { delete store[k]; }
    },
    console: { log() {}, warn() {}, error: console.error, info() {} },
    setTimeout, clearTimeout, queueMicrotask: (fn) => fn(),
    Date, JSON, Math, Object, Array, Set, Map, String, Number, Promise, Error, RegExp,
    parseInt, parseFloat, isNaN, isFinite, undefined, navigator: { onLine: true },
    firebase: { apps: [] },
    AppAuth: { isLoggedIn: () => true, getUser: () => user }
  };
  ctx.window = ctx;
  const sandbox = vm.createContext(ctx);
  for (const file of ["js/import-utils.js", "js/data.js", "js/firebase-sync.js", "js/scale-rules.js"]) {
    vm.runInContext(fs.readFileSync(path.join(root, file), "utf8"), sandbox, { filename: file });
  }
  return sandbox;
}

const PG = "Pengold";
const FUT = "2030-04-17"; // quarta
const sb = loadSandbox();
const A = sb.AppData;
const pg = A.getCompanyData(PG);
pg.employees = [
  { id: "p1", name: "ANA", status: "Ativo", admissionDate: "2019-01-01", fixedDay: "Segunda-feira", company: PG },
  { id: "p2", name: "BRUNO", status: "Ativo", admissionDate: "2019-01-01", fixedDay: "Segunda-feira", company: PG },
  { id: "p3", name: "CAIO", status: "Ativo", admissionDate: "2019-01-01", fixedDay: "Segunda-feira", company: PG }
];
pg.manualScale = {};
pg.vacations = [];
pg.absences = [];
pg.holidays = [
  { id: "h1", name: "Tiradentes Teste", date: FUT, workedEmployees: [] },
  { id: "hOld", name: "Antigo", date: "2030-05-01", workedEmployees: [
    { employeeId: "p3", origin: "Manual", autoCreated: false, status: "Agendado", compensationDate: "2030-05-20", scheduledCoDate: "2030-05-20" }
  ] }
];
A.state.calendarHolidays = [];

console.log("\n=== HOMOLOGAÇÃO: operador e data da compensação de feriado ===\n");

console.log("[1] Criar vínculo não carimba ninguém");
const r = A.addManualWorkedEmployee("h1", "p1", { company: PG, save: false });
const h1 = pg.holidays.find((h) => h.id === "h1");
let manual = h1.workedEmployees.find((i) => i.employeeId === "p1");
assert(r.ok && !manual.compensationAt && !manual.compensationBy, "vínculo manual sem data: nenhum operador gravado");
A.syncFutureHolidayAutoLinks({ save: false });
let auto = h1.workedEmployees.find((i) => i.employeeId === "p2");
assert(auto && !auto.compensationAt && !auto.compensationBy, "vínculo automático: nenhum operador gravado");
assert(!Object.keys(auto).some((k) => k.startsWith("launched")), "vínculo não tem campos de 'lançado por'");
user.email = "operador2@teste.com";

console.log("\n[2] Compensação pela Escala (CO)");
// O vínculo pode ser recriado (normalização de refs): sempre reler da base.
const item = (id) => pg.holidays.find((h) => h.id === "h1").workedEmployees.find((i) => i.employeeId === id);
const co = A.linkScaleCoToHoliday("p1", "2030-05-02", { company: PG, preferredHolidayId: "h1" });
assert(co.linked, "CO ligado ao feriado");
manual = item("p1");
assert(manual.compensationBy === "operador2@teste.com" && manual.compensationVia === "Escala (CO)" && manual.compensationAction === "lançada",
  "compensação lançada pela escala com operador e via");
const compAt = manual.compensationAt;
A.linkScaleCoToHoliday("p1", "2030-05-02", { company: PG, preferredHolidayId: "h1" });
assert(manual.compensationAt === compAt, "mesma data de novo → não recarimba");
user.email = "operador3@teste.com";
A.unlinkScaleCoFromHoliday("p1", "2030-05-02", { company: PG });
manual = item("p1");
assert(!manual.compensationDate && manual.compensationAction === "removida" && manual.compensationBy === "operador3@teste.com",
  "remoção do CO registra 'removida' e o operador");

console.log("\n[3] Controle de Feriados / troca de data");
user.email = "operador4@teste.com";
auto = item("p2");
let prevDate = A.workedLinkCompensationDate(auto);
auto.compensationDate = "2030-05-03"; auto.scheduledCoDate = "2030-05-03";
assert(A.stampWorkedCompensation(auto, prevDate, A.WORKED_VIA.feriados) && auto.compensationAction === "lançada",
  "data lançada no Controle de Feriados carimba 'lançada'");
user.email = "operador5@teste.com";
prevDate = A.workedLinkCompensationDate(auto);
auto.compensationDate = "2030-05-04"; auto.scheduledCoDate = "2030-05-04";
A.stampWorkedCompensation(auto, prevDate, A.WORKED_VIA.feriados);
assert(auto.compensationAction === "alterada" && auto.compensationBy === "operador5@teste.com" && auto.compensationVia === "Controle de Feriados",
  "troca de data registra 'alterada' com o novo operador");
assert(A.stampWorkedCompensation(auto, "2030-05-04", A.WORKED_VIA.feriados) === false, "sem mudança de data → sem carimbo");

console.log("\n[4] Vínculo antigo sem carimbo");
const old = pg.holidays.find((h) => h.id === "hOld").workedEmployees[0];
A.syncWorkedEmployeeStatus(old, "2030-05-01");
assert(!old.compensationAt && !old.compensationBy, "compensação anterior à regra continua sem autor (nada inventado)");
pg.manualScale["p3|2030-05-21"] = { code: "CO", linkedHolidayId: "hOld" };
A.reconcileCoCompensationLinks(pg);
const oldNow = pg.holidays.find((h) => h.id === "hOld").workedEmployees[0];
assert(oldNow.compensationDate === "2030-05-21" && !oldNow.compensationAt && !oldNow.compensationBy,
  "reconciliação automática do CO ajusta a data sem atribuir a ninguém");

console.log("\n[5] Merge entre PCs");
const holidayA = { id: "hm", name: "M", date: FUT, updatedAt: 1, workedEmployees: [
  { employeeId: "x", compensationDate: "2030-06-01", compensationAt: 500, compensationBy: "a@pc1", compensationVia: "Escala (CO)", compensationAction: "lançada" }
] };
const holidayB = { id: "hm", name: "M", date: FUT, updatedAt: 1, workedEmployees: [
  { employeeId: "x", compensationDate: "2030-06-02", compensationAt: 900, compensationBy: "b@pc2", compensationVia: "Controle de Feriados", compensationAction: "alterada" }
] };
const mergedAB = A.mergeHolidayLists ? A.mergeHolidayLists([holidayA], [holidayB]) : null;
const mergedBA = A.mergeHolidayLists ? A.mergeHolidayLists([JSON.parse(JSON.stringify(holidayB))], [JSON.parse(JSON.stringify(holidayA))]) : null;
if (!mergedAB) {
  assert(false, "mergeHolidayLists exportado para o teste");
} else {
  for (const [label, list] of [["local→remoto", mergedAB], ["remoto→local", mergedBA]]) {
    const it = list[0].workedEmployees[0];
    assert(it.compensationAt === 900 && it.compensationBy === "b@pc2" && it.compensationVia === "Controle de Feriados" && it.compensationAction === "alterada",
      `${label}: compensação = carimbo mais recente, campos do mesmo autor`);
  }
}

console.log("\n[6] Firebase");
const payload = sb.FirebaseSync.stateToFirebase ? sb.FirebaseSync.stateToFirebase(A.state) : null;
if (!payload) {
  assert(false, "FirebaseSync.stateToFirebase disponível");
} else {
  const back = sb.FirebaseSync.firebaseToState(JSON.parse(JSON.stringify(payload)));
  const it = back.companies[PG].holidays.find((h) => h.id === "h1").workedEmployees.find((i) => i.employeeId === "p2");
  assert(it.compensationBy === "operador5@teste.com" && it.compensationAction === "alterada",
    "carimbos sobrevivem ao envio e à leitura do Firebase");
}

console.log("\n[7] Tela do Controle de Feriados");
const chrome = [
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Microsoft/Edge/Application/msedge.exe"
].find((p) => fs.existsSync(p));
if (!chrome) {
  assert(false, "Chrome/Edge disponível para a parte de tela");
} else {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "rh-fer-operador-"));
  const fileUrl = (rel) => pathToFileURL(path.join(root, rel)).href;
  const htmlPath = path.join(tmp, "feriados.html");
  const scripts = ["js/import-utils.js", "js/data.js", "js/company-ui.js", "js/inactive-employees.js", "js/lixeira.js",
    "js/scale-rules.js", "js/scale-5x2.js", "js/feriados-report.js", "js/feriados.js"];
  fs.writeFileSync(htmlPath, `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8">
<link rel="stylesheet" href="${fileUrl("css/style.css")}"></head><body><section id="feriados"></section>
<script>window.confirm=()=>true;window.alert=()=>{};
window.AppAuth={isLoggedIn:()=>true,getUser:()=>({email:"tela@teste.com"})};
window.App={renderCurrent:()=>{},toast:()=>{},formatDisplayName:(n)=>String(n||""),escapeHTML:(v)=>String(v==null?"":v).replace(/[&<>"']/g,(c)=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))};</script>
${scripts.map((s) => `<script src="${fileUrl(s)}"></script>`).join("\n")}</body></html>`);
  const browser = await puppeteer.launch({ executablePath: chrome, headless: "new",
    userDataDir: fs.mkdtempSync(path.join(os.tmpdir(), "rh-fer-operador-profile-")),
    args: ["--no-sandbox", "--allow-file-access-from-files"] });
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    await page.goto(pathToFileURL(htmlPath).href, { waitUntil: "load" });
    const out = await page.evaluate((FUT) => {
      const A = window.AppData;
      A.setActiveCompany?.("Pengold");
      A.setPageCompany?.("feriados", "Pengold");
      const d = A.getCompanyData("Pengold");
      d.employees = [
        { id: "t1", name: "TELA UM", status: "Ativo", admissionDate: "2019-01-01", fixedDay: "Segunda-feira", department: "BAR" },
        { id: "t2", name: "TELA DOIS", status: "Ativo", admissionDate: "2019-01-01", fixedDay: "Segunda-feira", department: "BAR" }
      ];
      d.holidays = [{ id: "ht", name: "Feriado Tela", date: FUT, workedEmployees: [
        { employeeId: "t2", origin: "Manual", autoCreated: false, status: "Pendente", compensationDate: "2030-05-06", scheduledCoDate: "2030-05-06" }
      ] }];
      A.addManualWorkedEmployee("ht", "t1", { company: "Pengold", save: false });
      A.linkScaleCoToHoliday("t1", "2030-05-07", { company: "Pengold", preferredHolidayId: "ht" });
      window.FeriadosModule.render(document.getElementById("feriados"));
      const rowsTxt = [...document.querySelectorAll("[data-holiday-tbody] tr")].map((tr) => tr.innerText.replace(/\s+/g, " "));
      return { one: rowsTxt.find((t) => t.includes("TELA UM")) || "", two: rowsTxt.find((t) => t.includes("TELA DOIS")) || "" };
    }, FUT);
    assert(!/Lançado por/.test(out.one + out.two), "vínculo não mostra 'Lançado por'");
    assert(/Lançada por tela@teste\.com em .*Escala \(CO\)/.test(out.one), "coluna de compensação mostra operador, data e via");
    assert(/Operador não registrado/.test(out.two), "lançamento antigo indica 'Operador não registrado'");
    assert(errors.length === 0, `sem erro de página (${errors.join(" | ") || "nenhum"})`);
  } finally {
    await browser.close();
  }
}

console.log(`\n${passed} passou, ${failed} falhou\n`);
process.exit(failed ? 1 : 0);

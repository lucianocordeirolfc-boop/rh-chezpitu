/**
 * Cadastro — CPF que já possui cadastro, no Chrome real.
 *
 * REGRA: CPF já cadastrado (ativo ou inativo, nas duas empresas) só é gravado
 * com nova admissão confirmada, em registro novo; o anterior não muda.
 *
 * Fixtures em memória, sem Firebase — nunca produção.
 * Uso: node scripts/verify-cpf-repetido.mjs [pasta-para-capturas]
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import puppeteer from "puppeteer-core";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const shots = process.argv[2] || "";
let passed = 0;
let failed = 0;
function assert(cond, msg) {
  if (cond) { passed += 1; console.log(`  ✓ ${msg}`); }
  else { failed += 1; console.error(`  ✗ FALHOU: ${msg}`); }
}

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

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "rh-cpf-"));
const fileUrl = (rel) => pathToFileURL(path.join(root, rel)).href;
const htmlPath = path.join(tmp, "cpf.html");
fs.writeFileSync(
  htmlPath,
  `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8">
${["style", "print", "escala-print"].map((f) => `<link rel="stylesheet" href="${fileUrl(`css/${f}.css`)}">`).join("\n")}
</head><body>
<section id="funcionarios"></section><section id="escala"></section>
<script>
  const RealDate = Date;
  window.__today = "2026-12-29";
  window.Date = class extends RealDate {
    constructor(...a) { if (a.length) super(...a); else super(window.__today + "T12:00:00"); }
    static now() { return new RealDate(window.__today + "T12:00:00").getTime(); }
  };
  window.__confirms = []; window.__alerts = []; window.__answer = true;
  window.confirm = (m) => { window.__confirms.push(m); return window.__answer; };
  window.alert = (m) => window.__alerts.push(m);
  window.print = () => { window.__html = document.getElementById("scalePrintContainer").outerHTML; };
  window.App = {
    renderCurrent: () => {}, toast: () => {}, formatDisplayName: (n) => String(n || ""),
    escapeHTML: (v) => String(v == null ? "" : v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]))
  };
</script>
${["import-utils", "data", "scale-rules", "scale-5x2", "funcionarios", "escala"].map((f) => `<script src="${fileUrl(`js/${f}.js`)}"></script>`).join("\n")}
</body></html>`
);

const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), "rh-cpf-profile-"));
const browser = await puppeteer.launch({ executablePath: chrome, headless: "new", userDataDir, args: ["--no-sandbox", "--allow-file-access-from-files"] });

try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1500, height: 900 });
  const pageErrors = [];
  page.on("pageerror", (err) => pageErrors.push(String(err)));
  await page.goto(pathToFileURL(htmlPath).href, { waitUntil: "load" });
  const P = "Pengold";
  await page.evaluate((co) => {
    const A = window.AppData;
    A.setActiveCompany?.(co);
    const base = { ctps: "1", role: "Garçom", department: "SALÃO", fixedDay: "Segunda-feira", defaultShift: "07h às 15h" };
    A.upsertEmployee({ ...base, id: "ina", name: "INATIVA SILVA", cpf: "111.111.111-11", admissionDate: "2025-01-10", status: "Inativo", deactivatedAt: "2026-05-20" }, co);
    A.upsertEmployee({ ...base, id: "ati", name: "ATIVA SOUZA", cpf: "222.222.222-22", admissionDate: "2026-02-01" }, co);
    A.upsertEmployee({ ...base, id: "out", name: "OUTRA EMPRESA", cpf: "333.333.333-33", admissionDate: "2026-03-01" }, "Chez Pitu");
    window.FuncionariosModule.render(document.getElementById("funcionarios"));
    window.__emp = (id) => JSON.stringify(A.getCompanyData(co).employees.find((e) => e.id === id));
    window.__count = () => A.getCompanyData(co).employees.length;
  }, P);
  const active = await page.evaluate(() => window.AppData.getActiveCompany());
  assert(active === P, `aba ativa: ${active}`);

  console.log("\nCamada de dados");
  const data = await page.evaluate((co) => {
    const A = window.AppData;
    const tryIt = (e, c, o) => { try { return { ok: A.upsertEmployee(e, c, o).id }; } catch (err) { return { err: err.message }; } };
    const before = window.__emp("ina");
    const r = {
      inativo: tryIt({ name: "X", cpf: "11111111111" }, co),
      ativo: tryIt({ name: "X", cpf: "222.222.222-22" }, co),
      outra: tryIt({ name: "X", cpf: "333.333.333-33" }, co),
      troca: tryIt({ ...JSON.parse(window.__emp("ati")), cpf: "111.111.111-11" }, co),
      edita: tryIt({ ...JSON.parse(window.__emp("ati")), notes: "ok" }, co),
      count: window.__count()
    };
    r.same = before === window.__emp("ina");
    return r;
  }, P);
  assert(/Inativo/.test(data.inativo.err || ""), "CPF de inativo é recusado sem confirmação");
  assert(/Ativo/.test(data.ativo.err || ""), "CPF de ativo é recusado sem confirmação");
  assert(/Chez Pitu/.test(data.outra.err || ""), "CPF da outra empresa é recusado sem confirmação");
  assert(Boolean(data.troca.err), "editar trocando para CPF de outro cadastro é recusado");
  assert(data.edita.ok === "ati", "editar sem trocar o CPF continua normal");
  assert(data.same && data.count === 2, "cadastro existente não foi sobrescrito");

  console.log("\nFormulário");
  const open = async (cpf, name) => {
    await page.evaluate((cpf, name) => {
      document.getElementById("employeePopup")?.remove();
      document.getElementById("btnNewEmployee").click();
      const f = document.querySelector("#employeePopup form");
      window.__hintBefore = getComputedStyle(document.getElementById("cpfExistingHint")).display;
      const set = (n, v) => { const el = f.elements[n]; if (el) { el.value = v; el.dispatchEvent(new Event("change", { bubbles: true })); } };
      set("name", name); set("ctps", "123"); set("admissionDate", "2026-12-29"); set("cpf", cpf);
      for (const n of ["role", "department", "defaultShift"]) {
        const o = [...(f.elements[n]?.options || [])].find((x) => x.value && !x.value.startsWith("__"));
        if (o) set(n, o.value);
      }
    }, cpf, name);
  };
  const submit = () => page.evaluate(async () => {
    const f = document.querySelector("#employeePopup form");
    f.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    await new Promise((r) => setTimeout(r, 80));
    const d = document.getElementById("newAdmissionDialog");
    return { dialog: d?.textContent || "", disabled: d?.querySelector("#newAdmissionConfirm").disabled, count: window.__count() };
  });

  await open("111.111.111-11", "INATIVA SILVA");
  const hint = await page.evaluate(() => ({ before: window.__hintBefore, now: getComputedStyle(document.getElementById("cpfExistingHint")).display, text: document.getElementById("cpfExistingHint").textContent }));
  assert(hint.before === "none", "aviso do CPF começa oculto");
  assert(hint.now !== "none" && /Inativo/.test(hint.text) && /20\/05\/2026/.test(hint.text), "ao digitar o CPF, avisa cadastro inativo e desligamento");
  const inaBefore = await page.evaluate(() => window.__emp("ina"));
  let s = await submit();
  assert(/já possui cadastro/.test(s.dialog) && s.disabled === true && s.count === 2, "salvar abre o aviso; botão travado até marcar; nada gravado");
  if (shots) await page.screenshot({ path: path.join(shots, "cpf-dialogo.png") });
  await page.click("#newAdmissionCancel");
  await new Promise((r) => setTimeout(r, 80));
  assert(await page.evaluate(() => window.__count() === 2 && Boolean(document.getElementById("employeePopup"))), "cancelar não grava e mantém o formulário");
  await submit();
  await page.click("#newAdmissionCheck");
  await page.click("#newAdmissionConfirm");
  await new Promise((r) => setTimeout(r, 120));
  const saved = await page.evaluate((co) => {
    const A = window.AppData;
    const rows = A.findEmployeesByCpf("11111111111");
    const novo = rows.map((r) => r.employee).find((e) => e.id !== "ina");
    return { n: rows.length, novo, ina: window.__emp("ina"), popup: Boolean(document.getElementById("employeePopup")), audit: A.getAuditLog({ company: co })[0]?.action, pref: A.findEmployeeByCpf("11111111111", co)?.id };
  }, P);
  assert(saved.n === 2 && saved.novo?.status === "Ativo" && !saved.popup, "nova admissão confirmada cria cadastro separado");
  assert(saved.ina === inaBefore, "cadastro inativo anterior não mudou em nada");
  assert(saved.novo?.newAdmission?.previousIds?.[0] === "ina" && saved.novo.newAdmission.confirmedAt > 0, "confirmação registrada no cadastro");
  assert(saved.audit === "nova_admissao", "Auditoria registra a nova admissão");
  assert(saved.pref === saved.novo?.id, "busca por CPF prefere o cadastro ativo");
  const kept = await page.evaluate((co, id) => window.AppData.upsertEmployee({ ...JSON.parse(window.__emp(id)), notes: "z" }, co).newAdmission?.previousIds?.[0], P, saved.novo?.id);
  assert(kept === "ina", "editar depois não pede nada e preserva a confirmação");

  await open("222.222.222-22", "ATIVA SOUZA");
  s = await submit();
  assert(/há cadastro ativo/.test(s.dialog), "CPF de ativo mostra o alerta reforçado");
  if (shots) await page.screenshot({ path: path.join(shots, "cpf-ativo.png") });
  await page.click("#newAdmissionCheck");
  await page.click("#newAdmissionConfirm");
  await new Promise((r) => setTimeout(r, 120));
  assert(await page.evaluate((co) => window.AppData.findUnconfirmedDuplicateCpfs(co).length === 0, P), "dois ativos com confirmação não geram aviso na lista");
  await open("333.333.333-33", "OUTRA EMPRESA");
  s = await submit();
  assert(/Chez Pitu/.test(s.dialog), "aviso informa cadastro na outra empresa");
  await page.click("#newAdmissionCancel");
  await open("444.444.444-44", "NOVA PESSOA");
  s = await submit();
  assert(!s.dialog && s.count === 5, "CPF inédito salva direto, sem perguntar");

  console.log("\nRepetido vindo da sincronização");
  const sync = await page.evaluate((co) => {
    const A = window.AppData;
    const list = A.getCompanyData(co).employees;
    const e = list.find((x) => x.name === "NOVA PESSOA");
    list.push({ ...e, id: "outro-pc" });
    const before = JSON.stringify(list);
    window.FuncionariosModule.render(document.getElementById("funcionarios"));
    const text = document.querySelector("[data-duplicate-cpf-alert]")?.textContent || "";
    const untouched = before === JSON.stringify(A.getCompanyData(co).employees);
    list.find((x) => x.id === "outro-pc").status = "Inativo";
    window.FuncionariosModule.render(document.getElementById("funcionarios"));
    return { text, untouched, after: Boolean(document.querySelector("[data-duplicate-cpf-alert]")) };
  }, P);
  assert(/444\.444\.444-44/.test(sync.text) && /1 caso/.test(sync.text), "lista avisa dois ativos com o mesmo CPF");
  assert(sync.untouched, "o aviso não altera nenhum dado");
  assert(!sync.after, "inativado um deles, o aviso some");
  const alerts = await page.evaluate(() => window.__alerts);
  assert(!alerts.length, `nenhum alerta inesperado ${alerts.join(" | ")}`);
  assert(!pageErrors.length, `sem erros de JavaScript ${pageErrors.join(" | ")}`);
} finally {
  await browser.close();
}
console.log(`\n${passed} ok, ${failed} falha(s)`);
process.exit(failed ? 1 : 0);

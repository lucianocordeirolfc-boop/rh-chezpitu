/**
 * Regras de 2026-11-29 no Chrome real (perfil temporário, sem Firebase —
 * nenhum dado de produção é tocado):
 *
 *  Escala: faixa de aviso de cobertura; "Salvar" bloqueado com pop-up quando o
 *  titular (Fernando Conceição, posto NM) está de folga sem ninguém com NM;
 *  com NM lançado no rascunho, salva.
 *  Cadastro: campo "Domingos alternados" (par intercalado automático), campo
 *  "Posto com cobertura obrigatória" e sucessão do posto ao inativar.
 *
 * Uso: node scripts/verify-cobertura-domingos-ui.mjs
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

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "rh-cobertura-"));
const fileUrl = (rel) => pathToFileURL(path.join(root, rel)).href;
const shell = (section, scripts) => `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8">
<link rel="stylesheet" href="${fileUrl("css/style.css")}">
</head><body>
<div id="toastContainer"></div>
<section id="${section}"></section>
<script>
  window.__toasts = [];
  window.__alerts = [];
  window.__confirmAnswer = true;
  window.confirm = () => window.__confirmAnswer;
  window.alert = (m) => window.__alerts.push(m);
  window.App = {
    renderCurrent: () => {},
    toast: (m, t) => window.__toasts.push({ m, t }),
    formatDisplayName: (n) => String(n || ""),
    escapeHTML: (v) => String(v == null ? "" : v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]))
  };
</script>
${scripts.map((s) => `<script src="${fileUrl(s)}"></script>`).join("\n")}
</body></html>`;
const escalaHtml = path.join(tmp, "escala.html");
const cadastroHtml = path.join(tmp, "cadastro.html");
fs.writeFileSync(escalaHtml, shell("escala", ["js/import-utils.js", "js/data.js", "js/scale-rules.js", "js/scale-5x2.js", "js/escala.js"]));
fs.writeFileSync(cadastroHtml, shell("funcionarios", ["js/import-utils.js", "js/data.js", "js/scale-rules.js", "js/scale-5x2.js", "js/funcionarios.js"]));

const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), "rh-cobertura-profile-"));
const browser = await puppeteer.launch({ executablePath: chrome, headless: "new", userDataDir, args: ["--no-sandbox", "--allow-file-access-from-files"] });

try {
  // ── Escala ────────────────────────────────────────────────────────────────
  const page = await browser.newPage();
  await page.setViewport({ width: 1600, height: 1000 });
  const pageErrors = [];
  page.on("pageerror", (err) => pageErrors.push(String(err)));
  await page.goto(pathToFileURL(escalaHtml).href, { waitUntil: "load" });

  await page.evaluate(() => {
    const A = window.AppData;
    const company = "Chez Pitu";
    A.setActiveCompany?.(company);
    A.setPageCompany?.("escala", company);
    const data = A.getCompanyData(company);
    const base = { department: "Recepção", admissionDate: "2020-01-01", status: "Ativo", sundayOffWeeks: "" };
    data.employees = [
      { ...base, id: "emp-fer", name: "Fernando Conceição", fixedDay: "Segunda-feira", sundayOffWeeks: "4" },
      { ...base, id: "emp-pedro", name: "Pedro Fixture", fixedDay: "Terça-feira" }
    ];
    data.manualScale = { "emp-pedro|2026-12-23": "FOLGA" };
    data.manualScaleMeta = {};
    data.vacations = [];
    data.absences = [];
    data.holidays = [];
    window.__snapshot = () => JSON.stringify(A.getCompanyData(company).manualScale);
    window.__render = (ym) => window.EscalaModule.render(document.getElementById("escala"), ym);
    window.__render("2026-12");
  });

  const state = () =>
    page.evaluate(() => {
      const root = document.getElementById("escala");
      return {
        text: root.textContent,
        popup: document.getElementById("scaleSafetyPopup")?.textContent || "",
        popup5x2: document.getElementById("scale5x2Popup")?.textContent || "",
        manual: window.__snapshot()
      };
    });
  const choose = (employee, date, value) =>
    page.evaluate((e, d, v) => {
      const select = document.querySelector(`.scale-select[data-employee="${e}"][data-date="${d}"]`);
      select.value = v;
      select.dispatchEvent(new Event("change", { bubbles: true }));
    }, employee, date, value);
  const click = (sel) => page.evaluate((s) => document.querySelector(s).click(), sel);

  console.log("[1] Escala — aviso e bloqueio de cobertura");
  const before = (await state()).manual;
  let s = await state();
  assert(/Cobertura \/ domingos intercalados/.test(s.text), "Faixa de aviso de cobertura na tela");
  assert(/07\/12\/2026 — Fernando Conceição está de FOLGA e ninguém está escalado com NM/.test(s.text), "Aviso nomeia o titular, o dia e o código NM");
  await click("#editScale");
  await click("#saveScale");
  s = await state();
  assert(!s.popup5x2, "5x2 cumprida (o bloqueio vem da cobertura)");
  assert(/Escala não salva — regra de segurança/.test(s.popup) && /NM/.test(s.popup), "Salvar bloqueado com pop-up de cobertura");
  assert(/27\/12\/2026 — Fernando Conceição está de D/.test(s.popup), "Domingo de folga do titular também exige cobertura");
  assert(s.manual === before, "Bloqueado: nada gravado");
  await page.evaluate(() => document.querySelector("[data-close-safety]").click());

  console.log("[2] Escala — cobertura no rascunho libera o salvamento");
  for (const d of ["2026-12-07", "2026-12-14", "2026-12-21", "2026-12-28", "2026-12-27"]) {
    await choose("emp-pedro", d, "NM");
  }
  await click("#saveScale");
  s = await state();
  const saved = JSON.parse(s.manual);
  assert(!s.popup, "Com NM em todos os dias de folga do titular, nenhum pop-up");
  assert(saved["emp-pedro|2026-12-07"] === "NM" && saved["emp-pedro|2026-12-27"] === "NM", "Cobertura NM gravada");
  assert(saved["emp-pedro|2026-12-23"] === "FOLGA", "Lançamento existente preservado");
  assert(!/Cobertura \/ domingos intercalados/.test(s.text), "Faixa de aviso some quando tudo está coberto");
  assert(pageErrors.length === 0, `Escala sem erros de JavaScript (${pageErrors.join(" | ")})`);

  // ── Cadastro ──────────────────────────────────────────────────────────────
  const cad = await browser.newPage();
  await cad.setViewport({ width: 1500, height: 1000 });
  const cadErrors = [];
  cad.on("pageerror", (err) => cadErrors.push(String(err)));
  await cad.goto(pathToFileURL(cadastroHtml).href, { waitUntil: "load" });
  await cad.evaluate(() => {
    const A = window.AppData;
    const company = "Chez Pitu";
    A.setActiveCompany?.(company);
    A.setPageCompany?.("funcionarios", company);
    const data = A.getCompanyData(company);
    const base = { cpf: "", ctps: "1", role: "Recepcionista", department: "RECEPÇÃO", status: "Ativo", admissionDate: "2020-01-01", vtDaily: 10, source: "manual", doubleSundayOff: "false", notes: "", sundayOffWeeks: "" };
    data.employees = [
      { ...base, id: "emp-fer", name: "Fernando Conceição", fixedDay: "Segunda-feira" },
      { ...base, id: "emp-pedro", name: "Pedro Fixture", fixedDay: "Terça-feira" }
    ];
    window.FuncionariosModule.render(document.getElementById("funcionarios"));
  });

  console.log("[3] Cadastro — campos novos");
  await cad.evaluate(() => document.querySelector('[data-edit="emp-fer"]').click());
  let form = await cad.evaluate(() => {
    const popup = document.getElementById("employeePopup");
    return {
      coverage: popup?.querySelector("#coverageCodeSelect")?.value,
      label: popup?.querySelector(".double-sunday-label")?.textContent.replace(/\s+/g, " ").trim()
    };
  });
  assert(form.coverage === "NM", `Fernando abre com o posto NM (${form.coverage})`);
  assert(/Domingos alternados/.test(form.label) && /3 \(1º, 3º e 5º\)/.test(form.label) && !/regime feminino/i.test(form.label),
    `Campo renomeado: "${form.label}"`);
  form = await cad.evaluate(() => {
    const popup = document.getElementById("employeePopup");
    const toggle = popup.querySelector(".double-sunday-check");
    toggle.checked = true;
    toggle.dispatchEvent(new Event("change", { bubbles: true }));
    const pill = popup.querySelector('.sunday-off-check[value="2"]');
    pill.checked = true;
    pill.dispatchEvent(new Event("change", { bubbles: true }));
    const after2 = popup.querySelector("#sundayOffWeeksHidden").value;
    const pill3 = popup.querySelector('.sunday-off-check[value="3"]');
    pill3.checked = true;
    pill3.dispatchEvent(new Event("change", { bubbles: true }));
    return { after2, after3: popup.querySelector("#sundayOffWeeksHidden").value };
  });
  assert(form.after2 === "2,4", `Domingos alternados: marcar o 2º seleciona o par 2º+4º (${form.after2})`);
  assert(form.after3 === "1,3", `Marcar o 3º troca para o par 1º+3º (${form.after3})`);
  await cad.evaluate(() => document.getElementById("employeePopupCancel").click());

  console.log("[4] Cadastro — inativar o titular passa o posto para quem assume");
  await cad.evaluate(() => document.querySelector('[data-inactivate="emp-fer"]').click());
  const picker = await cad.evaluate(() => {
    const el = document.getElementById("terminationDatePicker");
    return { exists: Boolean(el), text: el?.textContent || "", options: [...(el?.querySelectorAll("#terminationSuccessor option") || [])].map((o) => o.value) };
  });
  assert(picker.exists && /Quem assume o posto \(cobertura NM\)/.test(picker.text), "Pop-up de inativação pergunta quem assume o posto NM");
  assert(picker.options.includes("emp-pedro") && !picker.options.includes("emp-fer"), "Lista os ativos da empresa (sem o próprio titular)");
  await cad.evaluate(() => {
    document.getElementById("terminationDateInput").value = window.AppData.todayISO();
    document.getElementById("terminationSuccessor").value = "emp-pedro";
    document.getElementById("terminationConfirm").click();
  });
  await new Promise((r) => setTimeout(r, 200));
  const after = await cad.evaluate(() => {
    const list = window.AppData.getCompanyData("Chez Pitu").employees;
    const fer = list.find((e) => e.id === "emp-fer");
    const pedro = list.find((e) => e.id === "emp-pedro");
    return { ferStatus: fer.status, pedroCode: window.AppData.getCurrentCoverageCode(pedro), count: list.length, toasts: JSON.stringify(window.__toasts) };
  });
  assert(after.ferStatus === "Inativo", "Titular inativado");
  assert(after.pedroCode === "NM", "Pedro passa a ter o posto NM");
  assert(/Posto NM passou para Pedro Fixture/.test(after.toasts), "Mensagem confirma a troca do posto");
  assert(after.count === 2, "Nenhum funcionário removido");
  assert(cadErrors.length === 0, `Cadastro sem erros de JavaScript (${cadErrors.join(" | ")})`);
} finally {
  await browser.close();
  try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch (_) {}
  try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (_) {}
}

console.log(`\nResultado: ${passed} passou, ${failed} falhou\n`);
if (failed) process.exit(1);

/**
 * Folga trabalhada (FT) — Escala → Informações Contador, no Chrome real.
 * Termo Aditivo CCT 2026/2027, cl. 7ª (desde 2026-12-01).
 *
 * Carrega os módulos VERDADEIROS (data.js, scale-rules.js, scale-5x2.js,
 * contador.js) sobre uma base 100% em memória (fixture) — nunca a base de
 * produção. Cobre:
 *  - leitura das FT da Escala (FP antigo = FT), com as datas fora da regra da
 *    cl. 7ª marcadas (2ª FT da mesma semana);
 *  - Lançamentos: coluna "Folga Trab.", aviso de FT a conferir (não lançado /
 *    divergente), pop-up sugere a quantidade da Escala só quando o campo está
 *    vazio e salvar grava só o funcionário selecionado;
 *  - Resumo: coluna + relatório "Folgas trabalhadas (FT)" com situação
 *    (Confere / Diverge da Escala / Não lançado) e totais; PDF com o relatório;
 *  - nada da Escala é alterado.
 *
 * Uso: node scripts/verify-contador-folga-trabalhada.mjs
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

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "rh-contador-ft-"));
const fileUrl = (rel) => pathToFileURL(path.join(root, rel)).href;
const htmlPath = path.join(tmp, "contador.html");
fs.writeFileSync(
  htmlPath,
  `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8">
<link rel="stylesheet" href="${fileUrl("css/style.css")}">
</head><body>
<section id="contador"></section>
<script>
  window.__toasts = [];
  window.confirm = () => true;
  window.alert = () => {};
  window.App = {
    renderCurrent: () => {},
    toast: (m, t) => window.__toasts.push({ m, t }),
    formatDisplayName: (n) => String(n || ""),
    escapeHTML: (v) => String(v == null ? "" : v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]))
  };
</script>
<script src="${fileUrl("js/import-utils.js")}"></script>
<script src="${fileUrl("js/data.js")}"></script>
<script src="${fileUrl("js/scale-rules.js")}"></script>
<script src="${fileUrl("js/scale-5x2.js")}"></script>
<script src="${fileUrl("js/contador.js")}"></script>
</body></html>`
);

const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), "rh-contador-ft-profile-"));
const browser = await puppeteer.launch({
  executablePath: chrome,
  headless: "new",
  userDataDir,
  args: ["--no-sandbox", "--allow-file-access-from-files"]
});

try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1500, height: 1000 });
  const pageErrors = [];
  page.on("pageerror", (err) => pageErrors.push(String(err)));
  await page.goto(pathToFileURL(htmlPath).href, { waitUntil: "load" });

  console.log("\n=== TESTE: Folga trabalhada (FT) — Escala → Contador ===\n");

  await page.evaluate(() => {
    const A = window.AppData;
    const company = "Chez Pitu";
    A.setActiveCompany?.(company);
    A.setPageCompany?.("contador", company);
    const data = A.getCompanyData(company);
    const base = { department: "Salão", admissionDate: "2020-01-01", status: "Ativo", sundayOffWeeks: "", fixedDay: "Segunda-feira" };
    data.employees = [
      { ...base, id: "e-ana", name: "Ana Fixture" },
      { ...base, id: "e-bruno", name: "Bruno Fixture" },
      { ...base, id: "e-carla", name: "Carla Fixture" },
      { ...base, id: "e-dani", name: "Dani Fixture" }
    ];
    data.manualScale = {
      "e-ana|2027-01-06": "FT",
      "e-ana|2027-01-07": "FT", // 2ª FT da semana 04–10/01 → fora da regra da cl. 7ª
      "e-ana|2027-01-13": "FT",
      "e-bruno|2027-01-20": "FT",
      "e-dani|2027-01-27": "FP" // nome antigo do código
    };
    data.manualScaleMeta = {};
    data.vacations = [];
    data.absences = [];
    data.holidays = [];
    data.contadorLancamentos = {
      "2027-01": [
        { employeeId: "e-bruno", falta: 0, horaExtra: "02:00", gratificacao: 0, comissoes: 0, consumoInterno: 0, domingoMulher: 0, adNoturno: "00:00", vales: 50, folgaTrabalhada: 1, updatedAt: 1000, legado: "fica" },
        { employeeId: "e-carla", falta: 0, horaExtra: "00:00", gratificacao: 0, comissoes: 0, consumoInterno: 0, domingoMulher: 0, adNoturno: "00:00", vales: 0, folgaTrabalhada: 2, updatedAt: 1000 }
      ]
    };
    window.__company = company;
    window.__escalaAntes = JSON.stringify(data.manualScale);
    window.__brunoAntes = JSON.stringify(data.contadorLancamentos["2027-01"][0]);
    window.__lanc = (id) => (A.getCompanyData(company).contadorLancamentos["2027-01"] || []).find((l) => l.employeeId === id) || null;
    const host = document.getElementById("contador");
    host._contadorYearMonth = "2027-01";
    window.ContadorModule.render(host);
  });

  // ── 1. Leitura da Escala ────────────────────────────────────────────────
  console.log("[1] FT lidas da Escala");
  const ft = await page.evaluate(() => JSON.parse(JSON.stringify(window.ContadorModule.getFolgasTrabalhadas(window.__company, "2027-01"))));
  assert(ft["e-ana"]?.dates.join() === "2027-01-06,2027-01-07,2027-01-13", "Ana: 3 FT (06, 07 e 13/01)");
  assert(ft["e-ana"]?.foraDaRegra.join() === "2027-01-07", "Ana: 07/01 é a 2ª FT da semana (fora da regra da cl. 7ª)");
  assert(ft["e-dani"]?.dates.join() === "2027-01-27", "Dani: FP antigo lido como FT");
  assert(!ft["e-carla"], "Carla: nenhuma FT na Escala");

  // ── 2. Lançamentos ──────────────────────────────────────────────────────
  console.log("[2] Sub-aba Lançamentos");
  let s = await page.evaluate(() => ({
    headers: [...document.querySelectorAll(".contador-table thead th")].map((th) => th.textContent.trim()),
    pend: document.querySelector(".ft-pendencias")?.textContent || "",
    bruno: [...document.querySelectorAll(".contador-table tbody tr")].map((tr) => [...tr.cells].map((td) => td.textContent.trim())).find((cells) => /Bruno/.test(cells[0])) || []
  }));
  const col = s.headers.indexOf("Folga Trab.");
  assert(col === 2, `Coluna "Folga Trab." logo após "Falta" (posição ${col})`);
  assert(s.bruno[col] === "1", `Bruno: 1 folga trabalhada lançada (${s.bruno[col]})`);
  assert(/Folga trabalhada \(FT\) a conferir/.test(s.pend), "Aviso de FT a conferir na sub-aba Lançamentos");
  assert(/Ana Fixture/.test(s.pend) && /Dani Fixture/.test(s.pend) && /Carla Fixture/.test(s.pend), "Aviso lista Ana e Dani (não lançadas) e Carla (diverge)");
  assert(!/Bruno Fixture/.test(s.pend), "Bruno confere: fora do aviso");
  assert(/06\/01, 07\/01\*, 13\/01/.test(s.pend), "Datas com * na FT fora da regra");

  // ── 3. Pop-up ───────────────────────────────────────────────────────────
  console.log("[3] Pop-up + Lançamento");
  await page.click("#btnLancamento");
  await page.select("#popupEmployee", "e-ana");
  s = await page.evaluate(() => ({
    value: document.querySelector('[name="folgaTrabalhada"]').value,
    hint: document.getElementById("ftEscalaHint").textContent
  }));
  assert(s.value === "3", `Ana sem lançamento: campo sugere 3 da Escala (${s.value})`);
  assert(/Escala do mês: 3 folga\(s\) trabalhada\(s\) \(FT\) — 06\/01, 07\/01\*, 13\/01\. Sugerido da Escala/.test(s.hint), `Dica com as datas: "${s.hint}"`);
  await page.select("#popupEmployee", "e-carla");
  s = await page.evaluate(() => ({
    value: document.querySelector('[name="folgaTrabalhada"]').value,
    hint: document.getElementById("ftEscalaHint").textContent
  }));
  assert(s.value === "2", "Carla: mantém o lançado (2), sem sobrescrever");
  assert(/nenhuma folga trabalhada/.test(s.hint), "Carla: dica informa Escala sem FT");
  await page.select("#popupEmployee", "e-ana");
  await page.evaluate(() => document.querySelector("#lancamentoForm button[type=submit]").click());
  s = await page.evaluate(() => ({
    ana: window.__lanc("e-ana"),
    bruno: JSON.stringify(window.__lanc("e-bruno")),
    brunoAntes: window.__brunoAntes
  }));
  assert(s.ana?.folgaTrabalhada === 3, `Salvar grava Ana com 3 folgas trabalhadas (${s.ana?.folgaTrabalhada})`);
  assert(s.bruno === s.brunoAntes, "Lançamento do Bruno intacto (byte a byte)");
  await page.evaluate(() => document.getElementById("popupClose")?.click());

  // ── 4. Resumo + relatório ───────────────────────────────────────────────
  console.log("[4] Resumo + relatório");
  await page.evaluate(() => document.querySelector('.contador-tab[data-tab="resumo"]').click());
  s = await page.evaluate(() => {
    const report = document.querySelector(".ft-report");
    const rows = [...(report?.querySelectorAll("tbody tr") || [])].map((tr) => [...tr.cells].map((td) => td.textContent.trim()));
    return {
      resumoHeaders: [...document.querySelectorAll(".resumo-table thead th")].map((th) => th.textContent.trim()),
      title: report?.querySelector("h4")?.textContent || "",
      rows,
      total: [...(report?.querySelectorAll("tfoot td") || [])].map((td) => td.textContent.trim()),
      notes: report?.textContent || ""
    };
  });
  assert(s.resumoHeaders.includes("Folga Trab."), "Resumo com a coluna Folga Trab.");
  assert(/Folgas trabalhadas \(FT\) — Janeiro 2027/.test(s.title), `Relatório no Resumo: "${s.title}"`);
  const byName = Object.fromEntries(s.rows.map((r) => [r[0], r]));
  assert(byName["Ana Fixture"]?.join("|") === "Ana Fixture|3|06/01, 07/01*, 13/01|3|Confere", `Ana: ${byName["Ana Fixture"]?.join(" | ")}`);
  assert(byName["Bruno Fixture"]?.[4] === "Confere", "Bruno: Confere");
  assert(byName["Carla Fixture"]?.join("|") === "Carla Fixture|—|—|2|Diverge da Escala", `Carla: ${byName["Carla Fixture"]?.join(" | ")}`);
  assert(byName["Dani Fixture"]?.join("|") === "Dani Fixture|1|27/01|—|Não lançado", `Dani: ${byName["Dani Fixture"]?.join(" | ")}`);
  assert(s.total[1] === "5" && s.total[3] === "6", `Totais: Escala 5, lançado 6 (${s.total.join(" | ")})`);
  assert(/Súmula 146/.test(s.notes) && /\* Fora da regra da cl\. 7ª/.test(s.notes), "Notas de pagamento em dobro e do *");

  // ── 5. Imprimir / PDF ───────────────────────────────────────────────────
  console.log("[5] Imprimir / PDF");
  const printed = await page.evaluate(async () => {
    let html = "";
    window.print = () => { html = document.getElementById("resumoPrintContainer")?.innerHTML || ""; };
    document.getElementById("btnPrintResumo").click();
    await new Promise((r) => setTimeout(r, 400));
    return html;
  });
  assert(/Folga Trab\./.test(printed), "PDF com a coluna Folga Trab.");
  assert(/Folgas trabalhadas \(FT\) — Janeiro 2027/.test(printed) && /ft-report-print/.test(printed), "PDF com o relatório de folgas trabalhadas");

  // ── 6. Mês sem FT ───────────────────────────────────────────────────────
  console.log("[6] Mês sem FT");
  s = await page.evaluate(() => {
    const host = document.getElementById("contador");
    host._contadorYearMonth = "2027-02";
    window.ContadorModule.render(host);
    return { report: document.querySelector(".ft-report")?.textContent || "", pend: Boolean(document.querySelector(".ft-pendencias")) };
  });
  assert(/Nenhuma folga trabalhada/.test(s.report), "Fevereiro: relatório informa que não há FT");

  // ── 7. Escala intacta ───────────────────────────────────────────────────
  console.log("[7] Escala intacta");
  const escalaDepois = await page.evaluate(() => JSON.stringify(window.AppData.getCompanyData(window.__company).manualScale));
  const escalaAntes = await page.evaluate(() => window.__escalaAntes);
  assert(escalaDepois === escalaAntes, "Contador só lê a Escala — nada alterado");
  assert(!pageErrors.length, `Sem erros de página (${pageErrors.join(" | ")})`);
} finally {
  await browser.close();
  fs.rmSync(tmp, { recursive: true, force: true });
  try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}
}

console.log(`\nResultado: ${passed} passou, ${failed} falhou\n`);
process.exit(failed ? 1 : 0);

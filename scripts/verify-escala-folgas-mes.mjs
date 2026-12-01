/**
 * "Folgas: X de 9" na linha do funcionário (Escala) — Termo Aditivo CCT
 * 2026/2027, cl. 6ª (desde 2026-12-01), no Chrome real com os módulos
 * VERDADEIROS (data.js, scale-rules.js, scale-5x2.js, escala.js).
 *
 * Cobre: contagem F/D + FT (1 por semana) na linha; cores ok / falta / info;
 * mínimo proporcional com férias (*); dez/2026 informativo (não cobrado);
 * abr/2027 sem contador (volta a 5x2 semanal); atualiza com o rascunho da
 * edição; mesma linha abaixo do nome na escala IMPRESSA (2026-12-01); só
 * exibição — nada é gravado.
 *
 * Fixtures em memória — nunca a base de produção.
 * Uso: node scripts/verify-escala-folgas-mes.mjs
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

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "rh-escala-folgas-mes-"));
const fileUrl = (rel) => pathToFileURL(path.join(root, rel)).href;
const htmlPath = path.join(tmp, "escala.html");
fs.writeFileSync(
  htmlPath,
  `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8">
<link rel="stylesheet" href="${fileUrl("css/style.css")}">
<link rel="stylesheet" href="${fileUrl("css/escala-print.css")}">
</head><body>
<div id="toastContainer"></div>
<section id="escala"></section>
<script>
  window.__toasts = [];
  window.__confirmAnswer = true;
  window.confirm = () => window.__confirmAnswer;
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
<script src="${fileUrl("js/escala.js")}"></script>
</body></html>`
);

const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), "rh-escala-folgas-mes-profile-"));
const browser = await puppeteer.launch({
  executablePath: chrome,
  headless: "new",
  userDataDir,
  args: ["--no-sandbox", "--allow-file-access-from-files"]
});

try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1600, height: 1000 });
  const pageErrors = [];
  page.on("pageerror", (err) => pageErrors.push(String(err)));
  await page.goto(pathToFileURL(htmlPath).href, { waitUntil: "load" });

  console.log("\n=== TESTE: Escala — Folgas no mês (X de 9) ===\n");

  await page.evaluate(() => {
    const A = window.AppData;
    const company = "Chez Pitu";
    A.setActiveCompany?.(company);
    A.setPageCompany?.("escala", company);
    const data = A.getCompanyData(company);
    const base = { department: "Salão", admissionDate: "2020-01-01", status: "Ativo", sundayOffWeeks: "", fixedDay: "Segunda-feira", coverageHistory: [] };
    data.employees = [
      { ...base, id: "e-ana", name: "Ana Nove" },
      { ...base, id: "e-bruno", name: "Bruno Quatro" },
      { ...base, id: "e-carla", name: "Carla FT" },
      { ...base, id: "e-dani", name: "Dani Ferias" }
    ];
    // Janeiro/2027: segundas 04, 11, 18 e 25 = 4 folgas fixas.
    data.manualScale = {
      "e-ana|2027-01-02": "FOLGA", "e-ana|2027-01-08": "FOLGA", "e-ana|2027-01-15": "FOLGA", "e-ana|2027-01-22": "FOLGA", "e-ana|2027-01-29": "FOLGA",
      "e-carla|2027-01-02": "FOLGA", "e-carla|2027-01-08": "FOLGA", "e-carla|2027-01-15": "FOLGA",
      "e-carla|2027-01-21": "FT", "e-carla|2027-01-28": "FT"
    };
    data.manualScaleMeta = {};
    data.vacations = [{ id: "v-dani", employeeId: "e-dani", startDate: "2027-01-01", endDate: "2027-01-15" }];
    data.absences = [];
    data.holidays = [];
    window.__snapshot = () => JSON.stringify(A.getCompanyData(company).manualScale);
    window.__render = (ym) => window.EscalaModule.render(document.getElementById("escala"), ym);
    window.__render("2027-01");
  });

  const badges = () =>
    page.evaluate(() =>
      Object.fromEntries(
        [...document.querySelectorAll(".scale-table-v2 tbody tr")]
          .filter((tr) => tr.querySelector(".emp-name-text"))
          .map((tr) => {
            const b = tr.querySelector(".scale-month-rest");
            return [tr.querySelector(".emp-name-text").textContent.trim(), b ? { text: b.textContent.trim(), cls: b.className, title: b.getAttribute("title") } : null];
          })
      )
    );
  const before = await page.evaluate(() => window.__snapshot());

  console.log("[1] Janeiro/2027 (cobrado)");
  let b = await badges();
  const get = (part) => Object.entries(b).find(([name]) => name.includes(part))?.[1];
  assert(get("Ana")?.text === "Folgas: 9 de 9" && /scale-month-rest-ok/.test(get("Ana").cls), `Ana: 9 de 9 em verde (${get("Ana")?.text})`);
  assert(get("Bruno")?.text === "Folgas: 4 de 9" && /scale-month-rest-bad/.test(get("Bruno").cls), `Bruno: 4 de 9 em vermelho (${get("Bruno")?.text})`);
  assert(/falta\(m\) 5/.test(get("Bruno")?.title || ""), "Dica do Bruno: falta(m) 5");
  assert(get("Carla")?.text === "Folgas: 9 de 9 (2 FT)" && /scale-month-rest-ok/.test(get("Carla").cls), `Carla: 7 F/D + 2 FT = 9 (${get("Carla")?.text})`);
  assert(/7 F\/D \+ 2 folga\(s\) trabalhada\(s\) \(FT\)/.test(get("Carla")?.title || ""), "Dica da Carla separa F/D e FT");
  assert(get("Dani")?.text === "Folgas: 2 de 4*" && /scale-month-rest-bad/.test(get("Dani").cls), `Dani (férias 01–15/01): mínimo proporcional 4 (${get("Dani")?.text})`);
  assert(/mínimo proporcional a 16 dia\(s\)/.test(get("Dani")?.title || ""), "Dica da Dani explica o proporcional");
  const printRest = await page.evaluate(() =>
    Object.fromEntries([...document.querySelectorAll(".scale-print-area .print-employee-name")].map((th) => [
      th.querySelector(".print-emp-name-text").textContent.trim(), th.querySelector(".print-emp-rest")?.textContent.trim() || null
    ]))
  );
  const printGet = (part) => Object.entries(printRest).find(([name]) => name.includes(part))?.[1];
  assert(Object.keys(printRest).length === 4, "Impressão: 4 funcionários na folha");
  assert(["Ana", "Bruno", "Carla", "Dani"].every((n) => printGet(n) === get(n)?.text), `Impressão: "Folgas: X de N" abaixo do nome igual à tela (${JSON.stringify(printRest)})`);
  const flags = await page.evaluate(() => document.querySelectorAll(".scale-5x2-flag").length);
  assert(flags === 0, "Meses do termo: o contador substitui a marca 'falta folga no mês'");

  console.log("[2] Edição: contador acompanha o rascunho");
  await page.evaluate(() => document.querySelector("#editScale").click());
  await page.evaluate(() => {
    const select = document.querySelector('.scale-select[data-employee="e-bruno"][data-date="2027-01-06"]');
    select.value = "FOLGA";
    select.dispatchEvent(new Event("change", { bubbles: true }));
  });
  b = await badges();
  assert(get("Bruno")?.text === "Folgas: 5 de 9", `Bruno com folga no rascunho: 5 de 9 (${get("Bruno")?.text})`);
  assert((await page.evaluate(() => window.__snapshot())) === before, "Rascunho não grava nada");
  await page.evaluate(() => { window.confirm = () => true; });
  await page.evaluate(() => document.querySelector("#cancelEditScale, #discardScale, [data-action='cancel-edit']")?.click());

  console.log("[3] Dezembro/2026 (transição) e abril/2027 (fora do termo)");
  await page.evaluate(() => window.__render("2026-12"));
  b = await badges();
  assert(Object.values(b).every((x) => x && /scale-month-rest-info/.test(x.cls)), "Dez/2026: contador informativo (azul), não cobrado");
  assert(/mês de transição, não cobrado/.test(get("Ana")?.title || ""), "Dica de dezembro explica a transição");
  await page.evaluate(() => window.__render("2027-04"));
  b = await badges();
  assert(Object.values(b).every((x) => x === null), "Abr/2027: sem contador mensal (volta a 5x2 semanal)");
  assert((await page.evaluate(() => document.querySelectorAll(".scale-print-area .print-emp-rest").length)) === 0, "Abr/2027: impressão sem linha de folgas");
  assert((await page.evaluate(() => document.querySelectorAll(".scale-5x2-flag").length)) > 0, "Abr/2027: marca 'falta folga (5x2)' semanal continua");

  console.log("[3b] Folha impressa (código real): sem Instruções, nome maior, linhas usam a folha");
  await page.evaluate(() => {
    // Mede a folha no instante da impressão (depois ela é removida).
    window.print = () => {
      const c = document.getElementById("scalePrintContainer");
      const area = c.querySelector(".scale-print-area");
      const rows = [...c.querySelectorAll(".scale-print-table tbody tr:not(.sector-row-print)")];
      const MM = 96 / 25.4;
      const fit = parseFloat(area.style.getPropertyValue("--scale-print-fit")) || 1;
      const name = c.querySelector("th.print-employee-name");
      window.__sheet = {
        instructions: c.querySelectorAll(".scale-print-instructions").length,
        legend: c.querySelectorAll(".scale-print-legend .print-swatch").length,
        namePt: (parseFloat(getComputedStyle(name).fontSize) * 72) / 96,
        rowMM: rows[0].getBoundingClientRect().height / MM,
        usedMM: (area.scrollHeight * fit) / MM,
        rowVar: area.style.getPropertyValue("--scale-print-row-h"),
        rest: c.querySelectorAll(".print-emp-rest").length
      };
    };
    if (window.EscalaModule.isEditing()) window.EscalaModule.discardEdit();
    window.__render("2027-01");
  });
  await page.evaluate(() => document.querySelector("#printScale").click());
  await page.waitForFunction(() => window.__sheet, { timeout: 5000 });
  const sheet = await page.evaluate(() => window.__sheet);
  assert(sheet, "Imprimir monta a folha");
  assert(sheet && sheet.instructions === 0 && sheet.legend >= 10, "Folha sem o quadro 'Instruções'; legenda mantida");
  assert(sheet && sheet.namePt >= 6.5, `Nome do funcionário maior na folha (${sheet?.namePt.toFixed(2)} pt)`);
  assert(sheet && sheet.rest === 4, "Folha traz 'Folgas: X de N' dos 4 funcionários");
  assert(sheet && sheet.rowVar && sheet.rowMM > 8, `Quadro pequeno: linhas esticadas para usar a folha (${sheet?.rowMM.toFixed(1)} mm, ${sheet?.rowVar})`);
  assert(sheet && sheet.rowMM <= 9.3, "Linha esticada respeita o máximo de 9 mm");
  assert(sheet && sheet.usedMM <= 210, `Folha cabe em 1 página A4 (${sheet?.usedMM.toFixed(1)} mm de 210)`);

  console.log("[4] Integridade");
  assert((await page.evaluate(() => window.__snapshot())) === before, "Escala gravada intacta");
  assert(!pageErrors.length, `Sem erros de página (${pageErrors.join(" | ")})`);
} finally {
  await browser.close();
  fs.rmSync(tmp, { recursive: true, force: true });
  try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}
}

console.log(`\nResultado: ${passed} passou, ${failed} falhou\n`);
process.exit(failed ? 1 : 0);

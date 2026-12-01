/**
 * Escala — linha das datas sempre visível ao rolar (2026-12-01), no Chrome
 * real com os módulos VERDADEIROS (data.js, scale-rules.js, scale-5x2.js,
 * escala.js) e o layout do app (.app-shell 100vh + .app-content rolando).
 *
 * Cobre: rolar a PÁGINA mantém o cabeçalho colado no topo da área visível
 * (e é ele que aparece no topo, não uma linha de funcionário); rolagem interna
 * da caixa da escala continua com o cabeçalho fixo; ao passar da última linha
 * o cabeçalho sai junto com ela (nunca fica abaixo da última linha); voltar ao
 * topo zera o deslocamento; função pura computeStickyHeadShift; só visual —
 * nada é gravado.
 *
 * Fixtures em memória — nunca a base de produção.
 * Uso: node scripts/verify-escala-cabecalho-fixo.mjs [captura.png]
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import puppeteer from "puppeteer-core";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const shotPath = process.argv[2] || "";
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

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "rh-escala-cabecalho-"));
const fileUrl = (rel) => pathToFileURL(path.join(root, rel)).href;
const htmlPath = path.join(tmp, "escala.html");
fs.writeFileSync(
  htmlPath,
  `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8">
<link rel="stylesheet" href="${fileUrl("css/style.css")}">
</head><body>
<div class="app-shell">
  <header class="topbar"><div class="brand">RH (teste)</div></header>
  <main class="app-content">
    <div id="toastContainer"></div>
    <div style="height:420px">bloco acima da escala</div>
    <section id="escala"></section>
    <div style="height:900px">rodapé abaixo da escala</div>
  </main>
</div>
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
<script src="${fileUrl("js/escala.js")}"></script>
</body></html>`
);

const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), "rh-escala-cabecalho-profile-"));
const browser = await puppeteer.launch({
  executablePath: chrome,
  headless: "new",
  userDataDir,
  args: ["--no-sandbox", "--allow-file-access-from-files"]
});

const frame = (page) => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));

try {
  console.log("\n=== TESTE: Escala — linha das datas sempre visível ===\n");

  console.log("[1] Função pura computeStickyHeadShift");
  {
    const page = await browser.newPage();
    await page.goto(pathToFileURL(htmlPath).href, { waitUntil: "load" });
    const r = await page.evaluate(() => {
      const f = window.EscalaModule.computeStickyHeadShift;
      return [f(100, 200, 900, 800, 40), f(100, 50, 900, 800, 40), f(100, -500, 900, 800, 40), f(100, -900, 900, 120, 40)];
    });
    assert(r[0] === 0, "Caixa ainda abaixo do topo: sem deslocamento");
    assert(r[1] === 50, "Caixa passou do topo: desloca exatamente até o topo visível");
    assert(r[2] === 600, "Rolagem grande: segue colado no topo");
    assert(r[3] === 980, `Perto do fim: limitado pela última linha (${r[3]} = 120 + 900 − 40)`);
    await page.close();
  }

  const page = await browser.newPage();
  await page.setViewport({ width: 1400, height: 800 });
  const pageErrors = [];
  page.on("pageerror", (err) => pageErrors.push(String(err)));
  await page.goto(pathToFileURL(htmlPath).href, { waitUntil: "load" });

  await page.evaluate(() => {
    const A = window.AppData;
    const company = "Pengold";
    A.setActiveCompany?.(company);
    A.setPageCompany?.("escala", company);
    const data = A.getCompanyData(company);
    data.employees = Array.from({ length: 45 }, (_, i) => ({
      id: `e-${i}`, name: `Funcionario ${String(i + 1).padStart(2, "0")}`, department: i < 20 ? "COZINHA" : "SALÃO",
      admissionDate: "2020-01-01", status: "Ativo", sundayOffWeeks: "", fixedDay: "Segunda-feira", coverageHistory: []
    }));
    data.manualScale = {};
    data.manualScaleMeta = {};
    data.vacations = [];
    data.absences = [];
    data.holidays = [];
    window.__snapshot = () => JSON.stringify(A.getCompanyData(company));
    window.EscalaModule.render(document.getElementById("escala"), "2027-01");
  });
  await frame(page);
  const before = await page.evaluate(() => window.__snapshot());

  const probe = () =>
    page.evaluate(() => {
      const content = document.querySelector(".app-content");
      const wrap = document.querySelector("#escala .scale-wrap-compact");
      const table = wrap.querySelector("table");
      const th = table.tHead.rows[0].cells[5];
      const rows = table.tBodies[0].rows;
      const viewTop = content.getBoundingClientRect().top;
      const thRect = th.getBoundingClientRect();
      const lastBottom = rows[rows.length - 1].getBoundingClientRect().bottom;
      const hit = document.elementFromPoint(thRect.left + thRect.width / 2, viewTop + 4);
      return {
        viewTop, thTop: thRect.top, thBottom: thRect.bottom, lastBottom,
        wrapTop: wrap.getBoundingClientRect().top,
        hitIsHeader: !!hit?.closest("thead"),
        floating: table.classList.contains("scale-head-floating"),
        shift: table.style.getPropertyValue("--scale-head-shift")
      };
    });
  const scrollPage = async (y) => {
    await page.evaluate((v) => { document.querySelector(".app-content").scrollTop = v; }, y);
    await frame(page);
    return probe();
  };

  console.log("[2] Topo da página: cabeçalho na posição normal");
  let p = await scrollPage(0);
  assert(!p.floating && (p.shift === "0px" || p.shift === ""), `Sem deslocamento no topo (${p.shift})`);

  console.log("[3] Rolar a página para baixo: datas coladas no topo visível");
  p = await scrollPage(p.wrapTop - p.viewTop + 300);
  assert(p.wrapTop < p.viewTop, "A caixa da escala já passou do topo da tela");
  assert(Math.abs(p.thTop - p.viewTop) <= 1.5, `Cabeçalho no topo visível (th ${p.thTop.toFixed(1)} × topo ${p.viewTop.toFixed(1)})`);
  assert(p.hitIsHeader, "O que aparece no topo é a linha das datas (não uma linha de funcionário)");
  assert(p.floating, "Marca de cabeçalho flutuante ligada");
  if (shotPath) await page.screenshot({ path: shotPath });

  console.log("[4] Rolagem interna da escala continua com cabeçalho fixo");
  await page.evaluate(() => { document.querySelector(".app-content").scrollTop = 0; });
  await frame(page);
  const startTop = (await probe()).wrapTop;
  await page.evaluate((y) => { document.querySelector(".app-content").scrollTop = y; }, startTop - (await probe()).viewTop);
  await page.evaluate(() => { document.querySelector("#escala .scale-wrap-compact").scrollTop = 400; });
  await frame(page);
  p = await probe();
  assert(Math.abs(p.thTop - Math.max(p.viewTop, p.wrapTop)) <= 1.5 && p.hitIsHeader, `Rolagem interna: datas visíveis no topo (th ${p.thTop.toFixed(1)})`);

  console.log("[5] Depois da última linha: cabeçalho some junto");
  await page.evaluate(() => { const w = document.querySelector("#escala .scale-wrap-compact"); w.scrollTop = w.scrollHeight; });
  p = await scrollPage(100000);
  assert(p.thBottom <= p.lastBottom + 1.5, `Cabeçalho nunca abaixo da última linha (th ${p.thBottom.toFixed(1)} ≤ ${p.lastBottom.toFixed(1)})`);
  assert(p.lastBottom < p.viewTop ? p.thBottom < p.viewTop + 1.5 : true, "Última linha fora da tela ⇒ cabeçalho fora também");

  console.log("[6] Voltar ao topo");
  await page.evaluate(() => { document.querySelector("#escala .scale-wrap-compact").scrollTop = 0; });
  p = await scrollPage(0);
  assert(!p.floating && p.shift === "0px", "Deslocamento zerado ao voltar");

  console.log("[7] Integridade");
  assert((await page.evaluate(() => window.__snapshot())) === before, "Nenhum dado gravado/alterado");
  assert(!pageErrors.length, `Sem erros de página (${pageErrors.join(" | ")})`);
} finally {
  await browser.close();
  fs.rmSync(tmp, { recursive: true, force: true });
  try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}
}

console.log(`\nResultado: ${passed} passou, ${failed} falhou\n`);
process.exit(failed ? 1 : 0);

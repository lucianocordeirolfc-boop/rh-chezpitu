/**
 * Vale-transporte → "Imprimir relação" (desde 2026-12-04) e centralização
 * horizontal da impressão dos Líquidos dos Contracheques na A4.
 *
 * Chrome real, módulos verdadeiros, base 100% em memória (fixtures) — nunca a
 * produção.
 *  - botão "Imprimir relação" na aba Vale-transporte;
 *  - relação com as mesmas linhas/valores da tabela da tela + total;
 *  - A4 retrato, área de impressão removida depois;
 *  - não bloqueia por CPF/CTPS ausentes (isso é só para os recibos);
 *  - não grava nada na base;
 *  - Líquidos e Relação de VT saem centralizados na horizontal (media print).
 *
 * Uso: node scripts/verify-vt-relacao.mjs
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

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "rh-vt-relacao-"));
const fileUrl = (rel) => pathToFileURL(path.join(root, rel)).href;
const htmlPath = path.join(tmp, "vt.html");
fs.writeFileSync(
  htmlPath,
  `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8">
<link rel="stylesheet" href="${fileUrl("css/style.css")}">
<link rel="stylesheet" href="${fileUrl("css/print.css")}">
</head><body>
<section id="vale-transporte"></section>
<section id="contador"></section>
<script>
  window.__toasts = [];
  window.confirm = () => true;
  window.alert = (m) => { window.__alerts = (window.__alerts || 0) + 1; };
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
<script src="${fileUrl("js/vale-transporte.js")}"></script>
<script src="${fileUrl("js/contador.js")}"></script>
</body></html>`
);

const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), "rh-vt-relacao-profile-"));
const browser = await puppeteer.launch({
  executablePath: chrome,
  headless: "new",
  userDataDir,
  args: ["--no-sandbox", "--allow-file-access-from-files"]
});

// Intercepta window.print, mede a área em media print e devolve o conteúdo.
const capturePrint = (page, trigger) => page.evaluate(async (trigger) => {
  let out = null;
  window.print = () => {
    const pc = document.getElementById("resumoPrintContainer");
    const area = pc?.querySelector(".resumo-print-area");
    const r = area?.getBoundingClientRect();
    // Centro medido contra o body, que na impressão retrato = área útil da A4 (190mm).
    const b = document.body.getBoundingClientRect();
    const vw = Math.round(b.width);
    out = {
      html: pc?.innerHTML || "",
      rows: [...(pc?.querySelectorAll("tbody tr") || [])].map((tr) => [...tr.cells].map((td) => td.textContent.trim())),
      foot: (pc?.querySelector("tfoot")?.textContent || "").replace(/\s+/g, " ").trim(),
      companyPt: (() => { const el = pc?.querySelector(".resumo-print-company"); return el ? Math.round(parseFloat(getComputedStyle(el).fontSize) * 0.75) : 0; })(),
      portrait: document.body.classList.contains("printing-contador-portrait"),
      page: document.getElementById("contador-page-override")?.textContent || "",
      left: r ? Math.round(r.left - b.left) : -1,
      right: r ? Math.round(b.right - r.right) : -1,
      bodyMm: Math.round(b.width / 96 * 25.4),
      width: r ? Math.round(r.width) : -1,
      vw
    };
  };
  if (trigger === "vt") document.getElementById("printVtRelacao").click();
  else document.getElementById("btnPrintLiquidos").click();
  await new Promise((r) => setTimeout(r, 400));
  out.cleaned = !document.getElementById("resumoPrintContainer") && !document.body.classList.contains("printing-contador");
  return out;
}, trigger);

try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1400, height: 1000 });
  const pageErrors = [];
  page.on("pageerror", (err) => pageErrors.push(String(err)));
  await page.goto(pathToFileURL(htmlPath).href, { waitUntil: "load" });

  console.log("\n=== TESTE: Vale-transporte — Imprimir relação ===\n");

  await page.evaluate(() => {
    const A = window.AppData;
    const company = "Chez Pitu";
    A.setPageCompany?.("vale-transporte", company);
    A.setPageCompany?.("contador", company);
    A.setVtSelectedYearMonth("2026-11");
    const data = A.getCompanyData(company);
    data.companyInfo = { legalName: "Chez Pitu Fixture LTDA", cnpj: "12345678000199" };
    const base = { department: "Salão", status: "Ativo", role: "Garçom", admissionDate: "2020-01-01" };
    // Sem CPF/CTPS de propósito: os recibos ficam bloqueados, a relação não.
    data.employees = [
      { ...base, id: "e-bruno", name: "Bruno Fixture", vtDaily: 10 },
      { ...base, id: "e-ana", name: "Ana Fixture", vtDaily: 12.5, role: "Cozinheiro" },
      { ...base, id: "e-zeca", name: "Zeca Inativo", vtDaily: 9, status: "Inativo", deactivatedAt: "2026-10-01" }
    ];
    data.contadorLiquidos = { "2026-11": [{ employeeId: "e-bruno", valor: 1500, updatedAt: 1000 }] };
    A.setVtDeduction("e-ana", "2026-11", "2", { save: false, company });
    window.__antes = JSON.stringify(A.getCompanyData(company));
    window.ValeTransporteModule.render(document.getElementById("vale-transporte"), "2026-11");
  });

  // ── 1. Botão e tela ─────────────────────────────────────────────────────
  console.log("[1] Botão na aba");
  const tela = await page.evaluate(() => ({
    btn: document.getElementById("printVtRelacao")?.textContent.trim() || "",
    month: document.getElementById("vtMonth")?.value,
    rows: [...document.querySelectorAll("[data-vt-table-body] tr")].map((tr) => [...tr.cells].map((td) => td.textContent.trim())),
    grand: document.querySelector("[data-vt-grand-total]")?.textContent.trim()
  }));
  assert(tela.btn === "Imprimir relação", `Botão "Imprimir relação" presente (${tela.btn})`);
  assert(tela.month === "2026-11", "Seletor de mês continua funcionando");
  assert(tela.rows.length === 2, `Tabela da tela com 2 ativos (${tela.rows.length})`);

  // ── 2. Relação impressa ─────────────────────────────────────────────────
  console.log("[2] Relação impressa");
  await page.emulateMediaType("print");
  const vt = await capturePrint(page, "vt");
  await page.emulateMediaType("screen");
  assert(/Relação de Vale-transporte por Funcionário/.test(vt.html), "Título da relação");
  assert(/novembro de 2026/i.test(vt.html), "Mês da competência");
  assert(/Chez Pitu Fixture LTDA/.test(vt.html) && /12\.345\.678\/0001-99/.test(vt.html), "Empresa e CNPJ formatado");
  assert(vt.rows.length === 2 && !/Zeca/.test(vt.html), `Só ativos, sem inativo (${vt.rows.length})`);
  const mesmas = tela.rows.every((tr, i) => {
    const pr = vt.rows[i] || [];
    return pr[1] === tr[0] && pr[2] === tr[1] && pr[3] === tr[2] && pr[5] === tr[4] && pr[6] === tr[5] && pr[7] === tr[6];
  });
  assert(mesmas, "Mesmos nomes, cargos, dias e valores da tabela da tela (mesma ordem)");
  const ana = vt.rows.find((r) => /Ana/.test(r[1]));
  assert(ana?.[4] === "− 2", `Desconto de 2 dias da Ana aparece (${ana?.[4]})`);
  const norm = (t) => String(t || "").replace(/\s+/g, " ");
  assert(norm(vt.foot).includes(norm(tela.grand)) && /2 funcionários/.test(vt.foot), `Total = total da tela (${vt.foot} / ${tela.grand})`);
  assert(vt.portrait && /A4 portrait/.test(vt.page), "A4 retrato");
  assert(vt.companyPt === 13, `Nome da empresa em destaque na relação (${vt.companyPt}pt)`);
  assert(vt.bodyMm === 190, `Body = área útil da A4 retrato (${vt.bodyMm}mm)`);
  assert(vt.width > 0 && Math.abs(vt.left - vt.right) <= 2, `Relação centralizada na horizontal (esq ${vt.left}px / dir ${vt.right}px)`);
  assert(vt.cleaned, "Área de impressão removida após imprimir");
  const alerts = await page.evaluate(() => window.__alerts || 0);
  assert(alerts === 0, "Não bloqueia por CPF/CTPS ausentes (validação é só dos recibos)");

  // ── 3. Nada gravado ─────────────────────────────────────────────────────
  console.log("[3] Somente leitura");
  const intacto = await page.evaluate(() => JSON.stringify(window.AppData.getCompanyData("Chez Pitu")) === window.__antes);
  assert(intacto, "Base da empresa idêntica após imprimir a relação");

  // ── 4. Líquidos centralizados ───────────────────────────────────────────
  console.log("[4] Líquidos dos Contracheques centralizados");
  await page.evaluate(() => {
    const host = document.getElementById("contador");
    host._contadorYearMonth = "2026-11";
    host._contadorActiveTab = "liquidos";
    window.ContadorModule.render(host);
  });
  await page.emulateMediaType("print");
  const liq = await capturePrint(page, "liq");
  await page.emulateMediaType("screen");
  assert(/Valores Líquidos dos Contracheques/.test(liq.html), "PDF dos Líquidos gerado");
  assert(liq.portrait && /A4 portrait/.test(liq.page), "Líquidos em A4 retrato");
  assert(liq.width > 0 && liq.width < liq.vw, `Bloco com largura pelo conteúdo (${liq.width}px de ${liq.vw}px)`);
  assert(liq.companyPt === 13, `Nome da empresa em destaque nos Líquidos (${liq.companyPt}pt)`);
  assert(Math.abs(liq.left - liq.right) <= 2, `Líquidos centralizados na horizontal (esq ${liq.left}px / dir ${liq.right}px)`);
  assert(/R\$ 1\.500,00/.test(liq.foot), `Total dos Líquidos preservado (${liq.foot})`);
  assert(liq.cleaned, "Área de impressão removida após imprimir");

  // ── 5. Recibos continuam iguais ─────────────────────────────────────────
  console.log("[5] Recibos");
  const rec = await page.evaluate(() => ({
    btn: Boolean(document.getElementById("printReceipts")),
    blocked: Boolean(document.querySelector(".vt-validation-state"))
  }));
  assert(rec.btn && rec.blocked, "Botão dos recibos mantido e validação de CPF/CTPS dos recibos intacta");
  assert(!pageErrors.length, `Sem erros de página (${pageErrors.join(" | ")})`);
} finally {
  await browser.close();
  fs.rmSync(tmp, { recursive: true, force: true });
  try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}
}

console.log(`\n${passed} passaram, ${failed} falharam.`);
process.exit(failed ? 1 : 0);

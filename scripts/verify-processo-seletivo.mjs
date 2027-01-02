/**
 * Aba Processo Seletivo com a sub-aba Quadro de Vagas, no Chrome real.
 *
 * Usa o index.html VERDADEIRO (menu, seções e ordem dos scripts) sem Firebase e
 * sem login, com perfil temporário: nenhum dado de produção é lido ou gravado.
 *
 * Uso: node scripts/verify-processo-seletivo.mjs [captura.png]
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

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "rh-processo-"));
const htmlPath = path.join(tmp, "index.html");
const html = fs
  .readFileSync(path.join(root, "index.html"), "utf8")
  .replace(/<script src="https:\/\/www\.gstatic\.com[^"]*"><\/script>/g, "")
  .replace(/<script src="js\/(auth|firebase-sync)\.js[^"]*"><\/script>/g, "")
  .replace(/<head>/i, `<head><base href="${pathToFileURL(root).href}/">`);
fs.writeFileSync(htmlPath, html);

const browser = await puppeteer.launch({
  executablePath: chrome,
  headless: "new",
  userDataDir: path.join(tmp, "profile"),
  args: ["--no-sandbox", "--allow-file-access-from-files"]
});

try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1500, height: 900 });
  const pageErrors = [];
  page.on("pageerror", (err) => pageErrors.push(String(err)));
  await page.goto(pathToFileURL(htmlPath).href, { waitUntil: "load" });
  const $eval = (fn, ...args) => page.evaluate(fn, ...args);

  // O login está fora do teste: garante a aplicação visível.
  await $eval(() => {
    document.querySelectorAll("[id*='login' i]").forEach((el) => { if (!el.closest(".topbar")) el.style.display = "none"; });
    document.querySelectorAll(".app-shell, #appShell").forEach((el) => { el.hidden = false; el.style.display = ""; });
    AppData.setActiveCompany("Chez Pitu");
    ["cargos", "vagas", "candidatos", "admissoes"].forEach((c) => {
      AppData.getCompanyData("Chez Pitu")[c] = [];
      AppData.getCompanyData("Pengold")[c] = [];
    });
    RhCatalog.saveCargo("Chez Pitu", { name: "Garçom", cbo: "5134-05", salary: 1850 });
  });

  console.log("[1] Menu");
  let s = await $eval(() => [...document.querySelectorAll(".ribbon-item")].filter((b) => b.style.display !== "none").map((b) => b.textContent.trim()));
  assert(s.includes("Processo Seletivo") && !s.includes("Quadro de Vagas"), "menu tem Processo Seletivo e não tem mais Quadro de Vagas");
  assert(s.length === 10 && s.indexOf("Processo Seletivo") === s.indexOf("Cargos e Salários") + 1, "mesma posição e mesma quantidade de módulos");

  console.log("[2] Sub-aba Quadro de Vagas");
  await $eval(() => document.querySelector('[data-module="processo-seletivo"]').click());
  s = await $eval(() => ({
    section: document.querySelector(".module.active")?.id,
    tabs: [...document.querySelectorAll("[data-processo-tab]")].map((b) => b.textContent.trim() + (b.classList.contains("active") ? "*" : "")).join("|"),
    inner: [...document.querySelectorAll("#processo-seletivo #quadro-vagas [data-vagas-tab]")].map((b) => b.textContent.trim()).join("|"),
    ids: document.querySelectorAll("#quadro-vagas").length,
    hidden: document.getElementById("quadro-vagas").hidden
  }));
  assert(s.section === "processo-seletivo" && s.tabs === "Quadro de Vagas*", "abre com a sub-aba Quadro de Vagas ativa");
  assert(s.inner === "Vagas em aberto|Painel RH|Recrutamento e Seleção|Admissões" && s.ids === 1 && !s.hidden, "as 4 guias do Quadro de Vagas continuam dentro dela");

  console.log("[3] Sincronização com formulário aberto");
  await $eval(() => {
    document.getElementById("btnNewVaga").click();
    window.App.renderCurrent();
    const f = document.getElementById("vagasForm");
    f.elements.cargoId.value = RhCatalog.findCargoByName("Chez Pitu", "Garçom").id;
    f.elements.cargoId.dispatchEvent(new Event("change"));
    f.elements.department.value = "Restaurante";
    f.elements.contractType.value = "Temporário";
    f.requestSubmit();
  });
  s = await $eval(() => ({
    saved: AppData.getCompanyData("Chez Pitu").vagas.length,
    shown: document.querySelector("#quadro-vagas .vaga-card-list")?.textContent || ""
  }));
  assert(s.saved === 1 && s.shown.includes("Garçom"), "vaga salva aparece na tela mesmo após redesenho com o formulário aberto");

  console.log("[4] Navegação");
  s = await $eval(() => {
    document.querySelector('[data-vagas-tab="painel"]').click();
    document.querySelector('[data-module="dashboard"]').click();
    const left = document.querySelector(".module.active").id;
    document.querySelector('[data-module="processo-seletivo"]').click();
    return { left, inner: document.querySelector("[data-vagas-tab].active").dataset.vagasTab };
  });
  assert(s.left === "dashboard" && s.inner === "painel", "sai e volta mantendo a guia em que estava");
  s = await $eval(() => {
    document.querySelector('[data-vagas-tab="vagas"]').click();
    document.querySelector('.company-tab[data-company="Pengold"]').click();
    const pengold = document.getElementById("quadro-vagas").textContent;
    const cards = document.querySelectorAll("#quadro-vagas .vaga-card").length;
    document.querySelector('.company-tab[data-company="Chez Pitu"]').click();
    return { ok: pengold.includes("Pengold"), cards, back: document.querySelectorAll("#quadro-vagas .vaga-card").length };
  });
  assert(s.ok && s.cards === 0 && s.back === 1, "troca de empresa continua separando as vagas");
  assert(pageErrors.length === 0, `sem erro de JavaScript ${pageErrors.join(" | ")}`);

  if (process.argv[2]) await page.screenshot({ path: process.argv[2] });
} finally {
  await browser.close();
  try { fs.rmSync(tmp, { recursive: true, force: true }); } catch { /* perfil ainda em uso */ }
}

console.log(`\nResultado: ${passed} OK, ${failed} falha(s)`);
process.exit(failed ? 1 : 0);

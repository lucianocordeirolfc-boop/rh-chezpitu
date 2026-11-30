/**
 * Homologação: OBSERVAÇÕES da Escala de Folga impressa, escritas pelo sistema.
 *
 * Verifica (somente FIXTURES — nenhum dado de produção é lido ou alterado):
 *   1. gravar / ler / editar / limpar a observação por empresa + mês;
 *   2. isolamento: outra empresa e outro mês não são afetados;
 *   3. a observação não toca em escala, feriados, férias nem cadastro;
 *   4. persistência (localStorage → recarga);
 *   5. sincronização: payload do Firebase (ferias/{empresa}/__scaleNotes, sem nó novo),
 *      round-trip firebaseToState e merge newer-wins entre dois PCs;
 *   6. compatibilidade: base antiga sem o campo continua carregando;
 *   7. TELA REAL (Chrome, perfil temporário, sem Firebase): campo abaixo da
 *      grade, espelho na prévia, troca de mês, recarga e folha impressa.
 *
 * Uso: node scripts/verify-escala-observacoes.mjs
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
const PG = "Pengold";

function loadSandbox(store = new Map()) {
  const ctx = {
    console: { ...console, warn() {}, info() {} },
    setTimeout, clearTimeout, queueMicrotask, Date, JSON, Math, Object, Array, Set, Map,
    String, Number, Boolean, Promise, Error, RegExp, parseInt, parseFloat, isNaN, isFinite,
    undefined, navigator: { onLine: true },
    document: { getElementById: () => null, addEventListener() {}, readyState: "complete" },
    localStorage: {
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => store.set(k, String(v)),
      removeItem: (k) => store.delete(k)
    },
    addEventListener() {},
    firebase: { apps: [] },
    AppAuth: { isLoggedIn: () => true }
  };
  ctx.window = ctx;
  const sandbox = vm.createContext(ctx);
  for (const file of ["js/import-utils.js", "js/data.js", "js/firebase-sync.js"]) {
    vm.runInContext(fs.readFileSync(path.join(root, file), "utf8"), sandbox, { filename: file });
  }
  sandbox.__store = store;
  return sandbox;
}

const clone = (v) => JSON.parse(JSON.stringify(v));

console.log("\n=== HOMOLOGAÇÃO: observações da escala impressa ===\n");

// ── 1 e 2. Gravar, ler, editar, limpar; isolamento ────────────────────────────
console.log("[1] Gravar / ler / editar / limpar");
{
  const A = loadSandbox().AppData;
  assert(A.getScaleNote(CO, "2026-12") === "", "mês sem observação devolve vazio");
  assert(A.saveScaleNote(CO, "2026-12", "Troca de folga: Ana ↔ Bruno dia 24.\nCobertura Natal."), "gravou");
  assert(A.getScaleNote(CO, "2026-12") === "Troca de folga: Ana ↔ Bruno dia 24.\nCobertura Natal.", "lê o texto com quebra de linha");
  assert(typeof A.state.companies[CO].scaleNotes["2026-12"].updatedAt === "number", "carimbo updatedAt gravado");
  assert(A.saveScaleNote(CO, "2026-12", "Texto editado"), "edição gravada");
  assert(A.getScaleNote(CO, "2026-12") === "Texto editado", "lê a edição");
  assert(A.saveScaleNote(CO, "2026-12", "Texto editado") === false, "mesmo texto não regrava (sem envio inútil)");
  assert(A.saveScaleNote(CO, "2026-12", ""), "limpar grava vazio com carimbo");
  assert(A.getScaleNote(CO, "2026-12") === "" && "2026-12" in A.state.companies[CO].scaleNotes,
    "limpeza fica registrada (propaga para outros PCs)");
  assert(A.saveScaleNote(CO, "2026-13x", "x") === false, "mês inválido é recusado");
  assert(A.saveScaleNote("Empresa Inexistente", "2026-12", "x") === false, "empresa inexistente é recusada");

  console.log("\n[2] Isolamento empresa / mês");
  A.saveScaleNote(CO, "2026-11", "Obs novembro CP");
  A.saveScaleNote(PG, "2026-11", "Obs novembro Pengold");
  assert(A.getScaleNote(CO, "2026-11") === "Obs novembro CP", "Chez Pitu mantém o seu texto");
  assert(A.getScaleNote(PG, "2026-11") === "Obs novembro Pengold", "Pengold mantém o seu texto");
  assert(A.getScaleNote(CO, "2026-10") === "", "outro mês não herda");
}

// ── 3. Não toca em outros dados ───────────────────────────────────────────────
console.log("\n[3] Não altera escala, feriados, férias nem cadastro");
{
  const A = loadSandbox().AppData;
  const co = A.state.companies[CO];
  co.employees.push({ id: "emp-1", name: "Ana Teste", status: "Ativo", fixedDay: "Segunda-feira" });
  co.manualScale["emp-1|2026-12-01"] = "F";
  co.vacations.push({ id: "vac-1", employeeId: "emp-1", startDate: "2026-12-10", endDate: "2026-12-20" });
  const before = clone({ ...co, scaleNotes: undefined });
  const beforeOther = clone(A.state.companies[PG]);
  A.saveScaleNote(CO, "2026-12", "Observação qualquer");
  const after = clone({ ...A.state.companies[CO], scaleNotes: undefined });
  assert(JSON.stringify(before) === JSON.stringify(after), "bloco da empresa idêntico fora de scaleNotes");
  assert(JSON.stringify(beforeOther) === JSON.stringify(clone(A.state.companies[PG])), "outra empresa intacta");
}

// ── 4. Persistência ───────────────────────────────────────────────────────────
console.log("\n[4] Persistência (recarga)");
{
  const store = new Map();
  const A1 = loadSandbox(store).AppData;
  A1.saveScaleNote(CO, "2026-12", "Persistida");
  const A2 = loadSandbox(store).AppData;
  assert(A2.getScaleNote(CO, "2026-12") === "Persistida", "texto volta após recarregar a página");
}

// ── 5. Sincronização ──────────────────────────────────────────────────────────
console.log("\n[5] Sincronização entre computadores");
{
  const sb = loadSandbox();
  const A = sb.AppData;
  A.saveScaleNote(CO, "2026-12", "Obs CP dez");
  A.saveScaleNote(PG, "2026-12", "Obs PG dez");
  const payload = sb.FirebaseSync.stateToFirebase(A.state);
  assert(payload.ferias?.[CO]?.__scaleNotes?.["2026-12"]?.text === "Obs CP dez", "payload leva ferias/Chez Pitu/__scaleNotes (nó já existente)");
  assert(payload.ferias?.[PG]?.__scaleNotes?.["2026-12"]?.text === "Obs PG dez", "payload leva ferias/Pengold/__scaleNotes");
  assert(!("escalaObservacoes" in payload), "nenhum nó novo de topo no Firebase");
  assert(payload.ferias[CO].vacations && payload.ferias[CO].absences && payload.ferias[CO].__rh, "férias/ausências/RH seguem no mesmo nó");

  const back = sb.FirebaseSync.firebaseToState(clone(payload));
  assert(back.companies[CO].scaleNotes["2026-12"].text === "Obs CP dez", "round-trip firebaseToState preserva o texto");

  // Merge newer-wins: PC1 editou depois do PC2.
  const local = clone(A.state);
  const remote = clone(A.state);
  local.companies[CO].scaleNotes["2026-12"] = { text: "versão nova", updatedAt: 2000 };
  remote.companies[CO].scaleNotes["2026-12"] = { text: "versão velha", updatedAt: 1000 };
  remote.companies[CO].scaleNotes["2027-01"] = { text: "só no outro PC", updatedAt: 1500 };
  let merged = A.mergeRemoteIntoLocal(local, remote);
  assert(merged.companies[CO].scaleNotes["2026-12"].text === "versão nova", "local mais novo prevalece");
  assert(merged.companies[CO].scaleNotes["2027-01"]?.text === "só no outro PC", "mês só no remoto é incorporado (união)");

  remote.companies[CO].scaleNotes["2026-12"] = { text: "editado no outro PC", updatedAt: 3000 };
  merged = A.mergeRemoteIntoLocal(local, remote);
  assert(merged.companies[CO].scaleNotes["2026-12"].text === "editado no outro PC", "remoto mais novo prevalece");

  // Remoto antigo (PC com versão anterior do sistema, sem o nó): nada se perde.
  const legacyRemote = clone(remote);
  delete legacyRemote.companies[CO].scaleNotes;
  merged = A.mergeRemoteIntoLocal(local, legacyRemote);
  assert(merged.companies[CO].scaleNotes["2026-12"].text === "versão nova", "remoto sem o campo não apaga a observação local");
}

// ── 6. Compatibilidade com base antiga ────────────────────────────────────────
console.log("\n[6] Compatibilidade com base antiga");
{
  const sb = loadSandbox();
  const A = sb.AppData;
  const legacy = clone(A.state);
  Object.values(legacy.companies).forEach((block) => delete block.scaleNotes);
  const fin = A.finalizeIncomingState(legacy);
  assert(fin && fin.companies[CO], "base sem scaleNotes carrega");
  const fromFb = sb.FirebaseSync.firebaseToState({ empresas: { [CO]: {} }, funcionarios: { [CO]: [] }, ferias: { [CO]: [] } });
  assert(fromFb.companies[CO].scaleNotes && typeof fromFb.companies[CO].scaleNotes === "object",
    "Firebase sem __scaleNotes (e ferias no formato antigo de lista) vira objeto vazio");
  assert(A.getScaleNote(CO, "2026-12") === "", "leitura segura sem dados");
}

// ── 7. Tela real no navegador ─────────────────────────────────────────────────
console.log("\n[7] Tela da escala no navegador");
const chrome = [
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Microsoft/Edge/Application/msedge.exe"
].find((p) => fs.existsSync(p));
if (!chrome) {
  failed += 1;
  console.error("  ✗ Chrome/Edge não encontrado — parte de navegador não executada.");
} else {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "rh-escala-obs-"));
  const fileUrl = (rel) => pathToFileURL(path.join(root, rel)).href;
  const htmlPath = path.join(tmp, "escala.html");
  fs.writeFileSync(
    htmlPath,
    `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8">
<link rel="stylesheet" href="${fileUrl("css/style.css")}">
<link rel="stylesheet" href="${fileUrl("css/escala-print.css")}">
</head><body>
<section id="escala"></section>
<script>
  window.confirm = () => true;
  window.alert = () => {};
  window.__printed = [];
  window.__fits = [];
  window.print = () => {
    const box = document.querySelector("#scalePrintContainer .scale-print-notes-print");
    window.__printed.push(box ? box.textContent : null);
    window.__fits.push(box ? { fits: box.scrollHeight <= box.clientHeight + 1, font: box.style.fontSize } : null);
  };
  window.App = {
    renderCurrent: () => {},
    toast: () => {},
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
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), "rh-escala-obs-profile-"));
  const browser = await puppeteer.launch({
    executablePath: chrome,
    headless: "new",
    userDataDir,
    args: ["--no-sandbox", "--allow-file-access-from-files"]
  });
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 1600, height: 1000 });
    const pageErrors = [];
    page.on("pageerror", (err) => pageErrors.push(String(err)));
    const boot = async (seed) => {
      await page.goto(pathToFileURL(htmlPath).href, { waitUntil: "load" });
      await page.evaluate((seedIt) => {
        const A = window.AppData;
        const company = "Chez Pitu";
        A.setActiveCompany?.(company);
        A.setPageCompany?.("escala", company);
        if (seedIt) {
          const data = A.getCompanyData(company);
          data.employees = [{ id: "emp-bia", name: "Bia Fixture", department: "Recepção", admissionDate: "2020-01-01", status: "Ativo", fixedDay: "Segunda-feira", coverageHistory: [] }];
          data.manualScale = { "emp-bia|2026-12-23": "F" };
          A.saveState();
        }
        window.__render = (ym) => window.EscalaModule.render(document.getElementById("escala"), ym);
        window.__render("2026-12");
      }, seed);
    };
    const note = () => page.evaluate(() => window.AppData.getScaleNote("Chez Pitu", "2026-12"));
    const mainValue = () => page.evaluate(() => document.getElementById("scaleNotesMain")?.value);

    await boot(true);
    const scaleBefore = await page.evaluate(() => JSON.stringify(window.AppData.getCompanyData("Chez Pitu").manualScale));
    assert(Boolean(await page.$("#scaleNotesMain")), "campo 'Observações da escala impressa' aparece na tela da escala");
    const below = await page.evaluate(() => {
      const grid = document.querySelector(".scale-card table");
      const notes = document.getElementById("scaleNotesMain");
      return Boolean(grid && notes && notes.getBoundingClientRect().top > grid.getBoundingClientRect().top);
    });
    assert(below, "campo fica abaixo da grade");

    const TEXT = "Troca de folga Bia dia 24.\nCobertura de Natal confirmada.";
    await page.type("#scaleNotesMain", TEXT);
    await page.evaluate(() => document.getElementById("scaleNotesMain").blur());
    assert(await note() === TEXT, "texto gravado ao sair do campo");
    assert(
      (await page.evaluate(() => JSON.stringify(window.AppData.getCompanyData("Chez Pitu").manualScale))) === scaleBefore,
      "marcações da escala intactas"
    );

    await page.click("#previewScalePrint");
    await wait(300);
    const preview = await page.evaluate(() => ({
      area: document.querySelector(".scale-print-observations textarea")?.value,
      print: document.querySelector(".scale-print-notes-print")?.textContent
    }));
    assert(preview.area === TEXT && preview.print === TEXT, "prévia mostra o mesmo texto (campo e folha)");

    await page.evaluate(() => {
      const ta = document.querySelector(".scale-print-observations textarea");
      ta.focus();
      ta.value += " Editado na prévia.";
      ta.dispatchEvent(new Event("input", { bubbles: true }));
      ta.blur();
    });
    const edited = TEXT + " Editado na prévia.";
    assert(await mainValue() === edited, "edição na prévia espelha no campo principal");
    assert(await note() === edited, "edição na prévia gravada");

    await page.evaluate(() => window.__render("2027-01"));
    assert(await mainValue() === "", "outro mês começa vazio");
    await page.evaluate(() => window.__render("2026-12"));
    assert(await mainValue() === edited, "voltando ao mês o texto reaparece");

    await page.evaluate(() => document.getElementById("printScale").click());
    await wait(900);
    const printed = await page.evaluate(() => window.__printed);
    assert(printed.length === 1 && printed[0] === edited, "folha impressa leva o texto no campo OBSERVAÇÕES");

    await page.evaluate(() => {
      const ta = document.getElementById("scaleNotesMain");
      ta.focus();
      ta.value = "Digitado e impresso direto";
      ta.dispatchEvent(new Event("input", { bubbles: true }));
    });
    await page.evaluate(() => document.getElementById("printScale").click());
    await wait(900);
    assert((await page.evaluate(() => window.__printed.at(-1))) === "Digitado e impresso direto", "texto em digitação entra na impressão");
    assert(await note() === "Digitado e impresso direto", "e fica gravado");

    assert(Boolean(await page.evaluate(() => window.__fits.at(-1)?.fits)), "texto curto cabe na caixa da folha");

    // Texto no limite (400 caracteres, com quebras de linha): aparece inteiro.
    const LONG = Array.from({ length: 5 }, (_, i) => `Linha ${i + 1}: troca de folga combinada, cobertura de férias e aviso à equipe da recepção.`)
      .join("\n").slice(0, 400);
    assert(await page.evaluate(() => Number(document.getElementById("scaleNotesMain").getAttribute("maxlength"))) === 400,
      "campo limitado a 400 caracteres");
    await page.evaluate((t) => {
      const ta = document.getElementById("scaleNotesMain");
      ta.focus();
      ta.value = t;
      ta.dispatchEvent(new Event("input", { bubbles: true }));
    }, LONG);
    assert((await page.evaluate(() => document.querySelector("[data-scale-notes-counter]")?.textContent)) === `${LONG.length}/400`,
      "contador de caracteres atualiza");
    await page.evaluate(() => document.getElementById("printScale").click());
    await wait(900);
    const fit = await page.evaluate(() => window.__fits.at(-1));
    assert(fit?.fits, `texto de 400 caracteres cabe inteiro na folha (fonte ${fit?.font})`);
    assert((await page.evaluate(() => window.__printed.at(-1))) === LONG, "texto longo impresso sem perda");

    await boot(false); // recarrega a página (mesmo perfil / localStorage)
    assert(await mainValue() === LONG, "texto continua após recarregar a página");
    assert(pageErrors.length === 0, `sem erros de JavaScript${pageErrors.length ? " — " + pageErrors[0] : ""}`);
  } finally {
    await browser.close();
    try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch (_) {}
    try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (_) {}
  }
}

console.log(`\nResultado: ${passed} ok, ${failed} falha(s)\n`);
process.exit(failed ? 1 : 0);

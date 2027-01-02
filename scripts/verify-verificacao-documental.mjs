/**
 * Verificação Documental (sub-aba de Processo Seletivo), no Chrome real.
 *
 * Usa o index.html VERDADEIRO sem Firebase (login simulado) e perfil
 * temporário: nenhum dado de produção é lido ou gravado e nenhum portal externo
 * é aberto.
 *
 * Uso: node scripts/verify-verificacao-documental.mjs [pasta-das-capturas]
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

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "rh-docver-"));
const htmlPath = path.join(tmp, "index.html");
const html = fs
  .readFileSync(path.join(root, "index.html"), "utf8")
  .replace(/<script src="https:\/\/www\.gstatic\.com[^"]*"><\/script>/g, "")
  .replace(/<script src="js\/auth\.js[^"]*"><\/script>/, `<script>
    window.__user = null;
    window.AppAuth = {
      getUser: () => window.__user,
      isLoggedIn: () => Boolean(window.__user),
      onLogin: (cb) => { window.__onLogin = cb; }
    };
    window.__login = (email) => { window.__user = email ? { email } : null; if (email) window.__onLogin(window.__user); };
  </script>`)
  .replace(/<head>/i, `<head><base href="${pathToFileURL(root).href}/">`);
fs.writeFileSync(htmlPath, html);

const browser = await puppeteer.launch({
  executablePath: chrome,
  headless: "new",
  userDataDir: path.join(tmp, "profile"),
  args: ["--no-sandbox", "--allow-file-access-from-files"]
});

const AUTHORIZED = "rh@chezpitu.com.br";

try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1500, height: 1000 });
  const pageErrors = [];
  page.on("pageerror", (err) => pageErrors.push(String(err)));
  await page.goto(pathToFileURL(htmlPath).href, { waitUntil: "load" });
  const $eval = (fn, ...args) => page.evaluate(fn, ...args);
  const settle = () => new Promise((resolve) => setTimeout(resolve, 250));
  const tabs = () => $eval(() => [...document.querySelectorAll("[data-processo-tab]")].map((b) => b.textContent.trim()).join("|"));

  console.log("[1] Acesso por login");
  await $eval(() => {
    document.getElementById("loginScreen").style.display = "none";
    document.querySelector(".app-shell").style.display = "";
    window.__login("outro@exemplo.com");
    document.querySelector('[data-module="processo-seletivo"]').click();
  });
  await settle();
  let s = await $eval(() => {
    let error = "";
    try { DocVerificationModule.saveLink("pf-cac", { name: "X", service: "Y", url: "https://www.gov.br/", active: true }); } catch (e) { error = e.message; }
    return { panel: document.getElementById("verificacao-documental").innerHTML, error, saved: Object.keys(AppData.getDocLinks()).length };
  });
  assert((await tabs()) === "Quadro de Vagas" && s.panel === "", "login não autorizado não vê a sub-aba nem o conteúdo");
  assert(/permissão/.test(s.error) && s.saved === 0, "login não autorizado não consegue alterar atalho");
  await $eval((email) => window.__login(email), AUTHORIZED.toUpperCase());
  await settle();
  assert((await tabs()) === "Quadro de Vagas|Verificação Documental", "login autorizado vê a sub-aba (troca de login sem recarregar)");

  console.log("[2] Atalhos");
  await $eval(() => document.querySelector('[data-processo-tab="verificacao-documental"]').click());
  s = await $eval(() => ({
    cats: [...document.querySelectorAll("#verificacao-documental .card > h2")].map((h) => h.textContent).join("|"),
    links: [...document.querySelectorAll(".doc-link-open")].map((a) => ({ href: a.getAttribute("href"), target: a.target, rel: a.rel, ref: a.referrerPolicy })),
    names: [...document.querySelectorAll(".doc-link-card h3")].map((h) => h.textContent).join("|"),
    vagasHidden: document.getElementById("quadro-vagas").hidden
  }));
  assert(s.cats === "Cadastro|Certidões|Autenticação|Orientações de uso" && s.vagasHidden, "atalhos por categoria + orientações");
  assert(s.names === "Receita Federal|Polícia Federal|Polícia Civil – RJ|TJRJ|TRF2|ITI – VALIDAR", "os 6 órgãos da especificação");
  assert(s.links.length === 6 && s.links.every((l) => l.target === "_blank" && /noopener/.test(l.rel) && /noreferrer/.test(l.rel) && l.ref === "no-referrer" && !/[?#]/.test(l.href)), "todos abrem em nova aba, sem parâmetros e sem informar a origem");
  if (process.argv[2]) await page.screenshot({ path: path.join(process.argv[2], "docver-desktop.png"), fullPage: true });

  console.log("[3] Endereços aceitos");
  s = await $eval(() => {
    const ok = (u) => { try { DocVerificationModule.validateUrl(u); return true; } catch { return false; } };
    return {
      good: ["https://www.gov.br/x", "https://validar.iti.gov.br/", "https://www3.tjrj.jus.br/a/b"].every(ok),
      bad: ["http://www.gov.br/", "https://google.com/", "https://gov.br.evil.com/", "https://evilgov.br/", "https://evil.com/www.gov.br", "javascript:alert(1)",
        "https://a:b@www.gov.br/", "https://www.gov.br:8443/", "https://www.gov.br/?cpf=1", "https://www.gov.br/#x", "https://www.gov.br/529.982.247-25", "https://www.gov.br/52998224725", "", "www.gov.br"].filter(ok)
    };
  });
  assert(s.good && s.bad.length === 0, `só HTTPS em .gov.br/.jus.br, sem parâmetros nem CPF ${s.bad.join(" ")}`);

  console.log("[4] Edição pelo administrador");
  const edit = (values) => $eval((v) => {
    document.querySelector('[data-doc-edit="pf-cac"]').click();
    const f = document.getElementById("docLinkForm");
    Object.entries(v).forEach(([k, val]) => { const el = f.elements.namedItem(k); if (k === "active") el.checked = val; else el.value = val; });
    f.requestSubmit();
    const box = document.querySelector(".doc-link-error");
    const out = { open: Boolean(box), error: box?.textContent || "" };
    document.querySelector("#docLinkPopup [data-close]")?.click();
    return out;
  }, values);
  s = await edit({ url: "https://site-falso.com/" });
  assert(s.open && /não autorizado/.test(s.error) && (await $eval(() => Object.keys(AppData.getDocLinks()).length)) === 0, "domínio não autorizado é recusado e nada é gravado");
  s = await edit({});
  assert(!s.open && (await $eval(() => Object.keys(AppData.getDocLinks()).length)) === 0, "salvar sem mudança não grava");
  const companiesBefore = await $eval(() => JSON.stringify(AppData.state.companies));
  await edit({ name: "PF <b>Teste</b>", url: "https://www.gov.br/pf/", active: false });
  s = await $eval(() => ({
    card: document.querySelector('[data-doc-link="pf-cac"]').textContent,
    html: document.querySelector('[data-doc-link="pf-cac"] h3').innerHTML,
    link: document.querySelector('[data-doc-link="pf-cac"] a'),
    rec: AppData.getDocLinks()["pf-cac"],
    audit: AppData.getAuditLog()[0],
    stored: JSON.stringify(AppData.readLocalStateSnapshot()?.docLinks || {})
  }));
  assert(/Desativado/.test(s.card) && !s.link && s.html.includes("&lt;b&gt;"), "atalho desativado não tem botão de acesso; texto escapado");
  assert(/rh@chezpitu/i.test(s.rec.updatedBy) && s.rec.updatedAt > 0 && s.audit.action === "atalho_verificacao_documental" && /Status: Ativo → Desativado/.test(s.audit.detail), "registra quem, quando e o que mudou");
  assert(s.stored.includes("www.gov.br/pf/"), "edição persiste no computador");
  assert((await $eval(() => JSON.stringify(AppData.state.companies))) === companiesBefore, "nenhum dado das empresas muda");

  console.log("[5] Sincronização");
  s = await $eval(() => {
    const clone = (v) => JSON.parse(JSON.stringify(v));
    const payload = clone(FirebaseSync.stateToFirebase(AppData.state));
    const back = FirebaseSync.firebaseToState(payload);
    const older = clone(back);
    older.docLinks["pf-cac"] = { ...older.docLinks["pf-cac"], name: "Antigo", updatedAt: 1 };
    const noNode = clone(payload);
    delete noNode.scaleCodeConfig;
    return {
      top: Object.keys(payload).includes("docLinks"),
      same: JSON.stringify(back.docLinks) === JSON.stringify(AppData.state.docLinks),
      clean: !("__docLinks" in back.scaleCodeConfig),
      a: AppData.mergeRemoteIntoLocal(older, back).docLinks["pf-cac"].name,
      b: AppData.mergeRemoteIntoLocal(back, older).docLinks["pf-cac"].name,
      c: AppData.mergeRemoteIntoLocal(back, FirebaseSync.firebaseToState(noNode)).docLinks["pf-cac"].name
    };
  });
  assert(!s.top && s.same && s.clean, "vai e volta do Firebase sem nó novo de topo");
  assert([s.a, s.b, s.c].every((n) => n === "PF <b>Teste</b>"), "entre computadores vale a edição mais recente; base sem o nó não apaga");
  s = await $eval(() => {
    AppData.state.docLinks["tjrj-certidao"] = { name: "TJRJ", service: "x", url: "https://site-falso.com/", active: true, updatedAt: 5 };
    App.renderCurrent();
    return document.querySelector('[data-doc-link="tjrj-certidao"] a').href;
  });
  assert(s === "https://www3.tjrj.jus.br/CJE/certidao/judicial/validar", "endereço inválido vindo da base é ignorado");

  console.log("[6] Celular e saída");
  await page.setViewport({ width: 390, height: 844 });
  await settle();
  s = await $eval(() => {
    const cards = [...document.querySelectorAll(".doc-link-card, .doc-link-open")].map((el) => el.getBoundingClientRect());
    return cards.length > 6 && cards.every((r) => r.left >= 0 && r.right <= window.innerWidth + 1);
  });
  assert(s, "no celular os atalhos cabem na largura da tela");
  if (process.argv[2]) {
    await $eval(() => document.querySelector("#verificacao-documental .func-page-intro").scrollIntoView());
    await page.screenshot({ path: path.join(process.argv[2], "docver-celular.png") });
  }
  await $eval(() => window.__login("outro@exemplo.com"));
  await settle();
  s = await $eval(() => ({ panel: document.getElementById("verificacao-documental").innerHTML, vagas: !document.getElementById("quadro-vagas").hidden }));
  assert((await tabs()) === "Quadro de Vagas" && s.panel === "" && s.vagas, "ao trocar para login sem acesso, a sub-aba some e volta ao Quadro de Vagas");
  assert(pageErrors.length === 0, `sem erro de JavaScript ${pageErrors.join(" | ")}`);
} finally {
  await browser.close();
  try { fs.rmSync(tmp, { recursive: true, force: true }); } catch { /* perfil ainda em uso */ }
}

console.log(`\nResultado: ${passed} OK, ${failed} falha(s)`);
process.exit(failed ? 1 : 0);

/**
 * Backup manual — botão "Backup" do cabeçalho (2026-11-30, pedido do usuário).
 *
 * Baixa um arquivo .json com a base COMPLETA do sistema (as duas empresas,
 * todos os módulos), lida direto do Firebase (`/sistemaRH`) — o mesmo
 * conteúdo de `firebase database:get /sistemaRH`, portanto serve para
 * conferência e restauração assistida. Sem conexão, usa a cópia local do
 * navegador e marca `origem: "local"` no arquivo.
 *
 * SOMENTE LEITURA: não grava nada no Firebase nem no localStorage.
 * Restauração nunca é automática (exige autorização — ver PROJECT_RULES.md).
 */
(function () {
  const ROOT = "sistemaRH";
  const FORMAT = "rh-chezpitu-backup/1";
  const FIREBASE_TIMEOUT_MS = 30000;
  const COMPANIES = ["Chez Pitu", "Pengold"];

  function pad(n) {
    return String(n).padStart(2, "0");
  }

  /** Nome do arquivo: backup-rh-chezpitu-AAAA-MM-DD-HHhMM.json (hora local). */
  function fileName(date = new Date()) {
    const d = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
    return `backup-rh-chezpitu-${d}-${pad(date.getHours())}h${pad(date.getMinutes())}.json`;
  }

  function count(value) {
    if (!value) return 0;
    return Array.isArray(value) ? value.filter(Boolean).length : Object.keys(value).length;
  }

  /** Contagens por empresa (para conferir o arquivo e o aviso da tela). */
  function summarize(data, origin) {
    const summary = {};
    COMPANIES.forEach((company) => {
      if (origin === "firebase") {
        summary[company] = {
          funcionarios: count(data?.funcionarios?.[company]),
          feriados: count(data?.feriados?.[company]),
          lancamentosEscala: count(data?.escalas?.[company])
        };
      } else {
        const block = data?.companies?.[company] || {};
        summary[company] = {
          funcionarios: count(block.employees),
          feriados: count(block.holidays),
          lancamentosEscala: count(block.manualScale)
        };
      }
    });
    return summary;
  }

  function withTimeout(promise, ms) {
    return Promise.race([
      promise,
      new Promise((_, reject) => setTimeout(() => reject(new Error("tempo esgotado")), ms))
    ]);
  }

  async function readFirebase() {
    const db = window.firebaseDB;
    if (!db || (typeof navigator !== "undefined" && navigator.onLine === false)) return null;
    const snapshot = await withTimeout(db.ref(ROOT).once("value"), FIREBASE_TIMEOUT_MS);
    const value = snapshot && typeof snapshot.val === "function" ? snapshot.val() : null;
    return value && typeof value === "object" ? value : null;
  }

  function readLocal() {
    const state = window.AppData?.state;
    return state ? JSON.parse(JSON.stringify(state)) : null;
  }

  /** Monta o backup (sem baixar). Retorna o objeto que vai para o arquivo. */
  async function buildBackup() {
    let origin = "firebase";
    let warning = "";
    let data = null;
    try {
      data = await readFirebase();
    } catch (error) {
      warning = `Firebase indisponível (${error?.message || error}).`;
    }
    if (!data) {
      origin = "local";
      data = readLocal();
      warning = warning || "Sem conexão com o Firebase.";
      warning += " Backup feito com a cópia local deste navegador.";
    }
    if (!data) throw new Error("Não há dados para o backup.");
    const version = window.AppData?.getSystemVersion?.() || {};
    return {
      formato: FORMAT,
      geradoEm: new Date().toISOString(),
      geradoPor: window.AppData?.currentUserEmail?.() || "",
      versaoSistema: version.version || "",
      origem: origin,
      raiz: origin === "firebase" ? `/${ROOT}` : "localStorage",
      aviso: origin === "firebase" ? "" : warning.trim(),
      resumo: summarize(data, origin),
      dados: data
    };
  }

  function describe(summary) {
    return COMPANIES.map((company) => {
      const s = summary[company] || {};
      return `${company}: ${s.funcionarios || 0} funcionários, ${s.feriados || 0} feriados`;
    }).join(" · ");
  }

  /** Gera e baixa o arquivo. Retorna { ok, fileName, origin } ou { ok:false, error }. */
  async function download(button) {
    const label = button ? button.textContent : "";
    if (button) {
      button.disabled = true;
      button.textContent = "Gerando…";
    }
    try {
      const backup = await buildBackup();
      const name = fileName();
      const content = JSON.stringify(backup);
      if (window.ImportUtils?.downloadBlob) {
        window.ImportUtils.downloadBlob(name, content, "application/json;charset=utf-8");
      }
      const where = backup.origem === "firebase" ? "base completa do Firebase" : "cópia LOCAL do navegador";
      window.App?.toast?.(
        `Backup baixado (${where}): ${name}. ${describe(backup.resumo)}. Guarde em local seguro — contém dados pessoais.`,
        backup.origem === "firebase" ? "success" : "warning",
        9000
      );
      return { ok: true, fileName: name, origin: backup.origem, backup };
    } catch (error) {
      const message = `Não foi possível gerar o backup: ${error?.message || error}`;
      window.App?.toast?.(message, "error", 8000);
      return { ok: false, error: message };
    } finally {
      if (button) {
        button.disabled = false;
        button.textContent = label;
      }
    }
  }

  function setup() {
    const button = document.getElementById("downloadBackup");
    if (!button || button.dataset.backupBound) return;
    button.dataset.backupBound = "1";
    button.addEventListener("click", () => download(button));
  }

  window.RhBackup = { buildBackup, download, fileName, summarize, FORMAT };

  if (typeof document !== "undefined" && document.addEventListener) {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", setup);
    else setup();
  }
})();

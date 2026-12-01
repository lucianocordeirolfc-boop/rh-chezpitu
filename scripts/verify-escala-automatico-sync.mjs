/**
 * Escala de Folga — "Automático" (remover lançamento manual) não pode voltar
 * na sincronização com o Firebase / outro computador.
 *
 * Caso real (2026-12-01): a FOLGA de 22/12/2026 do André Justo foi retirada
 * (dia de volta ao Automático) e salva; ao abrir o sistema a folga voltava.
 * Causa: a remoção apagava a chave E o carimbo (manualScaleMeta); o merge
 * (união) trazia de volta o lançamento antigo do Firebase/outro PC.
 * Correção: marca de exclusão (carimbo sem valor) + merge que respeita a
 * exclusão mais recente.
 *
 * Só fixtures em memória (vm) — nenhum dado de produção é lido ou gravado.
 *
 * Uso: node scripts/verify-escala-automatico-sync.mjs
 */
import vm from "node:vm";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
let passed = 0;
let failed = 0;
function assert(cond, msg) {
  if (cond) { passed += 1; console.log(`  ✓ ${msg}`); }
  else { failed += 1; console.error(`  ✗ FALHOU: ${msg}`); }
}

function load() {
  const store = new Map();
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
    AppAuth: { isLoggedIn: () => false }
  };
  ctx.window = ctx;
  const sandbox = vm.createContext(ctx);
  for (const file of ["js/import-utils.js", "js/data.js", "js/firebase-sync.js"]) {
    vm.runInContext(fs.readFileSync(path.join(root, file), "utf8"), sandbox, { filename: file });
  }
  return sandbox;
}

const CO = "Chez Pitu";
const EMP = "func-teste-andre";
const K22 = `${EMP}|2026-12-22`;
const K28 = `${EMP}|2026-12-28`;
const T_OLD = 1795983122188; // 29/11/2026 — FOLGA antiga no Firebase
const clone = (v) => JSON.parse(JSON.stringify(v));
const stateWith = (manualScale, manualScaleMeta) => ({
  companies: {
    [CO]: {
      companyInfo: { legalName: CO },
      employees: [{ id: EMP, name: "ANDRE TESTE", status: "Ativo", admissionDate: "2025-10-17", fixedDay: "Segunda-feira", department: "MANUTENÇÃO" }],
      manualScale,
      manualScaleMeta
    }
  }
});
const getCo = (s) => s.companies?.[CO] || {};

console.log("\n=== TESTE: Escala — Automático não volta na sincronização ===\n");

// ── 1. Caso André: retirar a FOLGA de 22/12 e abrir de novo ────────────────────
console.log("[1] Retirar FOLGA (Automático) + abertura com o Firebase antigo");
{
  const { AppData } = load();
  const remote = stateWith({ [K22]: "FOLGA" }, { [K22]: T_OLD });
  AppData.setRemoteState(clone(remote));
  const out = AppData.applyManualScaleBatch(
    [
      { employeeId: EMP, date: "2026-12-22", code: "__AUTO__" },
      { employeeId: EMP, date: "2026-12-28", code: "FOLGA" }
    ],
    CO
  );
  const local = clone(AppData.state);
  assert(out.applied === 2, "Salvar aplicou as 2 alterações");
  assert(!(K22 in getCo(local).manualScale), "22/12 sem lançamento manual após salvar");
  assert(Number(getCo(local).manualScaleMeta[K22]) > T_OLD, "22/12 guarda a marca de exclusão (carimbo mais novo)");

  // Abertura: Firebase ainda com a FOLGA antiga (envio não chegou / outro PC devolveu).
  const merged = AppData.mergeRemoteIntoLocal(clone(local), clone(remote));
  assert(!(K22 in getCo(merged).manualScale), "Abertura: FOLGA de 22/12 NÃO volta");
  assert(getCo(merged).manualScale[K28] === "FOLGA", "Abertura: FOLGA de 28/12 mantida");
  assert(Number(getCo(merged).manualScaleMeta[K22]) > T_OLD, "Marca de exclusão preservada no merge");

  // Outro computador ainda com a FOLGA antiga recebe a exclusão.
  const otherPc = AppData.mergeRemoteIntoLocal(clone(remote), clone(merged));
  assert(!(K22 in getCo(otherPc).manualScale), "Outro PC: exclusão vence a FOLGA antiga");
  assert(getCo(otherPc).manualScale[K28] === "FOLGA", "Outro PC: recebe a FOLGA de 28/12");
}

// ── 2. Lançamento posterior à exclusão vence a marca ──────────────────────────
console.log("\n[2] Lançar de novo depois da exclusão");
{
  const { AppData } = load();
  const tDel = T_OLD + 1000;
  const local = stateWith({}, { [K22]: tDel });
  const remote = stateWith({ [K22]: "TM" }, { [K22]: tDel + 5000 });
  const m = AppData.mergeRemoteIntoLocal(clone(local), clone(remote));
  assert(getCo(m).manualScale[K22] === "TM", "Lançamento remoto mais novo que a exclusão prevalece");
  const m2 = AppData.mergeRemoteIntoLocal(clone(remote), clone(local));
  assert(getCo(m2).manualScale[K22] === "TM", "…também quando a marca vem do outro lado");

  AppData.setRemoteState(clone(local));
  AppData.applyManualScaleBatch([{ employeeId: EMP, date: "2026-12-22", code: "FOLGA" }], CO);
  assert(getCo(AppData.state).manualScale[K22] === "FOLGA", "Relançar no mesmo PC grava o valor");
  assert(Number(getCo(AppData.state).manualScaleMeta[K22]) >= tDel, "Carimbo do relançamento ≥ marca");
}

// ── 3. Dados legados e empates (sem regressão) ───────────────────────────────
console.log("\n[3] Legado / empate / sem marca");
{
  const { AppData } = load();
  // Valor legado sem carimbo × exclusão com carimbo → exclusão (ação do usuário) vence.
  const m = AppData.mergeRemoteIntoLocal(clone(stateWith({ [K22]: "FOLGA" }, {})), clone(stateWith({}, { [K22]: T_OLD })));
  assert(!(K22 in getCo(m).manualScale), "Valor legado sem carimbo cede à exclusão carimbada");
  // Empate: mantém o local (regra antiga).
  const tie = AppData.mergeRemoteIntoLocal(clone(stateWith({ [K22]: "FOLGA" }, { [K22]: T_OLD })), clone(stateWith({}, { [K22]: T_OLD })));
  assert(getCo(tie).manualScale[K22] === "FOLGA", "Empate de carimbo mantém o local");
  // Sem nenhuma marca: união continua (lançamento só de um lado propaga).
  const u = AppData.mergeRemoteIntoLocal(clone(stateWith({}, {})), clone(stateWith({ [K22]: "FOLGA" }, { [K22]: T_OLD })));
  assert(getCo(u).manualScale[K22] === "FOLGA", "Sem marca de exclusão: lançamento remoto propaga (união)");
  // Valores newer-wins inalterados.
  const nw = AppData.mergeRemoteIntoLocal(clone(stateWith({ [K22]: "FOLGA" }, { [K22]: 100 })), clone(stateWith({ [K22]: "TM" }, { [K22]: 200 })));
  assert(getCo(nw).manualScale[K22] === "TM", "Chave nos dois lados: newer-wins inalterado");
}

// ── 4. Só a ação "Automático" deixa marca ─────────────────────────────────────
console.log("\n[4] CO sem feriado não vira exclusão propagada");
{
  const { AppData } = load();
  AppData.setRemoteState(clone(stateWith({ [K22]: "FOLGA" }, { [K22]: T_OLD })));
  AppData.applyManualScaleBatch([{ employeeId: EMP, date: "2026-12-22", code: "CO" }], CO);
  const co = getCo(AppData.state);
  assert(!(K22 in co.manualScaleMeta), "CO sem feriado: sem marca de exclusão (comportamento anterior)");
}

// ── 5. VT não muda (merge sem marca) ──────────────────────────────────────────
console.log("\n[5] Vale-transporte: merge sem marca de exclusão (inalterado)");
{
  const { AppData } = load();
  const local = { companies: { [CO]: { companyInfo: { legalName: CO } } }, valeTransporte: { deductionDays: { [CO]: {} }, deductionDaysMeta: { [CO]: { [`${EMP}|2026-12`]: 9e12 } } } };
  const remote = { companies: { [CO]: { companyInfo: { legalName: CO } } }, valeTransporte: { deductionDays: { [CO]: { [`${EMP}|2026-12`]: 2 } }, deductionDaysMeta: { [CO]: { [`${EMP}|2026-12`]: 1 } } } };
  const m = AppData.mergeRemoteIntoLocal(local, remote);
  assert(m.valeTransporte.deductionDays[CO][`${EMP}|2026-12`] === 2, "VT: desconto remoto continua propagando (sem semântica nova)");
}

// ── 6. Ida e volta pelo Firebase preserva a marca ─────────────────────────────
console.log("\n[6] Firebase: envio e leitura preservam a marca");
{
  const { AppData, FirebaseSync } = load();
  AppData.setRemoteState(clone(stateWith({ [K22]: "FOLGA" }, { [K22]: T_OLD })));
  AppData.applyManualScaleBatch([{ employeeId: EMP, date: "2026-12-22", code: "__AUTO__" }], CO);
  const payload = FirebaseSync.stateToFirebase(AppData.state);
  assert(!(K22 in payload.escalas[CO]), "Envio: escalas sem a FOLGA de 22/12");
  assert(Number(payload.escalasMeta[CO][K22]) > T_OLD, "Envio: escalasMeta leva a marca (número válido)");
  const back = FirebaseSync.firebaseToState(clone(payload));
  assert(Number(getCo(back).manualScaleMeta[K22]) > T_OLD, "Leitura: marca volta do Firebase");
  const m = AppData.mergeRemoteIntoLocal(clone(stateWith({ [K22]: "FOLGA" }, { [K22]: T_OLD })), back);
  assert(!(K22 in getCo(m).manualScale), "PC antigo ao ler o Firebase: FOLGA removida");
}

console.log(`\n${passed} passou(aram), ${failed} falhou(aram)\n`);
process.exit(failed ? 1 : 0);

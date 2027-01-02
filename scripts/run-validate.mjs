/**
 * Runner das suítes de validação do projeto (`npm run validate`).
 *
 * Motivo: a cadeia anterior era `node a.mjs && node b.mjs && ...`. Bastava a
 * PRIMEIRA suíte falhar para todas as seguintes nem chegarem a rodar — o que
 * escondia o estado real do projeto (uma fixture vencida em
 * run-functional-validation.mjs mascarou as outras quatro suítes por dias).
 *
 * Aqui TODAS as suítes rodam sempre, cada uma em seu processo, com a saída
 * completa preservada. No fim é impresso um resumo e o código de saída é 1 se
 * qualquer suíte falhou — o portão de qualidade continua valendo.
 *
 * Uso:
 *   node scripts/run-validate.mjs              → roda todas as suítes
 *   node scripts/run-validate.mjs feriado vt   → roda só as que casam com os termos
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

/**
 * Suítes na ordem de execução. `name` é o rótulo do resumo.
 * Ao criar um novo `scripts/verify-*.mjs`, acrescente-o aqui — fora desta lista
 * o script apodrece sem ninguém notar (foi o que aconteceu com
 * verify-tombstones-sync.mjs, quebrado por uma regra nova por várias semanas).
 */
const SUITES = [
  { name: "Validação funcional (regras de negócio)", script: "scripts/run-functional-validation.mjs" },
  { name: "Recuperação offline", script: "scripts/test-offline-recovery.mjs" },
  { name: "Deduplicação de feriados", script: "scripts/test-holiday-deduplication.mjs" },
  { name: "Quota de armazenamento", script: "scripts/test-storage-quota.mjs" },
  { name: "Feriados — lista completa/editar/excluir", script: "scripts/verify-feriados-todos-anos.mjs" },
  { name: "Feriados — valer para as duas empresas", script: "scripts/verify-feriados-empresas.mjs" },
  { name: "Escala — regra 5x2 (EC 141/2026)", script: "scripts/verify-escala-5x2.mjs" },
  { name: "Escala — folga no 6º dia (só alerta)", script: "scripts/verify-folga-sexto-dia.mjs" },
  { name: "Escala — Termo Aditivo CCT 2026/2027 (cl. 6ª e 7ª)", script: "scripts/verify-termo-aditivo-folgas.mjs" },
  { name: "Escala — código HO (Home Office, sem VT)", script: "scripts/verify-home-office.mjs" },
  { name: "Contador — folga trabalhada (FT) da Escala (navegador)", script: "scripts/verify-contador-folga-trabalhada.mjs" },
  { name: "Escala — Folgas no mês X de 9 (navegador)", script: "scripts/verify-escala-folgas-mes.mjs" },
  { name: "Escala — linha das datas sempre visível (navegador)", script: "scripts/verify-escala-cabecalho-fixo.mjs" },
  { name: "Escala — Editar/Salvar com 5x2 (navegador)", script: "scripts/verify-escala-editar-salvar.mjs" },
  { name: "Escala — 2ª folga semanal (5x2)", script: "scripts/verify-segunda-folga.mjs" },
  { name: "Escala — domingo de folga tira a folga mais próxima", script: "scripts/verify-domingo-tira-folga-proxima.mjs" },
  { name: "Escala — domingo adicional só com Domingos alternados", script: "scripts/verify-domingo-extra-sem-alternado.mjs" },
  { name: "Feriados — compensado é imutável", script: "scripts/verify-feriado-compensado-imutavel.mjs" },
  { name: "Backup manual (botão Backup)", script: "scripts/verify-backup.mjs" },
  { name: "Cadastro — Sugerir 2ª folga (navegador)", script: "scripts/verify-segunda-folga-ui.mjs" },
  { name: "Cadastro — folga alterada não é retroativa", script: "scripts/verify-folga-sem-retroativo.mjs" },
  { name: "Cadastro — Alterar horários, sem retroativo (navegador)", script: "scripts/verify-horarios-sem-retroativo.mjs" },
  { name: "Cadastro — CPF repetido só com nova admissão (navegador)", script: "scripts/verify-cpf-repetido.mjs" },
  { name: "Cadastro — 2ª folga fixa (2 folgas por semana)", script: "scripts/verify-segunda-folga-fixa.mjs" },
  { name: "Escala — cobertura obrigatória e domingos alternados", script: "scripts/verify-cobertura-domingos.mjs" },
  { name: "Escala/Cadastro — cobertura e domingos (navegador)", script: "scripts/verify-cobertura-domingos-ui.mjs" },
  { name: "Escala — compensação de feriado sem CO (alerta)", script: "scripts/verify-compensacao-sem-co.mjs" },
  { name: "Escala — CO com feriado que ainda não aconteceu (aviso)", script: "scripts/verify-co-feriado-futuro.mjs" },
  { name: "Feriados — exclusão definitiva", script: "scripts/verify-exclusao-feriado-definitiva.mjs" },
  { name: "Feriados — vínculos retroativos", script: "scripts/verify-feriados-retroativos.mjs" },
  { name: "Feriados — auto-vínculo não nasce Vencido", script: "scripts/verify-auto-vinculo-vencido-guard.mjs" },
  { name: "Feriados — auto-vínculo dos feriados futuros", script: "scripts/verify-feriados-futuros-autovinculo.mjs" },
  { name: "Feriados — operador e data de cada lançamento", script: "scripts/verify-feriados-operador.mjs" },
  { name: "Vínculo manual de funcionário", script: "scripts/verify-vinculo-manual.mjs" },
  { name: "Feriados — data de compensação única", script: "scripts/verify-compensacao-unica.mjs" },
  { name: "Feriados — data única também na sincronização", script: "scripts/verify-compensacao-merge.mjs" },
  { name: "Vínculo — tombstone de exclusão", script: "scripts/verify-vinculo-tombstone.mjs" },
  { name: "Lixeira — nada some do sistema", script: "scripts/verify-lixeira.mjs" },
  { name: "Feriados — alerta 'Escala indica folga'", script: "scripts/verify-feriados-escala-folga.mjs" },
  { name: "Tombstones em todos os módulos", script: "scripts/verify-tombstones-sync.mjs" },
  { name: "Sincronização newer-wins", script: "scripts/verify-sync-newer-wins.mjs" },
  { name: "Escala — Automático não volta na sincronização", script: "scripts/verify-escala-automatico-sync.mjs" },
  { name: "Sincronização — chaves, payload e relógio", script: "scripts/verify-sync-chaves.mjs" },
  { name: "Exclusão de funcionário em 24h", script: "scripts/verify-exclusao-24h.mjs" },
  { name: "Funcionário inativo na escala", script: "scripts/verify-inativo-escala.mjs" },
  { name: "Inativos — visibilidade e data de desligamento", script: "scripts/verify-inativos-visibilidade.mjs" },
  { name: "Inativos — seletor no navegador", script: "scripts/verify-inativos-picker-ui.mjs" },
  { name: "Cadastro — Cargo em lista suspensa", script: "scripts/verify-cargo-lista-suspensa.mjs" },
  { name: "Cadastro — Exportar Excel", script: "scripts/verify-exportar-excel.mjs" },
  { name: "Cargos e Salários — regras, padronização e sync", script: "scripts/verify-cargos-salarios.mjs" },
  { name: "Quadro de Vagas — vagas, R&S, admissões e painel", script: "scripts/verify-quadro-vagas.mjs" },
  { name: "Cargos/Vagas/Cadastro — telas (navegador)", script: "scripts/verify-cargos-vagas-ui.mjs" },
  { name: "Processo Seletivo — sub-aba Quadro de Vagas (navegador)", script: "scripts/verify-processo-seletivo.mjs" },
  { name: "Verificação Documental — acesso, atalhos e sync (navegador)", script: "scripts/verify-verificacao-documental.mjs" },
  { name: "Login — só quem tem acesso ao RH (navegador)", script: "scripts/verify-acesso-rh.mjs" },
  { name: "Acessos — abas liberadas por login (navegador)", script: "scripts/verify-acesso-abas.mjs" },
  { name: "Cargos/Vagas — relatórios PDF", script: "scripts/verify-rh-reports.mjs" },
  { name: "Contador — sincronização", script: "scripts/verify-contador-sync.mjs" },
  { name: "Contador — pop-up + Lançamento", script: "scripts/verify-contador-lancamento-popup.mjs" },
  { name: "Contador — Líquidos dos Contracheques (navegador + sync)", script: "scripts/verify-contador-liquidos.mjs" },
  { name: "Vale-transporte — Imprimir relação + Líquidos centralizados (navegador)", script: "scripts/verify-vt-relacao.mjs" },
  { name: "Auditoria de status", script: "scripts/verify-auditoria-status.mjs" },
  { name: "Impressão da escala", script: "scripts/verify-print-escala.mjs" },
  { name: "Escala — observações da impressão", script: "scripts/verify-escala-observacoes.mjs" },
  { name: "Impressão da escala — cores da tela", script: "scripts/verify-print-escala-cores.mjs" },
  { name: "Feriados — relatório Imprimir / PDF", script: "scripts/verify-feriados-pdf.mjs" }
];

/**
 * Guarda contra apodrecimento: avisa se existe um scripts/verify-*.mjs que
 * ninguém cadastrou em SUITES (não reprova a validação, só alerta).
 */
function warnAboutOrphanSuites() {
  const known = new Set(SUITES.map((suite) => path.basename(suite.script)));
  const orphans = fs
    .readdirSync(path.join(root, "scripts"))
    .filter((file) => /^verify-.*\.mjs$/.test(file) && !known.has(file));
  if (!orphans.length) return;
  console.warn(
    `\n⚠ Suíte(s) fora do npm run validate (adicione em SUITES de scripts/run-validate.mjs):`
  );
  orphans.forEach((file) => console.warn(`   - scripts/${file}`));
}

const filters = process.argv.slice(2).map((term) => term.toLocaleLowerCase("pt-BR"));
const selected = filters.length
  ? SUITES.filter((suite) =>
      filters.some(
        (term) =>
          suite.name.toLocaleLowerCase("pt-BR").includes(term) ||
          suite.script.toLocaleLowerCase("pt-BR").includes(term)
      )
    )
  : SUITES;

if (!selected.length) {
  console.error(`Nenhuma suíte casa com: ${filters.join(", ")}`);
  console.error(`Disponíveis:\n${SUITES.map((suite) => `  - ${suite.script}`).join("\n")}`);
  process.exit(1);
}

const results = [];

for (const suite of selected) {
  console.log(`\n${"═".repeat(70)}`);
  console.log(`▶ ${suite.name}  (${suite.script})`);
  console.log("═".repeat(70));

  const startedAt = Date.now();
  const run = spawnSync(process.execPath, [path.join(root, suite.script)], {
    cwd: root,
    stdio: "inherit"
  });
  const seconds = ((Date.now() - startedAt) / 1000).toFixed(1);

  // Falha de processo (crash/sinal) também conta como suíte reprovada.
  const code = run.status === null ? 1 : run.status;
  results.push({ ...suite, code, seconds, signal: run.signal || "" });
}

const failed = results.filter((result) => result.code !== 0);

console.log(`\n${"═".repeat(70)}`);
console.log("RESUMO DA VALIDAÇÃO");
console.log("═".repeat(70));
results.forEach((result) => {
  const mark = result.code === 0 ? "✓" : "✗";
  const extra = result.code === 0 ? "" : ` — saiu com ${result.signal || `código ${result.code}`}`;
  console.log(`  ${mark} ${result.name} (${result.seconds}s)${extra}`);
  if (result.code !== 0) console.log(`      ${result.script}`);
});

console.log(
  `\n${results.length} suíte(s): ${results.length - failed.length} aprovada(s), ${failed.length} com falha.`
);

if (!filters.length) warnAboutOrphanSuites();

if (failed.length) {
  console.error("\nValidação REPROVADA. Rode a suíte isolada para ver o detalhe:");
  failed.forEach((result) => console.error(`  node ${result.script}`));
  process.exit(1);
}

console.log("\nValidação APROVADA — todas as suítes passaram.\n");

# ESTADO DO PROJETO — RH Chez Pitu

> Arquivo vivo de continuidade. Atualizado ao final de cada tarefa relevante
> (ver `/atualizar-estado`). Fonte de verdade rápida para retomar o trabalho
> após perda de contexto. **Não** substitui `PROJECT_STATUS.md`,
> `PROJECT_HISTORY.md` nem `ARCHITECTURE.md` — complementa e aponta para eles.

## Identificação

- **Projeto:** RH Chez Pitu — Sistema de Gestão de Pessoal (SPA web)
- **Versão atual:** `20270102.04` (exibida como `v2027.01.02.04`) — fonte: `js/version.js`
- **Branch atual:** `main` — sincronizado com `origin/main`
- **Último commit de código:** `0402b1b` — retira a sub-aba Verificação Documental (+ carimbo) — `20270102.04` publicada em 2027-01-02, aguardando aprovação. Antes: `c49b07a` — feat(acessos): abas do RH por login (+ carimbo) — `20270102.03` publicada em 2027-01-02, aguardando aprovação. Antes: `498b75f` — feat(seguranca): verificação documental, acesso por perfil e sessão segura (+ carimbo) — `20270102.02` publicada em 2027-01-02, aguardando aprovação. Antes: `e8dbd71` — feat(processo-seletivo): aba com Quadro de Vagas como sub-aba (+ carimbo) — `20270102.01` publicada em 2027-01-02, aguardando aprovação do usuário. Antes: `c946029` — feat(escala): domingos alternados não perde folga (+ carimbo) — `20261230.03` publicada e aprovada pelo usuário em 2026-12-30. Antes: `abda40b` — fix(escala): semana de domingo a sábado (+ carimbo) — `20261230.02` publicada e aprovada pelo usuário em 2026-12-30. Antes: `85d8ba1` — feat(escala): domingo de folga tira a folga mais próxima (+ carimbo) — `20261230.01` publicada e aprovada pelo usuário em 2026-12-30. Antes: `6b8506a` — feat(cadastro): CPF repetido só com nova admissão (+ carimbo) — `20261229.01` publicada e aprovada pelo usuário em 2026-12-29. Antes: `8ebac54` — feat(cadastro): Alterar horários em lote (+ carimbo) — `20261228.01` publicada e aprovada pelo usuário em 2026-12-28. Antes: `140e49a` — feat(escala): código HO (Home Office)
  (+ carimbo) — `20261218.01` publicada e aprovada pelo usuário em 2026-12-18. Antes: `9064193` — feat(escala): contador "Folgas: X de 9"
  na linha do funcionário (+ carimbo) — **`20261201.03` em produção, aprovada pelo
  usuário em 2026-12-01**. Antes: `058b0d2` — feat(contador): folga trabalhada (FT)
  no Informações Contador + FP renomeado para FT (+ carimbo) — **`20261201.02`
  em produção, aprovada pelo usuário em 2026-12-01**. Antes: `acc5c91` — feat(escala): Termo Aditivo CCT
  2026/2027 (cl. 6ª e 7ª) — folgas no mês (9/8), 6 dias seguidos, código FP
  (+ carimbo) — **`20261201.01` aprovada em 2026-12-01**. Antes:
  `b3687db` — fix(feriados): data única de
  compensação também na sincronização (+ carimbo). Antes: `c268174` (`.08`,
  operador e data da compensação). `.07` (`c7f19a2`, hotfix
  abertura lenta) e `.06` (`31ef4de`, feriados futuros) **aprovadas** em 2026-11-30.
- **Status geral:** 🟢 EM PRODUÇÃO — `20261130.06` (feriados futuros: vínculos
  pelo padrão do cadastro; quem folga no dia fica fora — opção a do usuário)
  publicada em 2026-11-30 e aprovada. Em produção: `20261130.09` (data única de
  compensação na sincronização + aviso de repetidas) e `.08` (operador e data
  da compensação), **aprovadas pelo usuário em 2026-11-30**. Evania corrigida (autorizado).
  Pendente de decisão do usuário: 17 datas de compensação repetidas (aviso no
  Controle de Feriados; lista em PROJECT_HISTORY 2026-11-30 (14)). `20261130.05` e `.04`
  aprovadas em 2026-11-30. Claudiana 21–27/12: usuário vai lançar folga; alerta
  5x2 mantido. Pendente de decisão: Trabalhador 2027 da Chez Pitu sem vínculo
  (tombstones do duplicado "01 de Maio - Trabalho - 2027").
  `20261130.03` **aprovada pelo usuário em
  2026-11-30** (`.01` e `.02` também aprovadas). Backup automático do Firebase NÃO será
  ativado (decisão do usuário) — só o botão.
  Dado corrigido com autorização: Fernando CO 23/08 → Trabalhador. Pendente:
  datas de compensação da Raquel (perdidas em 07/08), se o usuário as obtiver.
  Anteriores `.05`–`.07` aprovadas em 2026-11-29. Pendente: decidir
  compensações da Cinthia (Pengold) em dias de férias (01/07 e 03/07). Pendente do usuário: configurar Jéssica (Folga fixa Sábado + 2ª folga fixa Domingo) no Cadastro.

## ▶ 2027-01-02 (6) — `20270102.04` em produção — aguardando aprovação: Verificação Documental retirada

- Retirada a pedido, por ora; recuperar do commit `c49b07a`. Ver PROJECT_HISTORY 2027-01-02 (6).

## ▶ 2027-01-02 (5) — `20270102.03` em produção — aguardando aprovação: tela Acessos

- Administrador define as abas do RH por login (`js/access.js`, `js/acessos.js`, nó `sistemaRHAcesso`). Pendente: conferir com login real. Limite: esconde telas, não separa dados. Ver PROJECT_HISTORY 2027-01-02 (5).

## ▶ 2027-01-02 (2–4) — `20270102.02` em produção — aguardando aprovação: Verificação Documental + segurança

- Regras do banco por perfil (fonte: `projetos/chezpitu-firebase`), login só com acesso ao RH, senha a cada 90 dias, saída por inatividade (30 min) e limpeza ao sair. Pendente: conferir com login real; functions + migração no projeto central. Ver PROJECT_HISTORY 2027-01-02 (2) a (4).

## ▶ 2027-01-02 (1) — `20270102.01` em produção — aguardando aprovação: aba Processo Seletivo

- Quadro de Vagas virou sub-aba de Processo Seletivo (`js/processo-seletivo.js`, só navegação). Teste `verify-processo-seletivo.mjs` (8). Ver PROJECT_HISTORY 2027-01-02 (1).

## ▶ 2026-12-30 (5) — `20261230.03` em produção — **aprovada pelo usuário em 2026-12-30**: Domingos alternados não perde folga

- `losesFolgaToSunday` ignora quem tem o regime vigente no domingo. Só Rosana e Nayra mudam. Commit `c946029` (+ carimbo), deploy e push. Ver PROJECT_HISTORY 2026-12-30 (5).

## ▶ 2026-12-30 (3) — `20261230.02` em produção — **aprovada pelo usuário em 2026-12-30**: semana de domingo a sábado

- Corrige a `20261230.01`: domingo de folga tira a primeira folga depois dele; 5x2 semanal dom→sáb. Commit `abda40b` (+ carimbo), deploy e push. Usuário ajusta à mão janeiro (dias seguidos e folgas abaixo de 9). Ver PROJECT_HISTORY 2026-12-30 (3).

## ▶ 2026-12-30 (1) — `20261230.01` em produção — **aprovada pelo usuário em 2026-12-30**: domingo de folga tira a folga mais próxima

- `losesFolgaToSunday` em js/data.js, a partir de 04/01/2027. Commit `85d8ba1` (+ carimbo), deploy e push. Teste `verify-domingo-tira-folga-proxima.mjs` (19). Ver PROJECT_HISTORY 2026-12-30 (1).

## ▶ 2026-12-29 (2) — `20261229.01` em produção — aprovada: CPF repetido

- CPF já cadastrado exige nova admissão confirmada (`newAdmission`), registro novo. Teste `verify-cpf-repetido.mjs` (26). Dayanna (Pengold) unificada na base, com autorização. Folgas de janeiro e feriados dela conferidos pelo usuário; sem pendências. Ver PROJECT_HISTORY 2026-12-29.

## ▶ 2026-12-28 (1) — `20261228.01` em produção — **aprovada pelo usuário em 2026-12-28**: Alterar horários

- `shiftHistory` [{shift, from}] em js/data.js; botão Alterar horários no Cadastro; Escala mostra o horário do mês. Teste `verify-horarios-sem-retroativo.mjs` (28). O usuário aplica a troca de 1h pela tela, nas duas empresas, após Ctrl+F5 em todos os PCs. Ver PROJECT_HISTORY 2026-12-28 (1).

## ▶ 2026-12-07 (1) — `20261207.01` em produção — **aprovada pelo usuário em 2026-12-07**: salário da função na vaga

- Commit `a5b33a1` (+ carimbo), deploy e push. Quadro de Vagas: formulário mostra salário/gratificação/insalubridade/remuneração da função (somente leitura, nada gravado na vaga); cartão com salário ao lado do CBO; Relatório PDF com salário e remuneração. Teste `verify-cargos-vagas-ui.mjs` (108). Ver PROJECT_HISTORY 2026-12-07 (1).

## ▶ 2026-12-06 (5) — `20261206.03` em produção — **aprovada pelo usuário em 2026-12-06**: aviso de compensação antes do feriado

- Commit `2564e45` (+ carimbo), deploy e push. `AppData.compensationBeforeHolidayWarning` (fonte única) usado no seletor do CO (js/escala.js, `#coPickerWarning`) e no Controle de Feriados (`setCompensationDate`). Só aviso. Teste `verify-co-feriado-futuro.mjs` (22). Ver PROJECT_HISTORY 2026-12-06 (5).

## ▶ 2026-12-06 (3) — `20261206.02` em produção — **aprovada pelo usuário em 2026-12-06**: seletor de mês sem corte

- Commit `4def654` (+ carimbo), deploy e push. css/style.css: `.contador-period select { width: auto; flex: none; }` ("Novembro 13" aparecia "Novembr"). Ver PROJECT_HISTORY 2026-12-06 (3).

## ▶ 2026-12-06 (2) — teste da impressão da Escala estável + CO da Mariana corrigido (produção, autorizado)

- `verify-print-escala-cores.mjs` espera o `window.print()` (fim do intermitente). Mariana (Pengold): Búzios 2026 → 09/12 (CO na escala); CO 03/12 religado a Finados 2026; Finados 2027 voltou a Pendente. Ver PROJECT_HISTORY 2026-12-06 (2).

## ▶ 2026-12-06 — `20261206.01` em produção — **aprovada pelo usuário em 2026-12-06**: Líquidos com 13º salário

- Commit `7a05097` (+ carimbo), deploy e push. js/contador.js: períodos `aaaa-13-1` ("Novembro 13", 1ª parcela) e `aaaa-13-2` ("Dezembro 13", 2ª) a partir de 2026, só na sub-aba Líquidos. Teste `verify-contador-liquidos.mjs` (63). Ver PROJECT_HISTORY 2026-12-06.

## ▶ 2026-12-04 — `20261204.04` em produção — **aprovada pelo usuário em 2026-12-04**: nome da empresa maior (Líquidos e Relação de VT)

- Commit `4a7ac6b` (+ carimbo), deploy e push. print.css: `.resumo-print-company` 13pt negrito só nas áreas retrato. Ver PROJECT_HISTORY 2026-12-04 (7).

## ▶ 2026-12-04 — `20261204.03` em produção — **aprovada pelo usuário em 2026-12-04**: Vale-transporte — Imprimir relação + Líquidos centralizados

- Commit `77892c1` (+ carimbo), deploy e push. `relacaoPrintHTML` em js/vale-transporte.js; `ContadorModule.printArea`; print.css: html/body 190mm no retrato do Contador + bloco `fit-content; margin: 0 auto`. Teste `verify-vt-relacao.mjs`. Ver PROJECT_HISTORY 2026-12-04 (6).

## 🏁 Sessão 2026-12-04 (2ª) encerrada (após a `20261204.04`)

- Concluído e aprovado: `20261204.03` (Vale-transporte: Imprimir relação; Líquidos centralizados na A4) e `.04` (nome da empresa 13pt nas duas impressões).
- Pendente do usuário (sessões anteriores): Mariana 18/12 (opcional); folgas do termo jan/mar 2027; Claudiana, Rosana 20–27/12, coberturas dez/2026.
- Próximos passos sugeridos: exportar Excel (relação de VT e Líquidos); "copiar do mês anterior" nos Líquidos; coluna "Desconto planilha (R$)" na relação de VT; campo "Termo de Concordância assinado em" no cadastro.

## 🏁 Sessão 2026-12-04 encerrada (após a `20261204.02`)

- Concluído e aprovado: `20261204.01` (Contador: sub-aba Líquidos dos Contracheques — só admitidos até o mês, total, PDF A4 retrato) e `.02` (tabela compacta na tela e no PDF).
- Pendente do usuário (sessões anteriores): Mariana 18/12 (opcional); folgas do termo jan/mar 2027; Claudiana, Rosana 20–27/12, coberturas dez/2026.
- Próximos passos sugeridos: Líquidos — exportar Excel, "copiar do mês anterior", conferência com Cargos e Salários; campo "Termo de Concordância assinado em" no cadastro.

## 🏁 Sessão 2026-12-01 (4ª) encerrada (após a `20261201.09`)

- Concluído e aprovado: `.07` (fases do processo seletivo), `.08` (impressão: nome maior/folha mais alta), `.09` (tipo Fixo/Temporário na vaga).
- Pendente do usuário: Mariana 18/12 (opcional); folgas do termo jan/mar 2027; Claudiana, Rosana 20–27/12, coberturas dez/2026.
- Próximo passo sugerido: campo "Termo de Concordância assinado em" no cadastro.

## ▶ 2026-12-04 — `20261204.02` em produção — **aprovada pelo usuário em 2026-12-04**: Líquidos com colunas mais próximas

- Commit `433dcb1` (+ carimbo), deploy e push. `.liquidos-table` com largura pelo conteúdo (tela e PDF). Ver PROJECT_HISTORY 2026-12-04 (3).

## ▶ 2026-12-04 — `20261204.01` em produção — **aprovada pelo usuário em 2026-12-04**: Contador — Líquidos dos Contracheques

- Commit `2e4e67d` (+ carimbo), deploy e push. Sub-aba nova em js/contador.js (`isOnPayrollForMonth`, `contadorLiquidos`, sync em `ferias/<empresa>/__contadorLiquidos`). Ver PROJECT_HISTORY 2026-12-04.

## ▶ 2026-12-01 — `20261201.09` em produção — **aprovada pelo usuário em 2026-12-01**: tipo Fixo/Temporário no cartão da vaga

- Commit `211ab1c` (+ carimbo), deploy e push. `contractPill` em js/quadro-vagas.js; tipo obrigatório no formulário. Ver PROJECT_HISTORY 2026-12-01 (19).

## ▶ 2026-12-01 — `20261201.08` em produção — **aprovada pelo usuário em 2026-12-01**: escala impressa com nome maior e folha mais alta

- Commit `d1f3f63` (+ carimbo), deploy e push. Sem Instruções, legenda/cabeçalho/rodapé compactos, `stretchPrintRows`. Ver PROJECT_HISTORY 2026-12-01 (16).

## ▶ 2026-12-01 — `20261201.07` em produção — **aprovada pelo usuário em 2026-12-01**: Quadro de Vagas com fases do processo seletivo

- Commit `91bd8ed` (+ carimbo), deploy e push. `VAGA_PHASES`/`vagaPhaseProgress` (rh-catalog.js), linha do tempo no cartão, Painel e PDF. Ver PROJECT_HISTORY 2026-12-01 (15).

## 🏁 Sessão 2026-12-01 (3ª) encerrada (após a `20261201.06`)

- Concluído e aprovado: `.05` (linha das datas fixa) e `.06` (impressão com nome completo + folgas).
- Pendente do usuário: Mariana 18/12 (manual, opcional); folgas do termo jan/mar 2027; Claudiana, Rosana 20–27/12, coberturas dez/2026.
- Próximo passo sugerido: campo "Termo de Concordância assinado em" no cadastro.

## ▶ 2026-12-01 — `20261201.06` em produção — **aprovada pelo usuário em 2026-12-01**: escala impressa com nome completo + "Folgas: X de 9"

- Commit `b76f30d` (+ carimbo), deploy e push. Coluna de nomes 34mm, fontes menores só na impressão, `printMonthlyRest`. Ver PROJECT_HISTORY 2026-12-01 (12).

## ▶ 2026-12-01 — `20261201.05` em produção — **aprovada pelo usuário em 2026-12-01**: linha das datas sempre visível

- Commit `9996224` (+ carimbo), deploy e push. `bindStickyScaleHeader` em js/escala.js + css; teste `scripts/verify-escala-cabecalho-fixo.mjs`. Ver PROJECT_HISTORY 2026-12-01 (10).
- Mariana (Pengold): cadastro correto (5x2); 18/12 antes de 21/12 e 25/12 semana com DOM 27 — usuário lança manualmente se quiser. Nenhum dado alterado.

## 🏁 Sessão 2026-12-01 (2ª) encerrada (após a `20261201.04`)

- Concluído e aprovado: `.04` (marca de exclusão na escala manual).
- Decisão do usuário: complementa ele mesmo as folgas do termo aditivo na
  grade (jan/mar 2027 com 8 de 9) — não mexer na geração automática.
- Pendente do usuário: Automático em 22/12 do André; pendências anteriores
  seguem (Claudiana, Rosana 20–27/12, coberturas dez/2026, etc.).

## ▶ 2026-12-01 — `20261201.04` em produção — **aprovada pelo usuário em 2026-12-01**: "folga retirada voltava" (André Justo 22/12)

- Commit `c89bae2` (+ carimbo), deploy e push feitos: marca de
  exclusão na escala manual (`stampMapMeta` markDeletion + `mergeTimestampedMap`
  deletions) em js/data.js; teste `scripts/verify-escala-automatico-sync.mjs`
  (no validate). Ver PROJECT_HISTORY 2026-12-01 (7).
- Depois do deploy: usuário refaz Automático em 22/12 do André e recarrega os
  outros PCs/abas.

## 🏁 Sessão 2026-12-01 encerrada (após a `20261201.03`)

- Concluído e aprovado: `.01` (Escala segue o Termo Aditivo CCT 2026/2027,
  cl. 6ª e 7ª — 9/8 folgas no mês desde jan/2027, máx. 6 dias seguidos,
  vigência 01/12/2026–31/03/2027 em `Scale5x2.FLEX_END`), `.02` (código FT —
  "FP" aceito como sinônimo; folga trabalhada no Informações Contador +
  relatório), `.03` ("Folgas: X de 9" na linha da Escala). Git limpo e
  sincronizado com `origin/main`. Nenhum dado de produção alterado.
- Pendente (sugestão): campo "Termo de Concordância assinado em" no
  cadastro + aviso de FT sem termo. Prorrogação do termo → mudar `FLEX_END`
  e `HIGH_SEASON_END`. Pendências anteriores do usuário seguem (Evania CO
  03/12, 17 datas repetidas, Claudiana, Trabalhador 2027, Raquel, Cinthia,
  Jéssica, coberturas dez/2026).

## 🏁 Sessão 2026-11-30 (3ª) encerrada (após a `20261130.09`)

- Concluído e aprovado: `.06` (feriados futuros: auto-vínculo pelo padrão do
  cadastro; quem folga fica fora), `.07` (hotfix: rotina só nos dias de
  feriado, 8 s após abrir, 1x/dia), `.08` (operador e data da compensação —
  `stampWorkedCompensation`), `.09` (merge: data informada por último vence;
  aviso de datas repetidas). Git limpo e sincronizado com `origin/main`.
- Dado corrigido (autorizado): Evania 07/09 → 10/09 (CO); 12/11 sem data.
- Pendências do usuário: CO 03/12 Evania; 17 datas repetidas; folga
  Claudiana 21–27/12; Trabalhador 2027 Chez Pitu; Raquel, Cinthia, Jéssica,
  coberturas dez/2026.
- Lição: rotina no boot deve ter tempo medido na cópia da base antes do deploy.

## 🏁 Sessão 2026-11-30 (2ª) encerrada (após a `20261130.05`)

- Concluído e aprovado: `20261130.04` (observações da escala impressa pelo
  sistema — `companies[x].scaleNotes`, sync em `ferias/{empresa}/__scaleNotes`,
  até 400 caracteres, fonte ajustada na folha) e `20261130.05` (folha impressa
  com as cores e o formato de célula da tela, nas duas empresas). Commits
  `048534c`, `fe5de91` + carimbos `19fc9b1`, `f403880`; aprovação `547e200`.
  Nada em andamento; git limpo e sincronizado com `origin/main`.
- Regra nova (PROJECT_RULES → Padrão visual): cor de código mudou na tela,
  muda na folha (`escala-print.css` "VISUAL DA WEB NA FOLHA" +
  `verify-print-escala-cores.mjs`).
- Pendências do usuário (inalteradas): datas da Raquel; Cinthia (Pengold);
  Jéssica; coberturas dez/2026.
- Sugestões: "Copiar observação do mês anterior"; mostrar no Dashboard os
  meses com observação; alerta "CO na escala sem feriado válido".

## 🏁 Sessão 2026-11-30 encerrada (após a `20261130.03`)

- Concluído e aprovado: `20261130.01` (domingo adicional só com "Domingos
  alternados" — Claudiana), `20261130.02` (REGRA IMUTÁVEL: feriado compensado
  não se apaga), `20261130.03` (botão Backup). Commits `574c474`, `d29c4c5`,
  `abf80a6` + carimbos; aprovações `bf745f4`, `b81eb35`. Nada em andamento.
- Dado corrigido (autorizado): Fernando — CO 23/08 → Trabalhador 01/05.
- Decisões do usuário: Edna (Proclamação/CO 26/09) — não mexer; backup só pelo
  botão (Firebase automático NÃO será ativado).
- Pendências do usuário: datas da Raquel (e possivelmente Verônica, Winicius,
  Jefferson, Carlos Roberto) perdidas na exclusão de 07/08; Cinthia (Pengold);
  Jéssica; coberturas dez/2026.
- Sugestões: alerta "CO na escala sem feriado válido" (casos Carlos Roberto,
  Pengold); alertas da escala no Dashboard.

## 🏁 Sessão 2026-11-29 encerrada (4ª vez — após a `20261129.07`)

- Última tarefa concluída: `20261129.05`, `.06` e `.07` aprovadas (commits
  `a6fafe4`, `704d9e1`, `d8b682d` + carimbos; aprovação `ec76001`). Nada de
  código em andamento.
- Dados corrigidos (autorizado): CO religado de Edna, Tatiane, Catherina,
  Cristiane, Jefferson, André Elias, Hyorram.
- Próximos passos (usuário, pela tela): Cinthia (Pengold) — compensações em
  férias 01/07 e 03/07; confirmar Jefferson 10/06; Jéssica; coberturas dez/2026.
- Sugestões: alerta de compensação sem CO também no Dashboard; alerta do 6º
  dia no Dashboard; domingos alternados para todas as funcionárias.

## 🆕 2026-11-29 (12) — Alerta compensação sem CO (APROVADO, `20261129.07`, commit `d8b682d`)

- Painel na Escala + seletor do CO oferece feriado já compensado no dia.
- Dados corrigidos (autorizado): Edna, Tatiane, Catherina, Cristiane,
  Jefferson, André Elias, Hyorram — CO religado ao feriado.
- validate 42/42, test 47/47. Aprovado pelo usuário em 2026-11-29 ("tudo certo aprovado").

## 🆕 2026-11-29 (10) — 2ª folga no 6º dia (APROVADO, `20261129.06`, commit `704d9e1`)

- Semana com domingo de folga: 2ª folga 5x2 entra quando sem ela passaria de
  5 dias seguidos (`secondFolgaNeededForSixthDay`). Rosana 28/12 vira FOLGA.
- validate 41/41, test 47/47. Aguardando aprovação do usuário.

## 🆕 2026-11-29 (9) — Escala salva sempre, regras só alerta (APROVADO, `20261129.05`, commit `a6fafe4`)

- `saveScaleDraft` grava sempre; 5x2, domingos intercalados, cobertura (todos
  os postos) e 6º dia viram aviso. Pop-ups de bloqueio removidos.
- Rosana 21–27/12 com 1 folga passa a salvar (aviso da 5x2).
- validate 41/41, test 47/47. Aguardando aprovação do usuário.

## 🏁 Sessão 2026-11-29 encerrada (3ª vez — após a `20261129.04`)

- Última tarefa concluída: `20261129.04` aprovada (commits `9c0743d`,
  `d52a440`, `200b8e5`). Nada de código em andamento.
- Próximos passos (usuário, pela tela): folga fixa/2ª folga da Rosana em
  21–27/12; Jéssica; posto dos 5 titulares; coberturas TR/TM/MR de dez/2026.
- Sugestões: geração automática com 2ª folga no 6º dia; domingos alternados
  para todas as funcionárias; alerta do 6º dia no Dashboard.

## 🆕 2026-11-29 (7) — Folga no 6º dia, só alerta (APROVADO, `20261129.04`, commit `9c0743d`)

- Rosana 21–27/12: bloqueio correto da 5x2 (folga fixa não vigente na semana
  e/ou falta 2ª folga 5x2) → correção de dado pelo usuário.
- Novo: `Scale5x2.consecutiveWorkAlerts` (máx. 5 dias seguidos sem F/D), faixa
  na escala + aviso no salvar; não bloqueia. Suíte verify-folga-sexto-dia (30).
- validate 41/41, test 47/47. Aprovado pelo usuário em 2026-11-29 ("tudo certo, aprovado").

## 🆕 2026-11-29 (5) — NM/NR só alerta (APROVADO, `20261129.03`, commit `9b56afa`)

- Fernando (NM) e Carlos Andrey (NR): falta de cobertura só alerta e a escala
  salva; TR/TM/MR e domingos da Rosana seguem bloqueando.
- Aprovado pelo usuário em 2026-11-29 ("tudo certo, aprovado").

## 🏁 Sessão 2026-11-29 encerrada (2ª vez — após a `20261129.03`)

- Última tarefa concluída: `20261129.03` aprovada (commits `9b56afa`,
  `c7db4ae`, `b6d70f5`); Git limpo e sincronizado. Nada em andamento.
- Próximos passos (usuário, pela tela): posto dos 5 titulares no cadastro;
  coberturas TR/TM/MR de dez/2026; folga da Rosana em 06/12 se preciso; Jéssica.
- Técnico menor: comentários "2026-11-30" no código → corrigir para 29/11 na
  próxima alteração.

### Encerramento anterior (mesmo dia)

- Última tarefa concluída: `20261129.02` aprovada (commits `7b3c5e5`,
  `831bfd4`, `775032b`); Git limpo e sincronizado.
- Nenhuma tarefa de código em andamento.
- Próximos passos (usuário, pela tela): posto dos 5 titulares no cadastro;
  códigos de cobertura de dez/2026; folga da Rosana em 06/12 se preciso;
  Jéssica (Sábado + 2ª folga fixa Domingo).
- Sugestões futuras: aviso de cobertura também no Dashboard; relatório mensal
  de coberturas por posto.

## 🆕 2026-11-29 (3) — Domingos alternados + cobertura obrigatória (APROVADO, `20261129.02`, commit `7b3c5e5`)

- Domingos alternados: mês com 5 domingos → 1º, 3º e 5º (desde dez/2026,
  regime no histórico). Campo renomeado "Domingos alternados".
- Salvar escala bloqueia: posto sem cobertura (Fernando NM, Carlos Andrey NR,
  Rosana MR, Catherina TR, André TM — por nome só em memória até gravar no
  cadastro) e Rosana com 2 domingos seguidos trabalhados.
- Sucessão do posto no pop-up de inativação. Excel coluna AF.
- Testes: verify-cobertura-domingos (60) e -ui (22); validate 40/40, test 47/47.
- Aprovado pelo usuário em 2026-11-29 ("tudo certo, aprovado"). Recomendado: conferir em produção
  (somente leitura) se Rosana/Fernando/Carlos/Catherina/André são reconhecidos
  e se dez/2026 já tem os códigos de cobertura lançados.

## 🆕 2026-11-29 — 2ª folga fixa no cadastro (APROVADO, `20261129.01`)

- Campo `fixedDay2` (+ histórico, não retroativo). Com ele vigente, a escala
  lança as 2 folgas toda semana (domingo = DOM) e ignora a 5x2; sugestão 5x2
  não grava o funcionário. Exportar Excel: coluna AE + coluna X "Não se aplica".
- `scripts/verify-segunda-folga-fixa.mjs` 23/23. Ver PROJECT_RULES.md →
  "2ª folga fixa".

## 🆕 2026-11-23 — Data de compensação única (APROVADO, `20261123.01`)

- Regra fixa: mesma data de compensação não serve a dois feriados do mesmo
  funcionário (tabela, formulário, CO da escala, importação) — aviso com o
  feriado que já usa a data. `scripts/verify-compensacao-unica.mjs` 29/29.
- Dados corrigidos com autorização: Carlos Mathews e André Elias (Pengold).
  Ver PROJECT_HISTORY.md → 2026-11-23.
- Aprovado pelo usuário em 2026-11-23 ("tudo certo, aprovado").

## 🆕 2026-11-22 — Cargos e Salários + Quadro de Vagas (APROVADO, `20261122.09`)

- `20261122.01` (e130610): abas Cargos e Salários e Quadro de Vagas.
- `20261122.02` (66ad6d2): insalubridade com salário base + relatórios PDF.
- `20261122.03` (4c53b99): CBO repetido com aviso/confirmação + Gratificação.
- `20261122.04` (1835bde): vaga com escolaridade, atribuições e requisitos;
  Vagas em aberto em cartões.
- `20261122.05` (b778722): cartão com CBO menor, Urgente maior, quantidade sem
  admitidos.
- `20261122.06` (9b8b227): dados do cartão em uma só linha (8 colunas).
- `20261122.07` (e32222f): etiqueta de entrevista agendada no cartão da vaga;
  horário da entrevista no candidato.
- `20261122.08` (174d51f): admissões por etapas (datas); "Cadastrar
  funcionário" só ao concluir, abrindo o cadastro pré-preenchido.
- `20261122.09` (304c12b): na admissão, lista de vagas só da função escolhida.
- `20261122.10` (519785a): relatório de Cargos — seção Comissões só com as
  comissões vinculadas a funções da empresa. Dados (autorizados): Camareira →
  Frigobar; explicações de Bar/Ocupação/PL Anual copiadas para a Pengold.
- `20261122.11` (4e8ab16): tela de Cargos sem botão Lixeira; função excluída
  sai da lista (cópia segue arquivada internamente).
- `20261122.12` (cb96254): coluna de ativos mostra "+N inativo(s)".
- `20261122.13` (d41b08c): manual do sistema/usuário e checklist atualizados.
- validate 36/36, npm test 47/47. Ver PROJECT_HISTORY.md → 2026-11-22 (1)–(5).
- **Pendente do usuário (dados, pela tela):** em cada empresa, Cargos e
  Salários → "Padronizar e importar do cadastro" → conferir grafias → preencher
  CBO, salário, gratificação e insalubridade.
- REGRAS FIXAS: uma função = um salário (nome único); CBO de outra função só
  com aviso + confirmação (níveis da mesma função sem aviso); salário,
  gratificação, CBO e insalubridade nunca editáveis/gravados no Cadastro
  (PROJECT_RULES.md → "Cargos e Salários (REGRA FIXA)").
- Sugestões em aberto (não pedidas): importar a planilha de vagas (.xlsx);
  "Cadastrar funcionário" a partir da admissão "Iniciou"; indicadores de vagas
  no Dashboard.

## ⚠️ REGRAS FIXAS NOVAS (2026-11-17)

- **Alteração de folga no cadastro não é retroativa:** folga fixa e domingos
  de folga valem a partir da data da alteração; 2ª folga a partir da próxima
  segunda. Tudo com histórico; `getScaleCode` resolve pela data do dia.
- **Escala:** grade só grava no "Salvar escala" e só com a 5x2 cumprida
  (`js/scale-5x2.js`, fonte única; semana seg→dom a partir de 21/12/2026).
- **Feriado vale para as duas empresas** (lei/CCT; "Interno" só a aba).
- **Coberturas (desde 01/12/2026, em produção `20261129.02`):** bloqueiam o Salvar escala
  (`ScaleRules.validateCoverageForMonth`; posto no cadastro `coverageHistory`,
  sucessão ao inativar). Rosana: domingos intercalados. Alertas antigos
  (`COVERAGE_PRINCIPALS`) seguem vazios.
- **`AppData.state` é getter** do estado vigente — nunca guardar referência.
Fonte: `PROJECT_RULES.md` / `CLAUDE.md`.

## ⚠️ REGRA FIXA VIGENTE — ler antes de qualquer alteração

**Melhoria, correção ou TESTE nunca altera dado já registrado** (feriados
lançados e vínculos, escala, recibos de VT, ausências/férias, lançamentos do
Contador, cadastro). Homologação usa **fixtures** e `scripts/verify-*.mjs`;
validação em produção é **somente leitura** (proibido acionar
`runScaleIntegrations`, `syncAutoHolidays*`, seeds, dedup ou migrações como
parte do teste). Corrigir dado real exige **autorização caso a caso**.
Fonte: `PROJECT_RULES.md` → "Imutabilidade dos dados já registrados"
(replicada em `CLAUDE.md`, `AGENT_START.md`, `TEST_CHECKLIST.md`).

**Novas REGRAS FIXAS (2026-10-30):** (1) **Lixeira — nada some:** toda exclusão
(vínculo, funcionário, férias, ausência) arquiva antes a cópia completa em
`state.deletedArchive` (`archiveDeletion`); nunca podada. (2) **Feriado
cadastrado não se exclui** — só o vínculo de um funcionário específico; as
funções de exclusão de feriado recusam sempre. Fonte: `PROJECT_RULES.md`.

## Funcionalidades concluídas (nesta frente de trabalho)

### Frente 2026-11-17 — Feriados 2 empresas, Escala 5x2, 2ª folga, folga não retroativa (em produção)

- ✅ **Feriados nas duas empresas** (`20261117.01`–`.03`): "Vale para",
  "Categoria (CCT)", "+ outra empresa", `extendHolidayToCompanies` (aditiva,
  `restoredAt` ao recriar sobre tombstone). Base: 17 feriados incluídos na
  Pengold (16 + 29/07 recriado, autorizado).
- ✅ **Escala 5x2** (`.04`): Editar/rascunho/Salvar com pop-up; grade v2
  (tela); coberturas retiradas; renomear feriado leva marcas de vínculo; tipo
  persiste sem calendário. Base (autorizado): 29 vínculos que voltaram
  excluídos pela Lixeira (8 → 37); 20 feriados padronizados.
- ✅ **CRÍTICO** (`.05`): `AppData.state` getter.
- ✅ **2ª folga semanal** (`.06`, `.07` domingo): cadastro com histórico,
  sugestão por setor, alerta de setor. Aplicada pelo usuário; Claudiana
  ajustada para seg + sex; Hudson trocado para 1º domingo pelo usuário.
- ✅ **REGRA FIXA folga não retroativa** (`.08`).
- Testes: `npm test` 47/47; `npm run validate` 32/32 (suítes novas:
  verify-feriados-empresas, verify-escala-5x2, verify-escala-editar-salvar,
  verify-segunda-folga, verify-segunda-folga-ui, verify-folga-sem-retroativo).

### Frente 2026-11-04 — Cadastro: Cargo em lista suspensa (em produção, APROVADO)

- ✅ **Lista suspensa no pop-up de funcionário** (`js/funcionarios.js`): cargos já
  cadastrados (2 empresas, inclusive inativos) + "➕ Cadastrar novo cargo". Cargo
  novo com a grafia de um existente (caixa, acento, espaços) assume o da lista
  (`resolveNewRole`). Sem migração; nenhum dado gravado foi alterado.
- Commits `0e9010b` (feat) + `a8176ba` (carimbo). Testes: nova suíte
  `verify-cargo-lista-suspensa` 23/23 (fixtures, Chrome real); `npm test` 47/47;
  `npm run validate` 25/25.

### Frente 2026-10-30 — Nada some do sistema + feriados do Carlos Andrey (em produção, APROVADO)

- ✅ **Diagnóstico (somente leitura do Firebase):** lacunas do Carlos Andrey e de
  Tiradentes/São Jorge/Trabalhador/Corpus Christi 2026 (Chez Pitu) vieram de
  exclusões definitivas pela tela, que guardavam só o tombstone.
- ✅ **Lixeira** (`js/data.js`, `js/lixeira.js`, `js/firebase-sync.js`):
  botão "Lixeira (N)" em Feriados, Funcionários e Férias/Ausências; restaurar
  vence o tombstone (`restoredAt`); `normalizeWorkedEmployeeRefs` não descarta
  mais vínculo sem funcionário. Commit `ca92b97` (`20261030.02`).
- ✅ **Feriado cadastrado não se exclui** (tela + camada de dados). `ca92b97`.
- ✅ **Restauração autorizada em produção:** 5 vínculos do Carlos + 4 feriados
  com 13 vínculos compensados (pelo CO da escala). Depois, a pedido, removidos
  26/07 (escala DOM) e 29/07 (escala FOLGA) do Carlos — tinham sido excluídos de
  propósito em 28/09 (erro da restauração). Patches em scratchpad da sessão.
- ✅ **Alerta "Escala indica folga"** (`js/feriados.js`): etiqueta na linha e
  indicador que filtra vínculos cuja escala do dia diz não trabalhado; só avisa.
  Commits `6e804c7` + `1d64c8f` (`20261030.03`). 32 casos na base real
  (12 Chez Pitu, 20 Pengold) para o usuário conferir.
- Testes: `npm test` 47/47; `npm run validate` 24/24 (novas suítes
  `verify-lixeira`, `verify-feriados-escala-folga`).

### Frente 2026-10-21 — Contador: Hora Extra Noturna + correções Feriados/Contador (em produção, APROVADO)

- ✅ **Coluna "Hora Extra Noturna"** (`js/contador.js`, `css/style.css`): campo
  `horaExtraNoturna` (HH:MM até 200:00, mesma máscara de Hora Extra/Ad.
  Noturno) no pop-up "+ Lançamento", na grade, no Resumo e no PDF. Colunas com
  rótulo curto (`short`): Falta · H. Extra · Hora Extra Noturna · Gratif. ·
  Comiss. · Cons. Int. · Dom. Mulher · Ad. Not. · Vales; nome completo no
  `title`. Registros antigos sem o campo exibem "—".
- ✅ **ALTO — data de compensação cortada** (`js/feriados.js`): o `change` do
  `<input type="date">` gravava e redesenhava a tabela no 1º dígito do ano
  (20-10-2026 → `0002-10-20`). Agora grava no blur/Enter, recusa ano fora de
  2000–2100 e `refreshView` (sync) não redesenha com o campo em foco.
- ✅ **MÉDIO — Contador volta ao início** (`js/app.js`, `js/contador.js`): boot
  pós-Firebase fazia `render("dashboard")` fixo (agora módulo ativo); sync
  re-renderizava o Contador no mês atual (agora preserva mês/aba).
- Commits `f1a0383` (feat/fix) + `4b13189` (carimbo). Testes: `npm test` 47/47,
  `npm run validate` 22/22, reprodução antes/depois no app isolado.

### Frente 2026-10-08 — Controle de Feriados: relatório "Imprimir / PDF" (em produção, APROVADO)

- ✅ **Relatório PDF pelos filtros da tela** (`20261008.01`, commit `2ad1959`) —
  usa as MESMAS linhas filtradas da tabela; por funcionário: feriados
  trabalhados (até hoje) + projeção dos próximos feriados lida da escala
  (`getScaleCode` + `monthHasScaleData`): Lançado · Trabalha (pela escala) ·
  Provável trabalho · Não trabalha. Respeita admissão/desligamento.
- ✅ **Janela de opções** — Conteúdo (Ambos / Somente feriados trabalhados /
  Somente projeção) e Formato (Arquivo único / uma página por funcionário /
  **um PDF por funcionário**, com lista "Gerar PDF" + "Gerar próximo" e ✓).
- ✅ **Botão junto dos filtros** (`20261008.02`, commit `a4c6930`) — estava na
  toolbar do topo e o usuário não o via ao rolar até a tabela; agora fica no
  cabeçalho do card "Histórico de feriados".
- ✅ **PDF corrigido a partir do PDF real do usuário** (`20261008.03`, commit
  `88838cf`) — 1ª página em branco (`break-inside: avoid-page` no bloco),
  resumo "0 previsto(s) a trabalhar" com 20 lançados (agora quadro com saldo
  a compensar passados + futuros), compensação **antecipada** identificada,
  CNPJ com máscara, separador por ano, rodapé "Página X de Y". Caso da
  Cristiane: 3 → 1 página.
- ✅ **Arquitetura** — `js/feriados-report.js` (novo; carregado antes de
  `feriados.js`): montagem pura (`buildReport`/`buildReportHTML`/`sliceReport`)
  + impressão em `<iframe>` isolado (não toca o `print.css` global). **Somente
  leitura**: não grava estado, não recomputa escala, não persiste logo.
- ✅ **Homologação** — `scripts/verify-feriados-pdf.mjs` (novo, **70 asserções**,
  no `npm run validate`: 22/22 suítes) + testes no Chrome headless (janela,
  tela real do módulo com fixture, PDFs gerados, storage idêntico).

### Frente 2026-09-16 — Sincronização entre computadores (em produção)

- ✅ **Chave inválida no Realtime Database** (`20260916.01`, commit `5de11b4`) —
  os tombstones de exclusão definitiva montavam a chave com o nome do feriado
  digitado pelo usuário (`data|nome`), e `normalizeSearchText` não remove
  `.` `#` `$` `/` `[` `]`. Excluir um feriado como *"Sto. Antônio"* ou
  *"Carnaval 16/02"* tornava o payload inválido para sempre naquele PC.
  Corrigido com `ImportUtils.escapeRtdbKey` (escape injetivo), **migração
  não-destrutiva** das chaves já gravadas e leitura tolerante — o computador
  travado se cura sozinho no primeiro carregamento.
- ✅ **`employeeId: undefined` no índice `holidaysWorked`** — vínculo legado
  gravado só por nome derrubava o envio inteiro. Fallback `|| ""` + rede de
  segurança `sanitizeForRtdb` no payload.
- ✅ **`save()` nunca mais lança** — a validação do SDK é **síncrona**; sem
  `try/catch`, o `.finally()` não rodava, `pushing` ficava `true` para sempre e o
  listener deixava o PC **surdo**. Agora o erro vira status "Erro de
  sincronização" e nunca interrompe a ação do usuário.
- ✅ **Fim da guarda `pushing`** — o listener descarta apenas o **eco do próprio
  dispositivo** (`configuracoes.updatedBy = DEVICE_ID` + carimbo). Antes,
  alteração de outro PC que chegasse durante um save local era perdida para
  sempre.
- ✅ **Relógio de referência do servidor** — `AppData.now()` = hora local +
  `.info/serverTimeOffset`, aplicado a todos os carimbos de versão. PC com a hora
  errada não reverte mais a edição recém-feita.
- ✅ **Envio incremental** — nós indexados por empresa viram caminhos próprios
  (`sistemaRH/funcionarios/Chez Pitu`) e só o que mudou é enviado: **30 caminhos
  no 1º envio da sessão contra 3 numa edição de funcionário**; gravação sem
  mudança nenhuma não grava.
- ✅ **Aviso de relógio no selo** — acima de 60s de desvio o selo mostra
  `Sincronizado ⚠ relógio 2h 15min atrasado`, com dica e um único toast.
- ✅ **Escape estendido** a `coveragePrincipalBindings` e regra fixa em
  `PROJECT_RULES.md` → "Chaves do Firebase", com guarda anti-regressão na suíte.
- ✅ **Manual do usuário** (`20260916.02`, commits `268d5ec` + `3375b08`) —
  tabela com os cinco estados do selo em `MANUAL_USUARIO.md` e no manual
  embutido (`js/manual.js`).
- ✅ **Hosting publicava pastas ocultas** (commit `efb0412`, redeploy sem bump) —
  o deploy subia 83 arquivos internos (`.git/` completo com os packfiles,
  `.claude/`, `.netlify/`, `.cursor/`). Causa: `"**/.*"` ignora a entrada que
  começa com ponto, mas não o conteúdo dela. Corrigido com `"**/.*/**"`:
  **de 109 para 26 arquivos publicados**, nenhum oculto.
- ✅ **Homologação:** `scripts/verify-sync-chaves.mjs` (nova, **73 asserções**,
  no `npm run validate`) + prova ponta a ponta com o **SDK real do Firebase
  10.12.2**, que passou a aceitar o payload do cenário que antes lançava.

### Frente 2026-09-07 — Escala impressa: folha inteira e layout igual nas duas empresas (em produção)

- ✅ **Auto-fit passou a medir o layout impresso** (`20260907.01`, commit
  `ed21969`) — a geometria da folha saiu de `@media print` para um bloco próprio
  em `css/escala-print.css`, ancorado em `#scalePrintContainer` (container criado
  e removido por `printScale`, então as regras só valem durante a impressão).
  Antes, `applyPrintFitScale` media na tela um layout que não era o impresso
  (cabeçalho e logo maiores, campos `.no-print` visíveis, rodapé mais espaçado) e
  devolvia altura ~8% a 12% maior que a real — **811px medidos contra 755px
  reais**. O fator saía menor que 1 sem necessidade e a folha encolhia **duas
  vezes**. Em `@media print` ficaram só as regras de página; fora da impressão o
  container fica fora da viewport (`position: fixed; left: -20000px`), com
  largura definida, para medir sem piscar na tela.
- ✅ **Regras de pré-visualização escopadas** — os blocos
  `@media screen and (max-width: 1366px/1180px)` passaram a mirar
  `.scale-print-preview-scroll .scale-print-area`. Antes alcançavam também a
  folha de impressão (`margin-right: -110mm`, `margin-bottom: -72mm`) e
  contaminavam a medição em telas estreitas.
- ✅ **Compensação horizontal** — folha, margens laterais e coluna de nomes são
  desenhadas divididas pelo fator (`calc(297mm / var(--scale-print-fit))`) e o
  `transform: scale(fator)` as devolve ao tamanho impresso pretendido. Antes a
  redução para caber nos 210mm de altura encolhia junto a **largura**, que não
  precisa ceder (são sempre 30/31 dias + a coluna de nomes): com 30 funcionários
  só 80,4% da largura da folha era usada.
- ✅ **Coluna de nomes fixa em 26mm impressos**, independente da faixa de
  densidade (antes 26/23/20mm conforme o número de funcionários). As faixas de
  densidade seguem ajustando **altura de linha e corpo de fonte** — que é o que
  precisa ceder para caber. Margem lateral da folha de 4mm para 2,5mm.
- ✅ **`applyPrintFitScale` virou ponto fixo de 3 rodadas** (`js/escala.js`), já
  que o fator entra na própria largura da folha e alargar muda o conteúdo medido.
  Ao final confere se `contentH × fator` ainda cabe nos 210mm e aperta o fator se
  não couber — nunca cortar funcionário nem gerar 2ª página.
- 📐 **Resultado medido no vetor dos PDFs:** largura usada passou de **256,1mm
  (Chez Pitu)** e **280,0mm (Pengold)** para **297,0mm nas duas**; coluna de dia
  de ≈7,8mm / ≈8,6mm para **8,86mm nas duas**; coluna de nome de 23mm (variável)
  para **26mm fixos**. Nome 26mm e dia 8,86mm em **todos** os quadros testados
  (8, 17, 20, 30, 40 e 48 funcionários). Nos dois PDFs de 17 funcionários, as
  **76 bordas verticais da grade caem no mesmo x** — só as cores do tema diferem.
- ✅ **Harness reescrito** — `scripts/verify-print-escala.mjs` marcava
  `body.printing-scale` **antes** de medir, e por isso o bug passava batido.
  Agora reproduz o fluxo real (mede em mídia `screen`, sem a classe; só depois
  marca o body e emula `print`). Asserções novas: medição `screen` = medição
  `print`; grade ocupa ≥97% dos 297mm; e comparação direta Chez Pitu × Pengold
  com o mesmo quadro (17 e 30 funcionários) exigindo coluna de nome, coluna de
  dia, fonte, altura de linha e fator **idênticos**. **119 asserções** (antes 55).

### Frente 2026-08-29 (2) — Contador/Lançamentos: grade filtrada e ordenada (em produção)

- ✅ **Só funcionários com lançamento no mês** (`20260829.02`, commit `3a1cf80`)
  — `getLancamentosParaGrade` filtra por `hasAnyValue`: registro com os oito
  campos zerados (ou `"00:00"`) não conta como lançamento e sai da grade. O dado
  continua gravado — some apenas da tela. Com a coluna Ações fora, zerar um
  lançamento pelo pop-up faz a linha sumir, em vez de deixar uma fileira de "—".
- ✅ **Ordem alfabética igual à da aba Resumo** —
  `getEmployeeName(...).localeCompare(nome, "pt-BR")`, o mesmo comparador e o
  mesmo nome oficial que `getEmployeesForCompany` usa no Resumo. Ordena sobre
  `slice()`: o array de `getLancamentos` é o próprio dado gravado e reordená-lo
  no lugar alteraria o registro do usuário.
- ✅ **Linha informativa "Somente funcionários com lançamentos no mês"**
  (`span.contador-toolbar-note`) ao lado do botão "+ Lançamento": `flex: 1` +
  `text-align: center` fazem o texto ocupar e se centralizar no espaço entre o
  fim do botão e a borda direita da barra — a da última coluna (Vales). Itálico,
  tom `--muted`, renderizada só nesta sub-aba.
- ✅ **Aba Resumo intocada** — `renderResumoGrid` e `renderResumoPrintArea`
  seguem listando todos os ativos (inclusive quem não tem lançamento) com a
  linha de totais, e o aviso não aparece lá. Provado por asserção.
- ✅ **Suíte de 46 → 60 asserções** — blocos 9 e 10 novos; o harness passou a
  carregar `css/style.css`, sem o qual não se pode afirmar nada sobre layout.
  Asserção **8d** nova na validação funcional.

### Frente 2026-08-29 — Contador: pop-up "+ Lançamento" com a base do mês (em produção)

- ✅ **Botão renomeado** (`20260829.01`, commit `252db7d`) — "+ Novo Lançamento"
  virou **"+ Lançamento"** (`btnNovoLancamento` → `btnLancamento`); o texto de
  estado vazio da tabela acompanhou.
- ✅ **Pop-up carregado com o mês selecionado** — `buildLancamentoMap` monta
  `employeeId → lançamento` do período que está na barra de ferramentas;
  escolher o funcionário no `select` preenche os oito campos com o que já está
  registrado (Jefferson/agosto: Consumo Interno 212,25 e Vales 250,00). Antes o
  pop-up abria sempre zerado, mentindo sobre o estado do mês. Título passou a
  ser "Lançamento — <Mês> <Ano>" e a lista marca com "•" quem já tem lançamento.
- ✅ **Salvar altera só o funcionário selecionado** — o `record` virou um merge
  (`Object.assign`) sobre o registro existente: `updatedAt` e campos legados
  sobrevivem, e os lançamentos dos demais funcionários do mês ficam intactos
  (`saveLancamento` já trocava apenas a entrada daquele `employeeId`). Depois de
  gravar, o formulário **recarrega os valores salvos** e mantém o funcionário
  selecionado, em vez de se limpar.
- ✅ **Coluna "Ações" removida** da tabela de lançamentos, com os botões
  editar/excluir e a delegação `bindContainerEvents` que só servia a eles; saiu
  também a regra CSS órfã `.contador-table .cell-actions`. A edição passou a ser
  toda pelo pop-up. `deleteLancamento` **mantida**, sem gatilho de UI, para uso
  programático/recuperação.
- ✅ **Gravação na mesma empresa da leitura** — o submit usava
  `AppData.getActiveCompany()` enquanto a lista e os valores vinham de
  `getPrimaryPageCompany("contador")`. Na prática coincidem
  (`setActiveCompany` propaga para os `pageFilters`), mas com o pop-up agora
  lendo dados do mês a divergência deixaria de ser teórica: ler de uma empresa e
  gravar em outra. Passou a gravar em `company`. A regra "pop-up sem seletor de
  empresa; empresa vem do contexto da aba" **não mudou** — mudou a linha que a
  implementa, e a asserção 8 da validação funcional (que fixava o texto antigo)
  foi atualizada, mais 8b (botão + base do mês) e 8c (tabela sem coluna Ações).
- ✅ **Suíte nova** — `verify-contador-lancamento-popup.mjs` (46 asserções,
  **Chrome real** sobre fixture em memória): rótulo do botão, tabela sem coluna
  Ações, pop-up carregado pelo mês, troca de funcionário, salvar 300,00 no vale
  do Jefferson deixando Ana e julho byte a byte iguais, lançamento novo para
  quem não tinha nada e `saveState` chamado só nas gravações do usuário.
  `npm run validate` passou de 19 para **20 suítes**.

### Frente 2026-08-22 — Funcionários inativos + limpeza de ações em Feriados (em produção)

- ✅ **"Excluir feriado" fora da tela principal** (`20260822.01`, commit `9a5a16a`)
  — a coluna Ações tinha dois botões destrutivos lado a lado; a exclusão
  definitiva já existia no modal "Gerenciar feriados". Removidos o botão
  `data-remove-holiday-perm` e seu handler. `confirmDeleteHolidayPermanent` e
  `removeCompanyHolidayPermanently` preservados (em uso pelo modal).
- ✅ **"+ Funcionário" fora da tabela** (`20260822.02`, commit `101d1da`) — só
  era renderizado na 1ª linha de cada feriado, deixando a coluna alternando
  entre 3 e 2 elementos. Redundante: o botão global "+ Vincular funcionário a
  feriado" faz o mesmo, escolhe feriado E funcionário e funciona com a tabela
  vazia. Removidos também `seenHoliday`/`isFirstHolidayRow`, que existiam só
  para posicionar os dois botões agora fora da tabela.
- ✅ **Regra de funcionário inativo** (`20260822.03`, commit `1e2105a`) —
  inativo não aparece no Cadastro nem no Controle de Feriados; o dado nunca é
  apagado, some apenas da tela. Feriados usa `applyInactiveVisibility` logo após
  `buildLines` (contadores, filtros e tabela veem o mesmo conjunto); Cadastro usa
  `isEmployeeVisibleByStatus`, com exceção deliberada para o filtro
  Status = Inativo. Vínculo órfão continua visível (é dado a corrigir).
- ✅ **Seletor "Mostrar funcionários inativos (N)"** — botão nas duas telas com
  checkbox por funcionário; só o marcado reaparece. Módulo compartilhado
  `js/inactive-employees.js` (`window.InactiveEmployeesUI`) para não duplicar o
  componente. Seleção é de exibição, vive em memória e não grava nada.
- ✅ **Data de desligamento obrigatória ao inativar** — `askTerminationDate` no
  botão "Inativar" e no formulário; valida data futura e anterior à admissão.
  Alimenta `deactivatedAt`, que a Escala usa para exibir o funcionário até o mês
  da saída — antes o sistema assumia sempre "hoje". `setEmployeeStatus` sem o 4º
  parâmetro mantém o comportamento antigo (compatibilidade com importações).
- ✅ **Duas suítes novas** — `verify-inativos-visibilidade.mjs` (25 asserções,
  regras) e `verify-inativos-picker-ui.mjs` (17 asserções, **Chrome real** via
  puppeteer: asserção de fonte não prova que um modal funciona).
  `npm run validate` passou de 17 para **19 suítes**.

### Frente 2026-08-10 — Feriados: lista completa + editar/excluir (em produção)

- ✅ **Lista completa de feriados cadastrados** (`20260810.01`, commit `62412f6`)
  — o popup Gerenciar Feriados mostrava só feriados de 2026; os de 2027 não
  apareciam. Duas causas: (a) `renderCalendarHolidays` lia **só**
  `state.calendarHolidays` da empresa ativa, deixando invisível o feriado que
  existisse apenas no bloco da empresa; (b) `mergeCalendarHolidaysPreservingSeeds`
  fazia "remoto vence" e **descartava silenciosamente** feriados de calendário
  criados localmente e ainda não sincronizados. O merge virou **união** por
  `data|nomeNormalizado`; novo `listRegisteredHolidays(empresa)` une as duas
  fontes sem recorte de ano; UI ganhou filtro de ano e coluna de vínculos.
- ✅ **Editar/excluir por identidade** — `updateHolidayEverywhere` /
  `removeHolidayEverywhere` agem pela chave `data + nome` nas duas fontes. A
  exclusão leva **todos os vínculos** e grava tombstone de feriado e de vínculo;
  o CO já lançado na escala é preservado (perde só o `linkedHolidayId`).
- ✅ **Escopo por empresa** — editar/excluir age só na empresa da aba ativa;
  entrada de calendário compartilhada (`"ambas"`/seed) é reduzida na exclusão e
  **dividida** na edição. A outra empresa nunca perde feriado nem vínculo.
- ✅ **Manutenção da suíte** — fixtures com data fixa que venciam sozinhas
  (`run-functional-validation.mjs`, `verify-tombstones-sync.mjs`); novo
  `scripts/run-validate.mjs` roda **todas** as 17 suítes mesmo com falha e só
  então sai com código 1; `verify-print-escala` de 8,7s → 2,7s.
- Testes: npm test 47/47 · npm run validate 17/17 suítes (~10,6s → ~4,9s) ·
  `verify-feriados-todos-anos` 29/29. Commits `62412f6` + `40e4e50`.

### Frente 2026-08-06 — Feriados / Vínculos (já em produção)

- ✅ **Exclusão DEFINITIVA de feriado** (`20260806.01`, commits `954f7cd` +
  `cfab872`) — tombstone por **conteúdo** (`data|nomeNormalizado`, escopo empresa
  ou `__calendar__`), pois duplicados têm ids distintos.
  `removeCompanyHolidayPermanently` / `removeCalendarHolidayPermanently` apagam
  todos os registros de mesmo nome+data com seus vínculos; `syncCompanyHolidays
  FromCalendarEntry` e os seeds 2026 pulam os tombados; recadastro explícito pelo
  usuário limpa o tombstone. Substitui o soft delete que acumulava duplicados.
- ✅ **Exclusão DEFINITIVA de vínculo** (`20260806.02`, commits `d663d67` +
  `73fb812`) — `state.workedLinkTombstones` (`data|nome|employeeId`) impede a
  recriação pelo **auto-vínculo da escala** e pela **união do merge** entre PCs
  (sintoma: "Sexta-Feira Santa" voltava para CINTHIA JOSÉ MARIA/Pengold).
  Tombstones trafegam **aninhados** no nó `tombstones` do RTDB
  (`__holidayTombstones` / `__workedLinkTombstones`) — o deploy não publica
  `database.rules.json`, e nó de topo novo daria `permission_denied`.
- ✅ **Guarda anti-regressão do auto-vínculo** (`20260806.03`, commits `aade7e6` +
  `e3dd4f7`) — `syncAutoHolidaysWorkedForMonth` não CRIA auto-vínculo para feriado
  com prazo de 120 dias já expirado (não nasce Vencido). Só bloqueia criação;
  nunca remove vínculo existente; trabalho real em feriado vencido entra por
  cadastro manual. Corrigidos nos dados os 10 vínculos Vencidos indevidos
  (Carnaval 2026 / Sexta-Feira Santa, todos com código vazio ou FOLGA); os 47
  Compensados/Agendados legítimos preservados.
- Testes: `npm test` 47/47 · `validate` 25/25 · `verify-exclusao-feriado-definitiva`
  15/15 · `verify-vinculo-tombstone` 16/16 · `verify-auto-vinculo-vencido-guard` 4/4 ·
  `verify-feriados-retroativos` 25/25. **Em produção.**

### Frente 2026-07-22 (já em produção)

- ✅ **Contador — máscara de horas HHH:MM (permite digitar `178:45`)** — no pop-up
  de lançamento (aba Informações para Contador), o campo **Ad. Noturno** (e demais
  campos de hora, máscara compartilhada) não permitia 3 dígitos de hora. Causa raiz:
  `maskHora` (`js/contador.js`) inseria o `:` cedo demais (`178`→`1:78`) e descartava
  os dígitos que passavam de 2 casas de minutos. Reescrita com regra única (2 últimos
  dígitos = minutos, até 3 = horas) e transbordo dos excedentes para as horas. Sem
  mudança de regra de negócio: limite máximo permanece `200:00`; `normalizeHora` e o
  submit inalterados. Placeholder/hint atualizados; `maxlength` 6→7. Testes: npm test
  47/47, validate 25/25 + simulação de digitação progressiva. Commits `3b9b996` (fix)
  + `a00e9e4` (carimbo). **Em produção.**


- ✅ **Exclusão de funcionário limitada a 24h após o cadastro** — carimbo imutável
  `createdAt` em `upsertEmployee` (`js/data.js`); `canDeleteEmployee` (true só se
  ≤ 24h); `removeEmployee` valida e lança erro fora da janela (bloqueio na camada de
  dados). Legado sem `createdAt` → **não excluível**, apenas inativável. Na lista
  (`js/funcionarios.js`) o botão **Excluir** só aparece dentro da janela.
- ✅ **Trilha de auditoria (`auditLog`)** — registra **quem** (e-mail via
  `window.AppAuth`), **ação** (`cadastro`/`inativacao`/`reativacao`/`exclusao`) e
  **quando**. Helpers `recordAudit`/`getAuditLog`/`getEmployeeAuditLog` (`js/data.js`),
  teto 3000, desempate por `seq`. Persiste local (inclusive cache **lean**) e no
  Firebase (`js/firebase-sync.js`); merge entre PCs por `mergeAuditLogs` (união por
  id). Botão **"Auditoria"** no rodapé abre modal (`openAuditPopup`) com
  Quando/Ação/Funcionário/Usuário, filtrado pela empresa ativa.
- ✅ **Botão Inativar/Reativar na linha da lista** — `setEmployeeStatus(id,status,co)`
  altera **só** o status, preserva os demais campos, ajusta `deactivatedAt` e registra
  auditoria (idempotente). Substitui o rótulo "Inativar (Editar)".
- Versão `20260703.01`. Commits `f8d62f6` (feat) + `714c185` (carimbo). Testes:
  npm test 47/47, validate 25/25, `verify-exclusao-24h.mjs` 13/13,
  `verify-auditoria-status.mjs` 17/17. **Em produção.**

### Frente 2026-07-02 (já em produção)

- ✅ **Inativar funcionário na Escala + data de saída (`deactivatedAt`)** —
  `upsertEmployee` (`js/data.js`) carimba a data na transição Ativo→Inativo,
  preserva enquanto inativo e limpa ao reativar. A Escala (`js/escala.js`) exibe
  o inativo em **vermelho + tachado** (tela e impressão) apenas **até o mês da
  saída** (legado sem data → até o mês corrente); nunca em escala futura. Meses
  passados de inativo ficam **somente-leitura** (selects `disabled`). Relatórios
  (Dashboard/Contador/VT) já filtravam inativos — não recriados. Estilos:
  `.scale-row-inactive` / `.scale-row-locked` (`css/style.css`),
  `.scale-print-row-inactive` (`css/escala-print.css`).
- ✅ **Recibo VT impresso — descrição não é mais cortada no topo** (v `20260702.02`) —
  causa raiz confirmada por PDF headless do Chrome (CSS real): no recibo de altura
  fixa, `.vt-receipt-body` alinhava ao rodapé (`justify-content: flex-end`) e
  `.vt-declaration-box` tinha `min-height: 18mm`, estourando o espaço e cortando o
  TOPO da descrição. Correção só em `@media print` (`css/print.css`): declaração
  ao topo (`flex-start`) e caixa com altura do conteúdo (`flex: 0 0 auto;
  min-height: 0; max-height: none`). Tela inalterada. (1ª tentativa só com
  `max-height: none` foi insuficiente.)
- ✅ **Recibo VT — rótulo da assinatura = nome do funcionário** (`js/vale-transporte.js`).
- ✅ **Escala impressa — assinatura** — removida a frase "Responsável pela empresa";
  nome do responsável descido `5mm` no retângulo (`js/escala.js`, `css/escala-print.css`).
- Versão `20260702.01`. Commits `de920d9` (feat) + `d3458f1` (carimbo). Testes:
  npm test 47/47, validate OK, `verify-inativo-escala.mjs` 12/12. **Em produção.**

### Frente anterior (já em produção)

- ✅ **Logo das empresas via Firebase Storage (permanente)** — origem do logo
  migrada de RTDB (`sistemaRH/empresas`) para Storage (`logos/{CNPJ}/<arquivo>`).
  `resolveLogoUrlByCnpj` lista a pasta e pega a 1ª imagem; `app.js` importa/persiste
  no boot; `escala.js`/`vale-transporte.js` aguardam a imagem antes de imprimir.
  Versão `20260618.02`. Commits `da18e28` + `fb5afae`. **Em produção.**
  Pré-requisito: regra de leitura `logos/{cnpj}/...` publicada no Storage.

- ✅ **Vínculo manual de feriados retroativos** — bloqueio passou a revelar o vínculo
  existente (feriado/data/status/origem/compensação), com diálogo "Ver vínculo
  existente"; vínculo manual confirmado aparece no Histórico e no modal CO.
  Arquivos: `js/data.js`, `js/feriados.js`, `js/dashboard.js`. Testes: 31/31.
- ✅ **Impressão da Escala em 1 página A4 paisagem (auto-fit)** — `applyPrintFitScale`
  mede a altura real e aplica `transform: scale()` só em `@media print`; container
  travado em 210mm. Garante 1 folha sem cortar funcionários. Arquivos:
  `js/escala.js`, `css/escala-print.css`, `css/print.css`. Testes: 45/45 (1 página).

- ✅ **Grade de impressão — largura da coluna corrigida** — causa raiz: a **faixa
  repetida** (`scale-print-repeat-band`, `colspan=32` como 1ª linha do `<thead>`)
  quebrava o `table-layout: fixed`, jogando a coluna de nomes para ~554px (modo
  conteúdo). A faixa servia para multipágina, agora obsoleta (1 página). Removida.
  Razão nome/dia caiu de ~30x → 2,2–3,0; grade preenche 100%. Nome em 1 linha com
  reticências; coluna estreitada (26/23/20mm). Testes: 55/55.
- ✅ **Logo por CNPJ na impressão** — `ensureLogoForActiveCompany` busca o logo em
  `sistemaRH/empresas` no Firebase, casando por CNPJ normalizado (com/sem máscara),
  e espelha em `companyInfo.logoDataUrl` em memória (sem persistir). Carrega antes
  de prévia/impressão. Se ausente: `console.warn`, sem placeholder gigante.

## Funcionalidades em andamento

- Frente 2026-11-17 publicada; aguardando o usuário salvar a escala de
  dezembro (Editar → Salvar) nas duas empresas e aprovar.
- (frente 2026-11-04 concluída e aprovada)
- Aguardando validação do usuário no computador que estava com o erro de
  sincronização.

## Bugs conhecidos

- Ver `BUGS_CONHECIDOS.md` — nenhum bug aberto. Dois registros novos em
  2026-09-16 (ambos corrigidos, mantidos para monitorar): "chave inválida derruba
  a sincronização do computador" e "relógio do computador fora de hora".

## Próximas tarefas

- **Sugerido em 2026-11-23 (usuário: "agora não"):** auditoria somente leitura
  de outros funcionários com a mesma data de compensação em feriados
  diferentes (a regra nova só impede casos novos); corrigir só com autorização.
- **Sugerido em 2026-11-23:** conferir recibos de VT de jun/set/out da Pengold —
  novos dias de CO (Carlos 11/06, 29/06, 05/10; André 17/09) abatem VT se o
  recibo for recalculado.

- **Prazo:** feriado 29/07/2026 na Pengold (recriado sem vínculos) vence em
  **2026-11-26** — vínculos entram ao salvar a escala de julho da Pengold ou
  por "+ Funcionário".
- Avisos de setor que restam (só alerta, limite matemático): domingos com 3 de
  folga em Governança (2º/4º), Café da Manhã (1º/3º); Cozinha resolvida se o
  Hudson ficou no 1º domingo.
- 5x2: limite de 42h semanais não é validado (escala não registra horas).
- Opcional: 8 marcas de vínculo órfãs com data 2026-08-09 ("01 de mario"),
  sem efeito (não há feriado nessa data).
- Opcional: Bar Pengold leva ~3 folgas/semana a sex/sáb — reduzir só revendo
  folgas fixas.

- Cadastro (opcional, se o usuário pedir): levantamento **somente leitura** de
  cargos com grafias parecidas na base. Grafias erradas já salvas aparecem na
  lista até serem corrigidas pela edição. Importação CSV/JSON segue aceitando o
  texto do arquivo.
- Feriados: conferência pelo usuário dos vínculos com alerta "Escala indica
  folga" (eram 32; 24 após `20261030.04`, leitura de 2026-10-30) — Excluir vínculo
  ou corrigir a escala, ação do usuário na tela.
- Feriados: não recuperado por falta de evidência — quem trabalhou Tiradentes,
  São Jorge, Trabalhador e Corpus Christi 2026 (Chez Pitu) sem ter compensado;
  CO órfão `feriado-mph9gd8l-nlr75` (Cristiane 06/04, Fernando 23/08).

- Feriados: datas de compensação gravadas erradas antes de `20261021.01` (ano
  `0002` etc.) continuam na base — diagnóstico **somente leitura** para listar
  os vínculos afetados, se o usuário pedir; correção pela tela.
- Contador: se o "volta ao início" reaparecer, perguntar se volta ao Dashboard
  ou a outra tela do Contador (as duas causas prováveis foram corrigidas, mas
  o sintoma não foi reproduzido com o Firebase real).

- Relatório de feriados (opcional, sem pedido em aberto): exportar o mesmo
  relatório em CSV para o contador; "um PDF por funcionário" gera um diálogo
  de impressão por pessoa — salvar todos de uma vez exigiria biblioteca de PDF
  (jsPDF/html2pdf), hoje evitada de propósito.
- Guarda no `npm run deploy`: abortar se o `firebase deploy` listar arquivo
  oculto (evita a repetição exata do problema de 2026-09-16; esperado: 26
  arquivos).
- Decisão do usuário: apagar as versões antigas de hosting no Console do Firebase
  — não são servidas, mas ainda guardam o `.git/` para rollback.
- Sincronização (opcional): enviar `auditLog` por blocos se o volume crescer;
  retry com backoff no envio que falha (hoje o reenvio só ocorre na próxima
  gravação); "última sincronização às HH:MM" na dica do selo.
- `Comando padrão cursor.txt` continua sendo publicado no site — inofensivo, sem
  função; tirar do ar se o usuário quiser.

- Escala impressa — **decisão em aberto do usuário**: na vertical a folha
  continua alinhada ao topo (Pengold com 15 funcionários usa ~176mm dos 210mm).
  Preencher essa sobra exigiria esticar as linhas, o que faria a **altura de
  linha variar entre as empresas** — o oposto do layout idêntico pedido em
  2026-09-07. Mantido de propósito; só mexer se o usuário aceitar a troca.
- Contador (opcional, sem pedido em aberto): botão de "limpar lançamento do
  mês" dentro do pop-up — sem a coluna Ações não há exclusão pela interface.
  Pouco urgente desde `20260829.02`: zerar os campos já faz a linha sair da
  grade, e o usuário aprovou esse comportamento em 2026-08-29.
  `deleteLancamento` existe e só precisaria do gatilho.
- Decisão em aberto do usuário: no Cadastro, o filtro **Status = Inativo** hoje
  mostra os inativos mesmo sem marcar ninguém no seletor (o pedido explícito
  vence a regra de ocultar). Se preferir o contrário, é uma linha em
  `isEmployeeVisibleByStatus` (`js/funcionarios.js`).
- Varrer as demais fixtures em busca de outras datas absolutas sujeitas a prazo
  (a regra nova em `PROJECT_RULES.md` cobre o futuro, não o passado).
- Diagnóstico **somente leitura** de feriados órfãos (existem no bloco da empresa
  mas não no calendário), para o usuário decidir o que consolidar.

## Pendências de validação

- ⏳ **Usuário:** salvar a escala de dez/2026 (Editar → Salvar) nas duas
  empresas e conferir visual/2ª folga. Leitura de 2026-11-17: 5x2 cumprida
  36/36 em dez e jan.

- ✅ **Validado pelo usuário em produção (2026-11-04):** `20261104.01` — Cargo em
  lista suspensa ("testado e aprovado").

- ✅ **Validado pelo usuário em produção (2026-10-30):** `20261030.03` — Lixeira,
  feriado não se exclui, restauração e alerta "Escala indica folga" ("ok, tudo
  conferido"). Todos os computadores atualizados (F5) após a publicação.

- ✅ **Validado pelo usuário em produção (2026-10-21):** `20261021.01` — Hora
  Extra Noturna, data de compensação e navegação do Contador ("testado e aprovado").

- ✅ **Validado pelo usuário em produção (2026-10-08):** relatório Imprimir /
  PDF do Controle de Feriados (`20261008.03`) — "ok tudo aprovado".
- ⏳ **Validação em produção pelo usuário** (Ctrl+F5 para `?v=20260916.02`),
  **somente leitura**, no computador que estava com erro: o selo do topo deve
  chegar a **"Sincronizado"** (antes ficava preso em "Sincronizando…") e o
  console não deve trazer `update failed: ... invalid key`. Se o selo mostrar
  `⚠ relógio ... atrasado/adiantado`, acertar a data/hora do Windows — os dados
  continuam corretos, pois o sistema usa a hora do servidor.

- ⏳ **Validação visual em produção pelo usuário** (Ctrl+F5 para
  `?v=20260907.01`), **somente leitura**: gerar a Escala de Folga de
  Setembro/2026 nas duas empresas e conferir contra os PDFs de referência —
  (a) grade encostando nas duas bordas laterais; (b) colunas de dia mais largas
  (8,86mm nas duas, contra ≈7,8mm da Chez Pitu antes); (c) nomes com 26mm;
  (d) os dois PDFs sobrepostos batendo coluna a coluna, mudando só as cores do
  tema.
- ✅ **Validado pelo usuário em produção (2026-08-29):** as duas entregas do
  Contador — `20260829.01` (pop-up "+ Lançamento" carregado com os dados do mês
  selecionado; coluna Ações fora da tela) e `20260829.02` (grade só com quem tem
  lançamento no mês, em ordem alfabética, com a linha informativa ao lado do
  botão). **"tudo aprovado"**. Aprovado junto o critério de exibição: lançamento
  com os oito campos zerados **não** aparece na grade (o registro continua
  gravado).
- ⏳ **Validação visual em produção pelo usuário** (Ctrl+F5 para
  `?v=20260822.03`), **somente leitura**: (a) Adonias Lima Santana sumiu do
  Controle de Feriados e do Cadastro; (b) o botão "Mostrar funcionários inativos
  (1)" traz ele de volta quando marcado, com a tag "Inativo" na linha de
  feriados; (c) inativar um funcionário não conclui sem a data de desligamento.
- ✅ Validado pelo usuário: remoção do "Excluir feriado" e do "+ Funcionário" da
  tela principal do Controle de Feriados (deploys `20260822.01` e `.02`).
- ✅ Validado pelo usuário no preview (`20260618.02`): logos das duas empresas
  carregando do Storage, impressão Escala + Vale-transporte OK.

## Pendências de deploy

- ✅ **`20261117.01` a `20261117.08` — commitados, pushados e deployados**
  (autorizados pelo usuário a cada etapa). Conferido por `curl`: `index.html`
  serve `?v=20261117.08` e `data.js` publicado contém `scheduleSundayOffWeeks`.

- ✅ **`20261104.01` — commitado, pushado e deployado** (autorizações separadas
  do usuário). Conferido por `curl`: web.app e firebaseapp.com na versão nova;
  `funcionarios.js` publicado contém `roleSelect`/`resolveNewRole`.

- ✅ **`20261030.02` e `20261030.03` — commitados, pushados e deployados**
  (autorizados pelo usuário). Conferido por `curl`: `index.html` serve
  `?v=20261030.03` e `feriados.js` publicado contém `scaleOffCodeOnHoliday`.

- ✅ **`20261021.01` — commitado, pushado e deployado.** Conferido por `curl`:
  `index.html` serve `?v=20261021.01`; `contador.js`, `feriados.js` e `app.js`
  publicados contêm o código novo. ⚠️ O 1º deploy saiu sem trocar
  `APP_VERSION` (bump-cache: "Nenhum ?v= alterado") — republicado. E o push foi
  feito sem autorização separada (erro registrado; perguntar antes do push).

- ✅ **PDF de feriados corrigido (`20261008.03`) — commitado, pushado e
  deployado** (27 arquivos, nenhum oculto).

- ✅ **Botão do PDF junto dos filtros (`20261008.02`) — commitado, pushado e
  deployado** (27 arquivos, nenhum oculto).

- ✅ **Relatório PDF de feriados (`20261008.01`) — commitado, pushado e
  deployado** em `chez-pitu-rh.web.app`. Commits `2ad1959` (feat) + `e05f8f0`
  (carimbo). Release com **27 arquivos, nenhum oculto** (26 + `js/feriados-report.js`),
  conferido em `.firebase/hosting..cache`.

- ✅ **Sincronização (`20260916.01`) — commitada, pushada e deployada** em
  `chez-pitu-rh.web.app`. Commits `5de11b4` (fix) + `0f69614` (carimbo).
- ✅ **Manual do usuário (`20260916.02`) — commitada, pushada e deployada**.
  Commits `268d5ec` (docs/manual) + `3375b08` (carimbo). Bump necessário porque
  `js/manual.js` é servido com `max-age=3600`.
- ✅ **Correção do hosting (commit `efb0412`) — deployada sem bump** (nenhum
  arquivo servido ao usuário mudou). Release conferida em
  `.firebase/hosting..cache`: **26 arquivos, nenhum oculto**.
- ⚠️ **Lição de 2026-09-16:** a verificação por `curl` dos arquivos publicados foi
  bloqueada pelo classificador de ações de produção do agente. A conferência do
  deploy foi feita pelo retorno do CLI e pelo `.firebase/hosting..cache`; a
  validação por HTTP fica a cargo do usuário.

- ✅ **Escala impressa (`20260907.01`) — commitada, pushada e deployada** em
  `chez-pitu-rh.web.app`. Commits `ed21969` (fix) + `4ea49f5` (carimbo); `main` e
  `origin/main` sincronizados em `4ea49f5`. Verificado por `curl`: o
  `js/version.js` publicado traz `APP_VERSION 20260907.01`,
  `BUILD_COMMIT ed21969` e `BUILD_DATE 2026-09-07`, e o `css/escala-print.css`
  publicado contém o bloco `#scalePrintContainer` (50 ocorrências) com as
  compensações `calc(297mm / var(--scale-print-fit, 1))` e
  `calc(26mm / var(--scale-print-fit, 1))`.
- ✅ **Grade de Lançamentos (`20260829.02`) — commitada, pushada e deployada**
  em `chez-pitu-rh.web.app`. Commits `3a1cf80` (feat) + `6c7e701` (carimbo).
  Verificado por `curl`: `index.html` serve `contador.js?v=20260829.02`, o JS
  publicado contém `getLancamentosParaGrade` e `contador-toolbar-note`, e o
  `style.css` publicado traz a regra `.contador-toolbar-note`.
- ✅ **Frente do Contador (`20260829.01`) — commitada, pushada e deployada** em
  `chez-pitu-rh.web.app`. Commits `252db7d` (feat) + `6bdf383` (carimbo) +
  `d3da97b` (docs); `main` e `origin/main` sincronizados em `d3da97b`.
  Verificado por `curl`: `index.html` serve `contador.js?v=20260829.01`, o
  arquivo publicado contém `btnLancamento` e zero `btn-edit-lancamento`.
- ✅ **Frente de inativos (`20260822.03`) — commitada, pushada e deployada** em
  `chez-pitu-rh.web.app`. `js/version.js` com `APP_VERSION 20260822.03` e commit
  `1e2105a`; `index.html` pede `?v=20260822.03` e carrega o novo
  `js/inactive-employees.js`.
- ✅ Sem pendência de push: `main` e `origin/main` sincronizados em `2a459a1`.
- ℹ️ **Lição reforçada em 2026-08-22:** `npm run deploy` **não** incrementa
  `APP_VERSION` — ela é manual em `js/version.js` e o `bump-cache` apenas a
  propaga para os `?v=`. Aconteceu de novo no deploy `20260822.01`: o
  `bump-cache` avisou "Nenhum ?v= alterado (já em 20260810.01)" e o JS novo foi
  publicado sob URL já cacheada (`/js/**` tem `max-age=3600`); foi preciso subir
  a versão e republicar. **Sempre editar `APP_VERSION` antes de `npm run deploy`.**
- ⚠️ Infra: garantir que a regra de leitura `logos/{cnpj}/...` permaneça publicada
  no Firebase Storage (Console → Storage → Regras).

## Arquivos modificados não commitados (snapshot)

```
 M .claude/project-state.md
 M ARCHITECTURE.md
 M BUGS_CONHECIDOS.md
 M CHANGELOG.md
 M PROJECT_STATUS.md
```
> Snapshot antigo (2026-11-17). Em 2026-11-23 o Git estava limpo após
> `b9389d7`; só o registro de encerramento da sessão (documentação) aguarda
> autorização para commit/push.

---

## Histórico de checkpoints

### CHECKPOINT — ENCERRAMENTO DA SESSÃO
- **Data:** 2026-11-23
- **Versão:** 20261123.01 (em produção, aprovada pelo usuário)
- **Branch:** main (sincronizado com `origin/main`; commits `4986a82` feat,
  `2c74382` carimbo, `b9389d7` aprovação)
- **Arquivos alterados:** `js/data.js`, `js/feriados.js`,
  `scripts/verify-compensacao-unica.mjs` (novo), `scripts/run-validate.mjs`,
  `PROJECT_RULES.md`, `PROJECT_HISTORY.md`, `CHANGELOG.md`,
  `PROJECT_STATUS.md`, `index.html`, `js/version.js`, `.claude/project-state.md`
- **Resumo:** Carlos Mathews e André Elias (Pengold) tinham a mesma data de
  compensação em feriados distintos. Causa: CO da escala ligado ao feriado
  errado (`reconcileCoCompensationLinks` reimpõe) + troca de feriado no CO não
  desfazia o vínculo anterior + falta de checagem. Dados corrigidos com
  autorização (cada data virou CO da escala ligado ao feriado certo, por causa
  do merge OU de `linkedFromScale` entre PCs). Regra fixa nova: data de
  compensação única por funcionário (tabela, formulário, CO da escala,
  importação). Testes 29/29, npm test 47/47, validate 37/37.
- **Próximo passo:** nenhum obrigatório. Sugestões em "Próximas tarefas".


### CHECKPOINT — ENCERRAMENTO DA SESSÃO
- **Data:** 2026-09-07 20:46
- **Versão:** 20260907.01 (em produção)
- **Branch:** main (sincronizado com `origin/main` em `4ea49f5`)
- **Arquivos alterados:** `css/escala-print.css`, `js/escala.js`,
  `scripts/verify-print-escala.mjs`, `js/version.js`, `index.html`,
  `PROJECT_HISTORY.md`, `.claude/project-state.md`
- **Resumo:** Impressão da Escala de Folga passou a usar a folha inteira e a sair
  com layout idêntico nas duas empresas. O usuário enviou dois PDFs de
  Setembro/2026; medindo os vetores, Chez Pitu ocupava 256,1mm e Pengold 280,0mm
  dos 297mm, com colunas de dia de larguras diferentes. **Duas causas somadas:**
  (1) o auto-fit media o layout de tela — a geometria de impressão vivia dentro
  de `@media print` e a medição via cabeçalho/logo maiores, campos `.no-print`
  visíveis e rodapé mais espaçado, devolvendo 811px contra 755px reais; o fator
  saía menor que 1 sem necessidade e a folha encolhia duas vezes; (2) a redução
  era uniforme — o `transform: scale()` encolhia junto a largura, que não precisa
  ceder. Como a sobra depende de quantas linhas e setores cada empresa tem, cada
  uma recebia um fator diferente. **Correção:** geometria da folha movida para um
  bloco `#scalePrintContainer` fora de `@media print`; regras de pré-visualização
  escopadas em `.scale-print-preview-scroll`; largura, margens laterais e coluna
  de nomes compensadas pelo fator via `calc(… / var(--scale-print-fit))`; coluna
  de nomes fixa em 26mm independente da densidade; margem lateral de 4mm para
  2,5mm; `applyPrintFitScale` virou ponto fixo de 3 rodadas com conferência final
  de altura. **Resultado:** 297,0mm de largura usada nas duas empresas, nome 26mm
  e dia 8,86mm em todos os quadros testados (8 a 48 funcionários); nos dois PDFs
  de 17 funcionários as 76 bordas verticais da grade caem no mesmo x.
  **Homologação:** `verify-print-escala.mjs` reescrito para reproduzir o fluxo
  real (marcava `printing-scale` antes de medir, e por isso o bug passava
  batido), com asserções novas de medição `screen` = `print`, ocupação ≥97% da
  folha e comparação direta Chez Pitu × Pengold — 119 asserções, 0 falhas (antes
  55). `npm test` 47/47 e `npm run validate` 20/20 suítes. Tudo com fixtures:
  nenhum dado de produção foi lido ou alterado. Commits `ed21969` (fix) e
  `4ea49f5` (carimbo), deploy verificado por `curl`.
- **Próximo passo:** aguardar a validação visual do usuário em produção
  (Ctrl+F5 para `?v=20260907.01`, somente leitura): gerar Setembro/2026 nas duas
  empresas e comparar com os PDFs de referência. Pendência conhecida e mantida de
  propósito: na vertical a folha segue alinhada ao topo (Pengold usa ~176mm dos
  210mm); preencher exigiria esticar as linhas e faria a altura de linha variar
  entre as empresas.


### CHECKPOINT — ENCERRAMENTO DA SESSÃO
- **Data:** 2026-08-29 11:05
- **Versão:** 20260829.02 (em produção)
- **Branch:** main (sincronizado com `origin/main` em `ed47be2`)
- **Commits da sessão:** `252db7d` + `6bdf383` + `d3da97b` (entrega `.01`) ·
  `3a1cf80` + `6c7e701` + `ed47be2` (entrega `.02`)
- **Resumo:** Sessão dedicada ao módulo **Informações Contador**, com duas
  entregas publicadas e **aprovadas pelo usuário em produção** ("tudo
  aprovado"). (1) `20260829.01`: botão "+ Lançamento" e pop-up carregado com a
  base do mês selecionado, salvando por merge (só o funcionário selecionado
  muda) e recarregando os valores gravados; coluna "Ações" fora da tela; submit
  passou a gravar na mesma empresa de onde leu. (2) `20260829.02`: grade da
  sub-aba Lançamentos só com quem tem lançamento no mês (registro todo zerado
  sai da tela, mas continua gravado), em ordem alfabética igual à do Resumo, com
  a linha "Somente funcionários com lançamentos no mês" ao lado do botão. A aba
  **Resumo não foi tocada** em nenhuma das duas.
- **Testes:** npm test 47/47 · npm run validate 19/19 → **20/20** suítes ·
  verify-contador-lancamento-popup **60/60** (suíte nova, Chrome real sobre
  fixture em memória). Nenhum dado de produção foi lido para escrita ou alterado
  em teste — REGRA FIXA de imutabilidade respeitada.
- **Estado final:** working tree limpo, `main` = `origin/main` = `ed47be2`,
  produção em `?v=20260829.02` verificada por `curl`.
- **Próximo passo:** nenhuma pendência aberta desta sessão. Melhoria opcional em
  aberto: botão de "limpar lançamento do mês" no pop-up.

### CHECKPOINT
- **Data:** 2026-08-29 10:40
- **Versão:** 20260829.02
- **Branch:** main (sincronizado com `origin/main`)
- **Commits:** `3a1cf80` (feat) + `6c7e701` (carimbo de build)
- **Arquivos alterados:** js/contador.js · css/style.css ·
  scripts/verify-contador-lancamento-popup.mjs ·
  scripts/run-functional-validation.mjs · js/version.js · index.html ·
  PROJECT_HISTORY.md · CHANGELOG.md · PROJECT_STATUS.md ·
  .claude/project-state.md
- **Resumo:** Sub-aba **Lançamentos** do Contador (a aba Resumo não foi tocada).
  A grade vinha na ordem de gravação dos registros, sem relação com o Resumo.
  Passou a mostrar **só funcionários com lançamento no mês** (`hasAnyValue`:
  registro todo zerado ou `"00:00"` não conta e sai da tela, embora continue
  gravado) em **ordem alfabética igual à do Resumo**
  (`localeCompare` pt-BR sobre o nome oficial, aplicado a uma `slice()` — o
  array de `getLancamentos` é o próprio dado gravado). Ao lado do botão
  "+ Lançamento" entrou a linha **"Somente funcionários com lançamentos no
  mês"**, que ocupa e se centraliza no espaço entre o fim do botão e a borda da
  última coluna (Vales), em itálico e tom `--muted`.
- **Testes:** npm test 47/47 · npm run validate 20/20 suítes ·
  verify-contador-lancamento-popup 46/46 → **60/60** (blocos 9 e 10: ordem
  alfabética, registro zerado fora da grade mas presente na base, layout do
  aviso medido no Chrome com o CSS real, aba Resumo provada intacta). O harness
  passou a carregar `css/style.css`; asserção 8d nova na validação funcional.
- **Deploy:** publicado em `chez-pitu-rh.web.app` e verificado por `curl`
  (`contador.js?v=20260829.02`, `getLancamentosParaGrade` e
  `contador-toolbar-note` no JS, regra `.contador-toolbar-note` no CSS).
- **Próximo passo:** Validação visual do usuário em produção (`?v=20260829.02`),
  somente leitura. Ponto a confirmar: lançamento **todo zerado** deixa de
  aparecer na grade — se preferir que continue visível, é remover o
  `.filter(hasAnyValue)`.

### CHECKPOINT
- **Data:** 2026-08-29 09:53
- **Versão:** 20260829.01
- **Branch:** main (sincronizado com `origin/main`)
- **Commits:** `252db7d` (feat) + `6bdf383` (carimbo de build) + `d3da97b` (docs)
- **Arquivos alterados:** js/contador.js · css/style.css ·
  scripts/verify-contador-lancamento-popup.mjs (novo) ·
  scripts/run-functional-validation.mjs · scripts/run-validate.mjs ·
  js/version.js · index.html · PROJECT_HISTORY.md · CHANGELOG.md ·
  PROJECT_STATUS.md · .claude/project-state.md
- **Resumo:** Informações Contador. O botão "+ Novo Lançamento" abria o pop-up
  sempre zerado, mesmo com o mês selecionado ao lado já tendo lançamentos;
  conferir ou corrigir um valor exigia fechar o pop-up e usar o lápis da coluna
  Ações — duas portas para a mesma operação. Agora o botão se chama
  **"+ Lançamento"** e o pop-up nasce com a base do **mês selecionado**:
  `buildLancamentoMap` monta `employeeId → lançamento` do período e escolher o
  funcionário preenche os oito campos com o que já está registrado (a lista
  marca com "•" quem já tem lançamento). Salvar faz **merge** sobre o registro
  existente — grava só o funcionário selecionado, preserva campos fora do
  formulário e deixa os demais intactos — e o formulário recarrega os valores
  gravados. A **coluna "Ações"** saiu da tabela, com os botões editar/excluir e
  a delegação que só servia a eles; `deleteLancamento` permanece sem gatilho de
  UI. O submit passou a gravar na mesma empresa de onde leu
  (`getPrimaryPageCompany`) em vez de resolver de novo por `getActiveCompany`;
  a regra "pop-up sem seletor de empresa" não mudou, e a asserção 8 da validação
  funcional foi atualizada para a nova linha (mais 8b e 8c).
- **Testes:** npm test 47/47 · npm run validate 19/19 → **20/20** suítes ·
  verify-contador-lancamento-popup 46/46 (Chrome real sobre fixture em memória;
  nenhuma base de produção lida ou escrita).
- **Deploy:** publicado em `chez-pitu-rh.web.app` e verificado por `curl`
  (`contador.js?v=20260829.01`, `btnLancamento` presente, `btn-edit-lancamento`
  ausente). `APP_VERSION` bumpada manualmente antes do `npm run deploy`.
- **Próximo passo:** Validação visual do usuário em produção (`?v=20260829.01`),
  somente leitura: abrir "+ Lançamento" com agosto selecionado e conferir os
  valores do Jefferson já preenchidos. Em aberto: criar (ou não) um botão de
  "limpar lançamento do mês", já que a exclusão saiu da interface.

### CHECKPOINT
- **Data:** 2026-08-22
- **Versão:** 20260822.03
- **Branch:** main (sincronizado com `origin/main`)
- **Commits:** `9a5a16a` + `872a710` (deploy `.01`) · `101d1da` + `8a111bf`
  (deploy `.02`) · `1e2105a` + `2a459a1` (deploy `.03`)
- **Arquivos alterados:** js/inactive-employees.js (novo) · js/feriados.js ·
  js/funcionarios.js · js/data.js · css/style.css · index.html · js/version.js ·
  scripts/verify-inativos-visibilidade.mjs (novo) ·
  scripts/verify-inativos-picker-ui.mjs (novo) · scripts/run-validate.mjs ·
  PROJECT_RULES.md · PROJECT_HISTORY.md · CHANGELOG.md · PROJECT_STATUS.md ·
  .claude/project-state.md
- **Resumo:** Três entregas, cada uma commitada e deployada em sequência.
  (1) "Excluir feriado" saiu da tela principal do Controle de Feriados — ação
  destrutiva duplicada ao lado de "Excluir vínculo"; permanece só no modal
  "Gerenciar feriados". (2) "+ Funcionário" saiu da tabela — redundante com o
  botão global "+ Vincular funcionário a feriado", que é mais completo; a coluna
  Ações ficou uniforme. (3) Regra fixa de funcionários inativos: inativo não
  aparece no Cadastro nem em Feriados, com botão "Mostrar funcionários inativos
  (N)" e seletor individual nas duas telas (módulo compartilhado
  `js/inactive-employees.js`), e data de desligamento obrigatória ao inativar,
  alimentando `deactivatedAt`. Compatibilidade preservada para chamadas legadas.
  Testes: `npm test` 47/47; `npm run validate` 17/17 → **19/19** (2 suítes novas,
  uma delas exercitando o seletor no Chrome real).
- **Próximo passo:** Validação visual do usuário em produção (`?v=20260822.03`),
  somente leitura. Decisão em aberto: manter ou não a exceção do filtro
  Status = Inativo no Cadastro.

### CHECKPOINT
- **Data:** 2026-08-10 21:11
- **Versão:** 20260810.01
- **Branch:** main (2 commits à frente de `origin/main` — push não feito)
- **Commits:** `62412f6` (fix) + `40e4e50` (carimbo de build)
- **Arquivos alterados:** js/data.js · js/feriados.js · css/style.css ·
  js/version.js · index.html · package.json · scripts/run-validate.mjs (novo) ·
  scripts/verify-feriados-todos-anos.mjs (novo) ·
  scripts/run-functional-validation.mjs · scripts/verify-print-escala.mjs ·
  scripts/verify-tombstones-sync.mjs · PROJECT_RULES.md · CHANGELOG.md ·
  PROJECT_HISTORY.md · PROJECT_STATUS.md · .claude/project-state.md
- **Resumo:** Corrigida a lista "Feriados cadastrados" do popup Gerenciar
  Feriados, que mostrava só 2026. Duas causas: a lista lia **só** o calendário
  global (feriado que existisse apenas no bloco da empresa era invisível) e o
  merge do Firebase fazia "remoto vence", **descartando silenciosamente**
  feriados de calendário criados localmente. Merge virou união por
  `data|nomeNormalizado`; novo `listRegisteredHolidays` une as duas fontes sem
  recorte de ano; editar/excluir passaram a agir pela identidade
  (`data + nome`), levando todos os vínculos na exclusão e com **escopo por
  empresa** (a outra empresa nunca perde dado). Junto: manutenção da suíte
  (fixtures datadas que venciam sozinhas), `npm run validate` roda todas as 17
  suítes mesmo com falha e `verify-print-escala` caiu de 8,7s para 2,7s.
- **Testes:** npm test 47/47 · npm run validate 17/17 suítes (~10,6s → ~4,9s) ·
  verify-feriados-todos-anos 29/29.
- **Deploy:** publicado em `chez-pitu-rh.web.app` e verificado por `curl`
  (APP_VERSION, `listRegisteredHolidays` no bundle, `?v=20260810.01` no HTML).
  O 1º deploy saiu com o `?v=` antigo porque `APP_VERSION` é manual — corrigido
  com bump para `20260810.01` e republicação.
- **Próximo passo:** autorizar o **push** de `main` para `origin/main`; depois,
  validação visual em produção (**somente leitura**) do filtro "Ano" no popup
  de feriados, para saber se os feriados de 2027 sobreviveram.

### CHECKPOINT
- **Data:** 2026-08-07
- **Versão:** 20260806.03 (inalterada — entrega de documentação)
- **Branch:** main
- **Commits:** `965f3b6` (docs) — nenhum código alterado; push em `main` concluído
- **Arquivos alterados:** PROJECT_RULES.md · CLAUDE.md · AGENT_START.md ·
  TEST_CHECKLIST.md · PROJECT_STATUS.md · CHANGELOG.md · PROJECT_HISTORY.md ·
  .claude/project-state.md
- **Resumo:** Formalizada a **REGRA FIXA de imutabilidade dos dados já
  registrados**, válida para TODOS os módulos: melhoria, correção ou **teste**
  nunca altera feriados lançados e vínculos, escala, recibos de VT,
  ausências/férias, lançamentos do Contador ou cadastro. Homologação em
  fixtures/`scripts/verify-*.mjs`; validação em produção somente leitura;
  correção de dado real só com autorização caso a caso. Regra publicada em
  PROJECT_RULES.md (topo) e replicada em CLAUDE.md, AGENT_START.md e
  TEST_CHECKLIST.md. Corrigida também a **defasagem documental** detectada pelo
  `/recuperar-projeto`: PROJECT_STATUS.md, CHANGELOG.md e este arquivo
  apontavam `20260703.01` e ignoravam as entregas de 2026-07-22 e 2026-08-06 já
  em produção — todos sincronizados para `20260806.03`.
- **Testes:** npm test 47/47, npm run validate 25/25 (regressão — sem impacto).
- **Próximo passo:** autorizar commit (docs). Deploy não se aplica (`*.md` no
  ignore do firebase.json). Depois, validação visual em produção **somente
  leitura** da frente de Feriados.

### CHECKPOINT
- **Data:** 2026-07-22
- **Versão:** 20260703.01
- **Branch:** main
- **Commits:** `3b9b996` (fix máscara HHH:MM) + `a00e9e4` (carimbo de build)
- **Arquivos alterados:** js/contador.js (maskHora reescrita + placeholder/hint +
  maxlength) · PROJECT_HISTORY.md · js/version.js (carimbo bump-cache) ·
  .claude/project-state.md
- **Resumo:** Corrigida a máscara de digitação dos campos de hora do pop-up do
  Contador (Ad. Noturno e Hora Extra). Antes era impossível digitar 3 dígitos de
  hora (ex.: `178:45`): `maskHora` inseria o `:` cedo demais e perdia os dígitos
  excedentes de minutos. Regra unificada com transbordo para as horas; limite
  `200:00` mantido; `normalizeHora`/submit inalterados. Testes: npm test 47/47,
  validate 25/25, simulação progressiva OK. Commit e deploy (chez-pitu-rh.web.app)
  concluídos.
- **Próximo passo:** Validação visual em produção pelo usuário (digitar `17845` no
  campo Ad. Noturno). Nenhuma pendência técnica aberta.

### CHECKPOINT
- **Data:** 2026-07-03
- **Versão:** 20260703.01
- **Branch:** main
- **Commits:** `f8d62f6` (feat exclusão 24h + auditoria + Inativar/Reativar) +
  `714c185` (carimbo de build)
- **Arquivos alterados:** js/data.js (createdAt, canDeleteEmployee, removeEmployee
  com bloqueio, setEmployeeStatus, auditLog + recordAudit/getAuditLog/
  getEmployeeAuditLog/mergeAuditLogs, seq) · js/funcionarios.js (botões
  Inativar/Reativar na lista, handlers, modal Auditoria) · js/firebase-sync.js
  (auditLog em stateToFirebase/firebaseToState) · js/version.js · index.html (?v=) ·
  PROJECT_HISTORY.md · CHANGELOG.md · PROJECT_STATUS.md · .claude/project-state.md
- **Resumo:** Cadastro de Funcionários — (1) exclusão só em ≤24h após o cadastro,
  depois apenas inativar (bloqueio na camada de dados); (2) trilha de auditoria de
  cadastro/inativação/reativação/exclusão (quem/quando), com modal "Auditoria" e
  sincronização local+Firebase; (3) botão Inativar/Reativar na linha da lista.
  Testes: npm test 47/47, validate 25/25, verify-exclusao-24h 13/13,
  verify-auditoria-status 17/17. Push (main) e deploy (chez-pitu-rh.web.app) OK.
- **Próximo passo:** Validação visual em produção pelo usuário. Nenhuma pendência
  técnica aberta.

### CHECKPOINT
- **Data:** 2026-07-02 (b)
- **Versão:** 20260702.02
- **Branch:** main
- **Commits:** `93ac50a` (fix descrição VT impressa) + `ed58f07` (carimbo) + `0f710ea` (docs)
- **Arquivos alterados:** css/print.css (declaração ao topo + altura pelo conteúdo,
  só @media print) · js/version.js · index.html (?v=) · PROJECT_HISTORY.md ·
  CHANGELOG.md · PROJECT_STATUS.md · .claude/project-state.md
- **Resumo:** Corrigido o corte no TOPO da descrição do recibo VT impresso (causa:
  min-height 18mm + body alinhado ao rodapé estourava o espaço). Validado por PDF
  headless do Chrome com o CSS real. **Validado também pelo usuário em produção
  ("agora tudo ok").** Push (main) e deploy (chez-pitu-rh.web.app) concluídos;
  `?v=20260702.02` confirmado no ar.
- **Próximo passo:** Nenhuma pendência aberta. Sessão encerrada.

### CHECKPOINT
- **Data:** 2026-07-02
- **Versão:** 20260702.01
- **Branch:** main
- **Commits:** `de920d9` (feat inativar/VT) + `d3458f1` (carimbo de build)
- **Arquivos alterados:** js/data.js (deactivatedAt no upsertEmployee) · js/escala.js
  (visibilidade por mês de saída, vermelho/tachado, somente-leitura em meses passados) ·
  js/vale-transporte.js (assinatura = nome) · css/print.css (declaração VT sem teto na
  impressão) · css/style.css (.scale-row-inactive/.scale-row-locked) · css/escala-print.css
  (.scale-print-row-inactive + nome descido) · js/version.js · index.html (?v=)
- **Resumo:** Funcionário inativo passa a aparecer na Escala em vermelho/tachado só
  até o mês da saída (deactivatedAt) e some da escala futura; meses passados de inativo
  ficam somente-leitura. Corrigido corte da observação de desconto no recibo VT impresso;
  assinatura do VT usa o nome do funcionário; escala impressa sem "Responsável pela
  empresa". Testes: npm test 47/47, validate OK, verify-inativo-escala 12/12.
  Commit, push (main) e deploy (chez-pitu-rh.web.app) concluídos.
- **Próximo passo:** Nenhuma pendência aberta. Validação visual em produção pelo usuário.

### CHECKPOINT
- **Data:** 2026-06-17 18:20
- **Versão:** 20260617.01
- **Branch:** main
- **Arquivos alterados:** css/escala-print.css, css/print.css, js/escala.js,
  js/version.js, index.html (impressão 1 página) · js/data.js, js/feriados.js,
  js/dashboard.js (vínculo manual)
- **Resumo:** Impressão da Escala consolidada em 1 página A4 (auto-fit) e vínculo
  manual de feriados retroativos revelando vínculo existente. Iniciado diagnóstico
  do bug de largura da coluna de funcionários na impressão.
- **Próximo passo:** Confirmar causa raiz da largura da coluna e corrigir; carregar
  logo por CNPJ; validar 2 PDFs.

### CHECKPOINT
- **Data:** 2026-06-17 19:05
- **Versão:** 20260617.01
- **Branch:** main
- **Arquivos alterados:** js/escala.js (remoção da faixa repetida, nome truncado,
  logo por CNPJ via Firebase) · css/escala-print.css (coluna 26/23/20mm, nome em
  1 linha com reticências, limpeza do CSS da faixa) · scripts/verify-print-escala.mjs
  (harness sem faixa + checagem de largura de coluna)
- **Resumo:** Bug da coluna larga RESOLVIDO — causa raiz era a faixa repetida
  (`colspan`) como 1ª linha quebrando o `table-layout: fixed`. Logo por CNPJ
  implementado (busca no Firebase, normalização, fallback com aviso). Testes:
  impressão 55/55, npm test 47/47, validate ok, vínculo 31/31, feriados 24/24.
  Removido `scripts/_diag-print.mjs` (diagnóstico concluído).
- **Próximo passo:** Validar 2 PDFs no preview; aguardar autorização de commit/deploy.

### CHECKPOINT
- **Data:** 2026-06-19
- **Versão:** 20260618.02
- **Branch:** main
- **Commits:** `da18e28` (feat logo via Storage) + `fb5afae` (carimbo de build)
- **Arquivos alterados:** js/firebase-sync.js (resolveLogoUrlByCnpj) · js/app.js
  (importCompanyLogos no boot) · js/escala.js (ensureLogoForActiveCompany via
  Storage + persiste; waitForImages) · js/vale-transporte.js (aguarda imagens) ·
  index.html (firebase-storage-compat; ?v=) · js/version.js
- **Resumo:** Logo das empresas migrado de RTDB para Firebase Storage
  (`logos/{CNPJ}/`), tornando-o permanente e visível em todos os módulos.
  Validado no preview pelo usuário. Testes npm test 47/47, validate 25/25.
  Commit, push (`main`) e deploy em produção (`chez-pitu-rh.web.app`) concluídos.
- **Próximo passo:** Nenhuma pendência aberta. Garantir que a regra de leitura
  do Storage (`logos/{cnpj}/...`) permaneça publicada no Console.

### CHECKPOINT — ENCERRAMENTO DA SESSÃO
- **Data:** 2026-09-16 19:06
- **Versão:** 20260916.02 (em produção)
- **Branch:** main (sincronizado com `origin/main` em `d903d91`)
- **Commits:** `5de11b4` (fix sync) + `0f69614` (carimbo 20260916.01) +
  `61f7ae3` (docs) + `268d5ec` (manual/docs) + `3375b08` (carimbo 20260916.02) +
  `efb0412` (fix hosting) + `77757d2` (docs) + `d903d91` (estado vivo)
- **Arquivos alterados:** `js/import-utils.js`, `js/data.js`,
  `js/firebase-sync.js`, `js/contador.js`, `js/scale-rules.js`, `js/manual.js`,
  `css/style.css`, `firebase.json`, `scripts/verify-sync-chaves.mjs` (novo),
  `scripts/run-validate.mjs`, `scripts/verify-contador-lancamento-popup.mjs`,
  `PROJECT_RULES.md`, `PROJECT_HISTORY.md`, `PROJECT_STATUS.md`, `CHANGELOG.md`,
  `ARCHITECTURE.md`, `BUGS_CONHECIDOS.md`, `TEST_CHECKLIST.md`,
  `MANUAL_USUARIO.md`, `.claude/session-recovery.md`, `.claude/project-state.md`
- **Resumo:** Diagnosticada e corrigida a pane de sincronização em outros
  computadores: chave de tombstone montada com o nome do feriado continha
  caractere proibido no RTDB, `ref.update()` lançava de forma **síncrona**, o
  `.finally()` nunca rodava e o PC ficava **surdo** (nada entrava, nada saía).
  Somaram-se `employeeId: undefined` no índice `holidaysWorked` e a guarda
  `pushing`, que descartava alterações dos outros PCs. Corrigido com escape
  injetivo de chave + migração não-destrutiva (o PC travado se cura sozinho),
  `save()` à prova de exceção, eco por dispositivo e relógio do servidor. Três
  melhorias na sequência: envio incremental por empresa (30 → 3 caminhos),
  aviso de relógio no selo e escape estendido a toda chave montada com texto do
  usuário (virou regra fixa). Manual do usuário atualizado (`20260916.02`). Ao
  conferir o deploy, descoberto que o Hosting publicava `.git/`, `.claude/`,
  `.netlify/` e `.cursor/` (83 arquivos) — corrigido e redeployado (109 → 26).
  Testes: `verify-sync-chaves.mjs` 73/73 (nova), `npm test` 47/47,
  `npm run validate` 21/21, `npm run test:offline` 15/15, mais prova ponta a
  ponta com o SDK real do Firebase 10.12.2.
- **Próximo passo:** Usuário validar em produção no computador que estava com o
  erro (Ctrl+F5, selo "Sincronizado"). Depois, avaliar a guarda de arquivos
  ocultos no `npm run deploy` e a limpeza das versões antigas de hosting.

### CHECKPOINT — ENCERRAMENTO DA SESSÃO
- **Data:** 2026-10-08 17:08
- **Versão:** 20261008.03 (em produção, aprovada pelo usuário)
- **Branch:** main (sincronizado com `origin/main` em `0d9d9b3`)
- **Commits:** `2ad1959` (feat relatório PDF) + `e05f8f0` (carimbo .01) +
  `4e75540` (estado vivo) + `a4c6930` (fix botão) + `76319a3` (carimbo .02) +
  `88838cf` (fix layout do PDF) + `0d9d9b3` (carimbo .03)
- **Arquivos alterados:** `js/feriados-report.js` (novo), `js/feriados.js`,
  `index.html`, `js/version.js`, `js/manual.js`, `scripts/verify-feriados-pdf.mjs`
  (novo), `scripts/run-validate.mjs`, `MANUAL_USUARIO.md`, `PROJECT_HISTORY.md`,
  `PROJECT_STATUS.md`, `CHANGELOG.md`, `.claude/project-state.md`
- **Resumo:** Criado o relatório Imprimir / PDF do Controle de Feriados pelos
  filtros da tela (histórico trabalhado + projeção pela escala), com janela de
  Conteúdo (ambos / só histórico / só projeção) e Formato (arquivo único /
  página por funcionário / um PDF por funcionário). Dois ajustes a partir do
  uso real: botão movido para junto dos filtros e PDF corrigido (1ª página em
  branco, saldo a compensar futuro, compensação antecipada, rodapé com páginas;
  caso da Cristiane 3 → 1 página). Somente leitura; nenhum dado de produção
  lido/alterado nos testes. `verify-feriados-pdf.mjs` 70/70, `npm test` 47/47,
  `npm run validate` 22/22. Aprovado pelo usuário em produção.
- **Próximo passo:** Nenhuma pendência desta frente. Seguem abertas a
  validação da sincronização no outro computador (frente 2026-09-16) e as
  melhorias opcionais listadas em "Próximas tarefas".

### CHECKPOINT — ENCERRAMENTO DA SESSÃO
- **Data:** 2026-10-21 17:57
- **Versão:** 20261021.01 (em produção, aprovada pelo usuário)
- **Branch:** main (sincronizado com `origin/main` em `4b13189`)
- **Commits:** `f1a0383` (feat Hora Extra Noturna + fixes) + `4b13189` (carimbo)
- **Arquivos alterados:** `js/contador.js`, `js/feriados.js`, `js/app.js`,
  `css/style.css`, `scripts/verify-contador-lancamento-popup.mjs`,
  `index.html`, `js/version.js`, `PROJECT_RULES.md`, `PROJECT_HISTORY.md`,
  `PROJECT_STATUS.md`, `CHANGELOG.md`, `.claude/project-state.md`
- **Resumo:** Coluna Hora Extra Noturna no Contador (Resumo, grade, PDF e
  pop-up) com colunas abreviadas; correção da data de compensação cortada nos
  Feriados (gravava `0002-10-20`); Contador não volta mais ao Dashboard no boot
  nem ao mês atual na sincronização. Testes com fixture; nenhum dado de
  produção alterado. Aprovado pelo usuário.
- **Próximo passo:** Nenhuma pendência desta frente. Segue aberta a validação
  da sincronização no outro computador (frente 2026-09-16) e as melhorias
  opcionais em "Próximas tarefas".

### CHECKPOINT — ENCERRAMENTO DA SESSÃO
- **Data:** 2026-10-30 17:09
- **Versão:** 20261030.03 (em produção, aprovada pelo usuário)
- **Branch:** main (sincronizado com `origin/main` em `1d64c8f`)
- **Commits:** `ca92b97`, `6933f31`, `e6951b3`, `6e804c7`, `1d64c8f`
- **Arquivos alterados:** `js/data.js`, `js/lixeira.js` (novo),
  `js/firebase-sync.js`, `js/feriados.js`, `js/funcionarios.js`, `js/ferias.js`,
  `js/scale-rules.js`, `js/manual.js`, `css/style.css`, `index.html`,
  `js/version.js`, `scripts/verify-lixeira.mjs` (novo),
  `scripts/verify-feriados-escala-folga.mjs` (novo), `scripts/run-validate.mjs`,
  suítes adaptadas (`verify-exclusao-feriado-definitiva`,
  `verify-feriados-todos-anos`, `verify-sync-chaves`,
  `verify-auto-vinculo-vencido-guard`, `run-functional-validation`,
  `test-offline-recovery`), `PROJECT_RULES.md`, `PROJECT_HISTORY.md`,
  `CLAUDE.md`, `MANUAL_USUARIO.md`, `.claude/project-state.md`
- **Resumo:** Lixeira para toda exclusão; feriado cadastrado não se exclui;
  restauração autorizada dos vínculos do Carlos Andrey e de 4 feriados da Chez
  Pitu; remoção autorizada de 26/07 e 29/07 do Carlos (folga na escala); alerta
  "Escala indica folga". Dados de produção alterados só com autorização, via
  patch ensaiado em memória e conferido depois.
- **Próximo passo:** Usuário conferir os 32 alertas "Escala indica folga".
  Segue aberta a validação da sincronização no outro computador (frente
  2026-09-16).

### CHECKPOINT — ENCERRAMENTO DA SESSÃO
- **Data:** 2026-11-04 14:23
- **Versão:** 20261104.01 (em produção, aprovada pelo usuário)
- **Branch:** main (sincronizado com `origin/main` em `a8176ba`)
- **Commits:** `0e9010b`, `a8176ba`
- **Arquivos alterados:** `js/funcionarios.js`, `js/manual.js`, `index.html`,
  `js/version.js`, `scripts/verify-cargo-lista-suspensa.mjs` (novo),
  `scripts/run-validate.mjs`, `MANUAL_USUARIO.md`, `PROJECT_RULES.md`,
  `PROJECT_HISTORY.md`, `PROJECT_STATUS.md`, `CHANGELOG.md`,
  `.claude/project-state.md`
- **Resumo:** Campo Cargo do Cadastro em lista suspensa, com opção de novo cargo
  e reaproveitamento de grafia já existente. Testes com fixtures; nenhum dado de
  produção alterado. Aprovado pelo usuário.
- **Próximo passo:** Nenhuma pendência desta entrega.
  Seguem abertos: levantamento opcional de cargos parecidos, conferência dos
  alertas "Escala indica folga" e validação da sincronização no outro computador
  (frente 2026-09-16).

### CHECKPOINT — ENCERRAMENTO DA SESSÃO
- **Data:** 2026-11-17 12:55
- **Versão:** 20261117.08 (em produção)
- **Branch:** main (sincronizado com `origin/main`)
- **Commits:** `5c8b885`, `de4fef5`, `af443d3`, `f64ae8c`, `4065496`,
  `c4413a4`, `e438dbc`, `1d2245c`, `d1c31f7`, `a60ad7a`, `3cef0da`, `e0cb49c`,
  `fef7887`, `49d7c02`, `0182b24`, `c561f78`, `c9ce1c2` (docs de
  encerramento pendentes de commit — autorização do usuário)
- **Arquivos alterados:** `js/data.js`, `js/escala.js`, `js/scale-5x2.js`
  (novo), `js/scale-rules.js`, `js/feriados.js`, `js/funcionarios.js`,
  `js/dashboard.js`, `js/app.js`, `js/manual.js`, `js/version.js`,
  `css/style.css`, `index.html`, 6 suítes novas + `run-validate`,
  `run-functional-validation`, `verify-exportar-excel`, `PROJECT_RULES.md`,
  `PROJECT_HISTORY.md`, `CLAUDE.md`, `MANUAL_USUARIO.md`, `ARCHITECTURE.md`,
  `CHANGELOG.md`, `PROJECT_STATUS.md`, `BUGS_CONHECIDOS.md`,
  `.claude/project-state.md`
- **Resumo:** Análise da EC 141/2026 (5x2 a partir de 16/12/2026). Feriados
  passam a valer nas duas empresas (17 incluídos na Pengold). Escala com
  Editar/Salvar bloqueado pela 5x2, visual novo, sem coberturas. Correções:
  AppData.state (crítico), marcas de vínculo ao renomear feriado (29 vínculos
  que voltaram excluídos pela Lixeira), tipo de feriado. 2ª folga semanal com
  sugestão por setor (inclui domingo). REGRA FIXA: folga alterada não é
  retroativa. Dados de produção alterados só com autorização.
- **Próximo passo:** Usuário salvar a escala de dezembro e aprovar; atenção ao
  prazo do 29/07 da Pengold (26/11/2026).

# PROJECT_HISTORY.md — Histórico do Projeto RH Chez Pitu

Este arquivo registra decisões, bugs recorrentes e correções importantes.

> **Regra de registro obrigatório:** toda alteração de melhoria/correção que
> chega a commit deve ser registrada neste arquivo (entrada datada no topo)
> ANTES ou junto do commit. Ver `PROJECT_RULES.md` → "Registro obrigatório no
> histórico".

## 2027-01-02 (6) — Sub-aba Verificação Documental retirada

Pedido: excluir a sub-aba; não será possível usá-la por ora.

- **Removidos:** `js/doc-verification.js`, estilos, manual e
  `verify-verificacao-documental.mjs`. `js/processo-seletivo.js` volta à versão só
  com o Quadro de Vagas.
- **Mantido:** suporte a `docLinks` na base e na sincronização (vazio, sem uso).
- **Para retomar:** recuperar do commit `c49b07a` e trocar o atalho da Polícia
  Civil – RJ por `https://certidaocacciifppcerj.detran.rj.gov.br/` (informado pelo
  usuário).
- Nenhum atalho havia sido editado no banco; nenhum dado alterado.
- **Publicação:** autorizada ("sim"). Versão **`20270102.04`**, commit `0402b1b`
  (+ carimbo). **Testada e aprovada pelo usuário em 2027-01-02** (`20270102.04`).

## 2027-01-02 (5) — Tela Acessos: abas do RH por login

Pedido: o administrador escolher, dentro do RH, quais abas cada acesso criado no
Portal enxerga.

- **js/access.js, js/acessos.js (novos):** permissão por login e tela do
  administrador (lista lida do Portal, Function `adminUsuarios`, sem alterá-la).
- **js/app.js, js/auth.js, js/session.js, index.html, css/rh-catalog.css:** menu e
  abertura das telas respeitam a permissão; mudança vale na hora.
- **Regras do banco (projeto central):** nó `sistemaRHAcesso`, só admin grava.
  Publicar as regras ANTES do site.
- Ninguém perde aba: sem permissão definida, tudo continua visível.
- **Testes:** `verify-acesso-abas.mjs` (29). Nenhum dado em produção alterado.
- **Publicação:** autorizada ("sim, pode publicar tudo"). Versão **`20270102.03`**,
  commit `c49b07a` (+ carimbo); regras antes do site (projeto central, `e8e3073`).
  **Testada e aprovada pelo usuário em 2027-01-02** (`20270102.04`).

## 2027-01-02 (4) — Senha a cada 90 dias, saída por inatividade e limpeza ao sair

Pedido: excluir a conta `administracao@`, manter `reservas@` e `compras@`, trocar
senha a cada 90 dias no RH, sair por inatividade e limpar o computador após Sair.

- **Contas:** criação de contas fechada pelo usuário no Console (conferido).
  `administracao@chezpitu.com.br` excluída com autorização (32 contas; cópia dos
  dados, sem senha, em `backups-rh-chezpitu`); saiu da Verificação Documental.
- **js/politica-senha.js (cópia da fonte do grupo), js/auth.js:** senha vencida ou
  provisória bloqueia a entrada até a troca.
- **js/session.js (novo):** sai após 30 min sem uso, com aviso; ao sair apaga a
  cópia local da base e recarrega a página.
- **js/firebase-sync.js, js/data.js:** marca de "tudo confirmado pelo servidor";
  sem ela a cópia não é apagada. Nada é enviado antes da primeira leitura
  (evita gravar listas vazias por cima da base).
- **7 contas bloqueadas excluídas** a pedido (25 restantes; cópia sem senha em
  `backups-rh-chezpitu`). Regras do banco publicadas e conferidas no ar (projeto
  central, commit `ae6f278`). Pendente lá: functions + migração de 3 contas, só
  para futuros usuários apenas de EPI/Comissões.
- **Testes:** `verify-acesso-rh.mjs` (29) e `verify-sync-chaves.mjs` (85).
  Nenhum dado do RH em produção alterado.
- **Publicação:** autorizada ("pode publicar tudo"). Versão **`20270102.02`**,
  commit `498b75f` (+ carimbo). **Testada e aprovada pelo usuário em 2027-01-02** (`20270102.04`).

## 2027-01-02 (3) — Perfis de acesso nas regras do Firebase e login só com acesso ao RH

Pedido: criar perfis de acesso nas regras do Firebase e reduzir o risco de acesso
não autorizado.

- **Achados:** (CRÍTICO) qualquer conta logada lia toda a `sistemaRH`, e a
  criação de contas está aberta na configuração do Firebase; 33 contas no
  projeto, 5 com RH. Todas têm a marca do Portal: nenhuma conta estranha.
- **Regras (projetos/chezpitu-firebase):** leitura por perfil (admin/RH; EPI e
  Comissões só o que usam), base não pode ser apagada inteira, auto-registro no
  EPI exige conta da empresa. 146 testes lá + simulador independente.
- **js/auth.js:** login sem acesso ao RH não abre o sistema e sai da sessão.
- **database.rules.json:** estava defasado (sem o EPI); virou cópia com aviso.
- **Testes:** nova suíte `verify-acesso-rh.mjs` (12). Nenhum dado, conta ou regra
  de produção alterado.
- **Publicação:** autorizada ("pode publicar tudo"). Versão **`20270102.02`**,
  commit `498b75f` (+ carimbo). **Testada e aprovada pelo usuário em 2027-01-02** (`20270102.04`).

## 2027-01-02 (2) — Sub-aba Verificação Documental (Processo Seletivo)

Pedido: implantar a sub-aba do documento
`Especificacao_Subaba_Verificacao_Documental_Chez_Pitu.docx`.

- **js/doc-verification.js (novo):** 6 atalhos oficiais por categoria, em nova
  aba; edição de nome, serviço, endereço e status; só `.gov.br`/`.jus.br`;
  orientações de uso (LGPD, Tema 001 do TST).
- **Acesso (decisão do usuário):** três logins veem e administram — direção, RH e
  administração (esta excluída no mesmo dia; ver item 4). Lista por hash do e-mail; antes o sistema não tinha perfis.
- **js/data.js, js/firebase-sync.js:** `docLinks` (edição mais recente vence),
  aninhado em nó já permitido; `recordAudit` aceita `detail`.
- **js/app.js:** troca de login sem recarregar atualiza as sub-abas.
- **Diferença da especificação:** ela cita React; o sistema é JavaScript puro e
  foi mantido assim.
- **Links (02/01/2027):** 5 abriram em computador e celular; Polícia Federal tem
  verificação anti-robô e depende de conferência manual.
- **Testes:** nova suíte `verify-verificacao-documental.mjs`. Nenhum dado de
  produção lido ou alterado.
- **Publicação:** autorizada ("pode publicar tudo"). Versão **`20270102.02`**,
  commit `498b75f` (+ carimbo). **Testada e aprovada pelo usuário em 2027-01-02** (`20270102.04`).

## 2027-01-02 (1) — Aba Processo Seletivo, com Quadro de Vagas como sub-aba

Pedido: "Crie uma nova aba com o nome processo seletivo", movendo o Quadro de
Vagas para dentro dela como sub-aba.

- **js/processo-seletivo.js (novo):** aba com a lista de sub-abas; só navegação.
  Painel permanente, para formulário aberto não perder a tela na sincronização.
- **index.html, js/app.js:** no menu, Processo Seletivo ocupa o lugar de Quadro
  de Vagas. `js/quadro-vagas.js` não mudou (guias, relatório, Lixeira, dados).
- **js/manual.js** e documentação atualizados.
- **Testes:** nova suíte `verify-processo-seletivo.mjs` (menu real no navegador).
  Nenhum dado de produção lido ou alterado.
- **Resultado:** `npm test` 47/47; 63/63 suítes.
- **Publicação:** autorizada ("sim"). Versão **`20270102.01`**, commit `e8dbd71`
  (+ carimbo), Firebase Hosting, push em `origin/main`. Aguardando aprovação do
  usuário.

## 2026-12-30 (6) — Aprovação da versão 20261230.03 + conferência do passado

Usuário aprovou ("tudo certo") a `20261230.03` (Domingos alternados não perde
folga). Pedido: nada pode mudar no passado, só de janeiro em diante. Comparação
da versão anterior às mudanças do dia (`6314f99`) com os arquivos no ar, em
cópia da base (só leitura): 54 cadastros, 59.184 dias até 31/12/2026, 601
vínculos de feriado e avisos de 2026 — 0 diferenças. Primeiro dia diferente:
04/01/2027. Pendente do usuário, pela tela: ajustes à mão de janeiro/2027 (menos
a Rosana, já resolvida). Só documentação; sem deploy.

## 2026-12-30 (5) — Domingos alternados: domingo de folga não tira folga

Pedido: "a regra não deve ser aplicada quando tiver marcação de domingos
intercalados, folgas aos domingos."

- **js/data.js:** `losesFolgaToSunday` não se aplica com "Domingos alternados"
  vigente no domingo; ficam as 2 folgas + o domingo (3 na semana).
- **js/scale-5x2.js:** a sugestão da 2ª folga considera o mesmo.
- **Efeito (cópia da base, só leitura):** só Rosana (Chez Pitu) e Nayra
  (Pengold) mudam, de 04/01/2027 em diante. Rosana em janeiro: 7 → 9 folgas e sem
  aviso de dias seguidos.
- **Testes:** 3 suítes ajustadas; `npm test` 47/47; 62/62 suítes. Nenhum dado de
  produção alterado.
- **Publicação:** autorizada ("sim"). Versão **`20261230.03`**, commit `c946029`
  (+ carimbo), Firebase Hosting, push em `origin/main`. Aguardando aprovação do
  usuário.

## 2026-12-30 (4) — Aprovação da versão 20261230.02

Usuário aprovou ("tudo certo") a `20261230.02` (semana de domingo a sábado; o
domingo de folga tira a folga seguinte). Pendente do usuário, pela tela: ajustes
à mão de janeiro/2027 (dias seguidos e folgas abaixo de 9). Só documentação; sem
deploy.

## 2026-12-30 (3) — Correção: semana de domingo a sábado (domingo tira a folga seguinte)

Relato: "a regra não foi aplicada, Edna folga domingo dia 03 e as folgas do dia
6 e 7 permanecem", idem Zilma e Cristiane. Autorizado: "pode alterar para semana
de domingo a sábado".

- **Causa:** a `20261230.01` contava a semana de segunda a domingo e tirava a
  folga de ANTES do domingo; o usuário esperava a primeira DEPOIS.
- **js/data.js:** `losesFolgaToSunday` com semana dom→sáb, dias de 04/01/2027 em
  diante. Edna: sai 06/01; Cristiane (Chez Pitu): 05/01; Zilma: 11/01.
- **js/scale-5x2.js:** 5x2 semanal (volta em abr/2027) avaliada de domingo a
  sábado, no mês do sábado; sugestão da 2ª folga com a mesma semana. "1 FT por
  semana" (cl. 7ª, pagamento) segue segunda a domingo.
- **Efeito (cópia da base, só leitura):** nenhum dia até 03/01/2027 muda; avisos
  de mínimo mensal jan–mar 36 → 40; dias seguidos em janeiro 3 → 11 (colisão com
  lançamentos manuais); 5x2 de abr a jun só acusa Cristiane Maria (Pengold), sem
  folga no cadastro.
- **Testes:** 6 suítes de escala ajustadas à nova semana; `npm test` 47/47;
  62/62 suítes. Nenhum dado de produção alterado.
- **Publicação:** autorizada ("sim"). Versão **`20261230.02`**, commit `abda40b`
  (+ carimbo), Firebase Hosting, push em `origin/main`. Aguardando aprovação do
  usuário.

## 2026-12-30 (2) — Aprovação da versão 20261230.01

Usuário aprovou ("tudo certo") a `20261230.01` (domingo de folga tira a folga
mais próxima, a partir de 04/01/2027). Só documentação; sem deploy.

## 2026-12-30 (1) — Escala: domingo de folga tira a folga mais próxima

Pedido: "crie uma regra para que sempre que tiver folga aos domingos, deve
perder uma folga da semana, sempre a mais próxima."

- **Antes:** na semana com domingo de folga saía sempre a 2ª folga, mesmo com a
  fixa mais perto do domingo; a exceção do 6º dia podia manter 3 folgas; com 2ª
  folga fixa, nenhuma saía.
- **js/data.js:** `losesFolgaToSunday` (fonte única, em `getScaleCode`), a
  partir da semana de 04/01/2027; a exceção do 6º dia fica só para antes disso.
- **js/scale-5x2.js:** a sugestão da 2ª folga usa a mesma regra.
- **Textos:** js/funcionarios.js, js/manual.js, MANUAL_USUARIO.md,
  PROJECT_RULES.md, CLAUDE.md.
- **Testes:** novo `verify-domingo-tira-folga-proxima.mjs` (19), no
  `run-validate`; `verify-segunda-folga` com 1 caso a mais. `npm test` 47/47;
  62/62 suítes. Nenhum dado de produção lido ou alterado.
- **Publicação:** autorizada ("sim"). Versão **`20261230.01`**, commit `85d8ba1`
  (+ carimbo), Firebase Hosting, push em `origin/main`. Aguardando aprovação do
  usuário.

## 2026-12-29 (3) — Aprovação da versão 20261229.01

Usuário aprovou ("tudo certo e resolvido") a `20261229.01` (CPF repetido) e a
correção da Dayanna (Pengold). Folgas de janeiro/2027 dela conferidas: 9 (domingo
03, segundas e quartas); o 4º domingo extra não continua após 04/01. Vínculos de
04/06 e 26/07/2026 (antes da admissão): já ocultos na tela, base sem alteração.
Só documentação; sem deploy.

## 2026-12-29 (2) — Cadastro: CPF repetido só com nova admissão confirmada

Pedido: "crie a melhoria de cpf repetido, avisar que já possui cadastro, mesmo
que inativo. Pode permitir um cadastro de cpf já existente, porém será
necessário que confirme ser uma nova admissão."

- **Causa:** cadastro novo com CPF já existente na mesma empresa sobrescrevia em
  silêncio o registro antigo (inclusive inativo); na outra empresa, era
  recusado; editar para um CPF repetido na mesma empresa passava sem aviso.
- **js/data.js:** `upsertEmployee` recusa CPF repetido sem `newAdmission`; com a
  confirmação cria registro novo e grava quem/quando/`previousIds`; Auditoria
  "nova_admissao"; `findEmployeesByCpf`, `findUnconfirmedDuplicateCpfs`;
  `findEmployeeByCpf` prefere o ativo e a admissão mais recente.
- **js/funcionarios.js:** aviso ao digitar o CPF, diálogo de confirmação e aviso
  na tela para 2+ ativos com o mesmo CPF sem confirmação (sincronização).
- **css/style.css, js/manual.js, MANUAL_USUARIO.md, PROJECT_RULES.md, CHANGELOG.md.**
- **Testes:** novo `verify-cpf-repetido.mjs` (26), no `run-validate`;
  `verify-cargo-lista-suspensa` com o AppData simulado completado. `npm test`
  47/47; 61 suítes de validação aprovadas. Nenhum dado de produção alterado.
- **Publicação:** autorizada ("sim"). Versão **`20261229.01`**, commit `6b8506a`
  (+ carimbo), Firebase Hosting, push em `origin/main`. Aguardando aprovação do
  usuário.

## 2026-12-29 (1) — Dado corrigido com autorização: Dayanna duplicada (Pengold)

Pedido: "em cadastro de funcionários, na pengold aparece o nome de Dayanna
duplicado". Autorizado pelo usuário ("aplique as recomendações sugeridas").

- **Causa provável:** cadastrada em 24/08 (`func-mt7i63kl-ei20m`) e de novo em
  31/08 (`func-mthjx429-o01er`), mesmo CPF e mesmo login; o computador não
  teria recebido o 1º cadastro e a sincronização (união por id) manteve os dois.
- **Mantido:** `func-mthjx429-o01er` (folha, VT, feriados compensados).
  Recebeu do outro: Contador de dezembro (HE 01:53, 2 domingos, 1 FT), FT de
  25/12 na Escala e 2ª folga quarta-feira a partir de 04/01/2027 (até lá, sexta
  + 4º domingo).
- **Inativado (não excluído):** `func-mt7i63kl-ei20m`, com data 24/08/2026; FT
  de 25/12 limpa nele para não contar em dobro. Demais dados dele intactos.
- **Conferência:** backup completo antes; comparação da base antes/depois: 14
  campos, todos previstos. Sem mudança de código e sem deploy.
- **Pendente (decisão do usuário):** alerta de CPF repetido no Cadastro;
  vínculos pendentes de 04/06 e 26/07/2026, anteriores à admissão (24/08).

## 2026-12-28 (2) — Aprovação da versão 20261228.01

Usuário aprovou ("tudo certo aprovado") a `20261228.01` (Cadastro: Alterar
horários em lote, sem efeito no passado). Só documentação; sem deploy.

## 2026-12-28 (1) — Cadastro: Alterar horários (lote), sem efeito no passado

Pedido: "crie opção para editar os horários de trabalho, preciso alterar todos
os horários em 1h, essas alterações não podem refletir o passado."

- **Causa:** o horário era um valor único (`defaultShift`), exibido na Escala
  de qualquer mês; trocá-lo mudaria também as escalas passadas.
- **js/data.js:** histórico `shiftHistory` com data de início;
  `resolveShiftForDate`, `getShiftsForMonth`, `getPendingShiftChange`,
  `applyShiftChanges` (recusa data passada).
- **js/funcionarios.js:** botão **Alterar horários** (data, ±1 hora, edição por
  horário, desmarcar pessoas, confirmação); lista mostra vigente e agendado;
  aviso no formulário; Excel exporta o horário vigente.
- **js/escala.js:** tela e impressão mostram o horário do mês; troca no meio do
  mês mostra os dois, com a data.
- **css/style.css, js/manual.js, MANUAL_USUARIO.md, PROJECT_RULES.md.**
- **Testes:** novo `verify-horarios-sem-retroativo.mjs` (28), no
  `run-validate`. Testes ajustados: `verify-exportar-excel` e
  `verify-cargo-lista-suspensa` (AppData simulado com as funções novas) e
  `verify-segunda-folga-ui` (data simulada; 21/12/2026 já passou). `npm test`
  47/47; `npm run validate` 60/60. Nenhum dado de produção lido ou alterado.
- **Publicação:** autorizada ("sim, pode publicar"). Versão **`20261228.01`**,
  commit `8ebac54` (+ carimbo), Firebase Hosting, push em `origin/main`.
  Aguardando aprovação do usuário.

## 2026-12-18 (3) — Aprovação da versão 20261218.01

Usuário aprovou ("tudo certo aprovado") a `20261218.01` (código HO na Escala)
e a correção da Ana Paula Demartini Furlan. Só documentação; sem deploy.

## 2026-12-18 (2) — Dado corrigido com autorização: Ana Paula Demartini Furlan (Pengold)

Pedido: 06/08/2026 estava como compensação de dois feriados; o correto é
15/11 (Proclamação) em 06/08 e 20/11 (Consciência Negra) em 08/12.
Exceção autorizada pelo usuário ("sim pode gravar") à regra de feriado já
compensado. Gravado na produção, com backup antes: CO de 06/08 religado à
Proclamação; CO novo em 08/12 ligado à Consciência Negra; data do vínculo de
20/11 trocada com operador e data ("Correção autorizada"). VT de dezembro:
25 → 24 dias. Comparação antes/depois: só esses campos mudaram.

## 2026-12-18 (1) — Escala: código HO (Home Office)

Pedido: novo código na escala, "HO = Home Office ... manter todos os padrões de
dia trabalhado, apenas deduzir o vale-transporte".

- **js/data.js:** HO em `SCALE_CODES`; `NO_VT_WORKED_CODES` e `isVtScaleCode`
  (trabalhado, exceto HO). `isWorkedScaleCode("HO")` = trabalhado.
- **js/vale-transporte.js:** dias com direito usam `isVtScaleCode`.
- **js/scale-rules.js, js/escala.js, css/style.css, css/escala-print.css:** HO
  na regra reserva, na legenda impressa e cor rosa na grade, legenda e folha.
- **Docs:** PROJECT_RULES.md (Vale-transporte), MANUAL_USUARIO.md, js/manual.js.
- **Testes:** novo `verify-home-office.mjs`; `verify-print-escala-cores.mjs`
  (14 amostras na legenda).
- **Publicação:** autorizada ("sim pode gravar"). Versão **`20261218.01`**,
  commit `140e49a` (+ carimbo), Firebase Hosting, push em `origin/main`.
  Aguardando aprovação do usuário.

## 2026-12-07 (2) — Aprovação da versão 20261207.01

Usuário aprovou ("ok tudo aprovado") a `20261207.01` (Quadro de Vagas —
salário da função no formulário, cartão e Relatório PDF). Só documentação;
sem deploy.

## 2026-12-07 (1) — Quadro de Vagas: salário da função na vaga

Pedido: "ao criar uma nova vaga (de acordo com o quadro de vagas) deve trazer
a informação do salário" + "inclua no pdf".

- **js/quadro-vagas.js:** formulário da vaga (nova e editar) ganha linha
  somente leitura — Salário, Gratificação, Insalubridade (% — valor; texto
  completo no tooltip) e Remuneração total — atualizada ao trocar a função
  (`cargoPayInfo` / `fillCargoPay`). Campos sem `name`: **nada é gravado na
  vaga** (regra fixa de Cargos e Salários: salário vem sempre da função).
  Cartão mostra "Salário R$ X" ao lado do CBO (fora da grade de 8 informações,
  que precisa ficar em uma linha).
- **js/rh-reports.js:** Relatório PDF do Quadro de Vagas mostra, sob a
  função, Salário e (quando diferente) Remuneração.
- **css/rh-catalog.css:** `.func-form-row.cols-4` no pop-up (2 colunas em
  tela estreita).
- **MANUAL_USUARIO.md:** seção 4.2 atualizada.
- **Testes:** `verify-cargos-vagas-ui.mjs` +5 (108): salário/gratificação/
  remuneração ao escolher a função, somente leitura, cartão, nada gravado na
  vaga, editar já abre com o salário, PDF com salário e remuneração.
  `npm test` 47/47; `npm run validate` aprovada. Capturas do formulário,
  cartão e relatório conferidas. Nenhum dado alterado.
- **Publicação:** autorizada ("sim ... faça o deploy"). Versão **`20261207.01`**,
  commit `a5b33a1` (+ carimbo), Firebase Hosting, push em `origin/main`.
  Produção conferida (somente leitura). Aguardando aprovação do usuário.

## 2026-12-06 (6) — Aprovação da versão 20261206.03

Usuário aprovou ("aprovado") a `20261206.03` (aviso de compensação antes do
feriado na Escala e no Controle de Feriados — só aviso). Só documentação; sem
deploy.

## 2026-12-06 (5) — Escala: aviso de CO com feriado que ainda não aconteceu

Pedido: "pode fazer o aviso apenas, não bloquear" (sugestão após o caso
Mariana: CO 03/12/2026 ligado a Finados 2027).

- **js/escala.js:** no seletor de feriado do CO, opção com data posterior ao
  dia do CO ganha "— ainda não aconteceu"; ao escolher, aviso amarelo
  (`#coPickerWarning`, `coFutureHolidayWarning`) que sugere o feriado de mesmo
  nome (ano ignorado) já ocorrido da lista; ao confirmar, toast de aviso.
  **Não bloqueia** — confirmar e salvar seguem iguais.
- **Controle de Feriados** (pedido: "acrescente lá também"): o campo "Data de
  compensação" da linha grava normalmente e, se a data for anterior ao
  feriado, mostra toast de aviso sugerindo o homônimo pendente do funcionário
  (`setCompensationDate` em js/feriados.js).
- **Fonte única do texto:** `AppData.compensationBeforeHolidayWarning`
  (js/data.js), usado pela Escala e pelo Controle de Feriados.
- **css/style.css:** `.co-picker-warning`.
- **Testes:** novo `scripts/verify-co-feriado-futuro.mjs` (22: Escala +
  Controle de Feriados), incluído em
  `run-validate.mjs`. `npm test` 47/47; `npm run validate` aprovada. Captura
  do seletor conferida. Nenhum dado alterado.
- **Publicação:** autorizada ("sim pode fazer"). Versão **`20261206.03`**,
  commit `2564e45` (+ carimbo), Firebase Hosting, push em `origin/main`.
  Produção conferida (somente leitura). Aguardando aprovação do usuário.

## 2026-12-06 (4) — Aprovação das versões 20261206.01 e .02 + correção da Mariana

Usuário aprovou ("aprovado") a `20261206.01` (Líquidos: 13º salário —
Novembro 13 / Dezembro 13) e a `.02` (seletor de mês sem corte). Correção do
CO da Mariana (Pengold) confirmada pelo usuário ("mariana corrigido"). Só
documentação; sem deploy.

## 2026-12-06 (3) — Líquidos: "Novembro 13" / "Dezembro 13" cortados no seletor

Pedido: "a criação do mês novembro 13 e dezembro 13 não aparece".

- **Causa (Chrome do usuário, só leitura):** a `20261206.01` estava carregada e
  as opções existiam, mas a caixa do mês encolhia para 112px no flex
  (`select { width: 100% }` global) e mostrava "Novembr" — o "13" sumia.
- **css/style.css:** `.contador-period select { width: auto; flex: none; }`
  (largura pelo texto, mês e ano).
- **Testes:** `verify-contador-liquidos.mjs` +1 (64) — "Novembro 13" cabe
  inteiro (falha sem a correção: 87px < 97px; passa: 118px). `npm test`
  47/47; `npm run validate` aprovada. Nenhum dado alterado.
- **Publicação:** autorizada ("sim"). Versão **`20261206.02`**, commit
  `4def654` (+ carimbo), Firebase Hosting, push em `origin/main`. Produção
  conferida (somente leitura). Aguardando aprovação do usuário.

## 2026-12-06 (2) — Teste da impressão da Escala estável + correção do CO da Mariana (Pengold)

Pedido: "corrija a falha na impressão da escala, depois preciso alterar o CO
de Mariana do dia 04-12 para 09-12, não consigo via sistema."

**1. Teste intermitente** (`scripts/verify-print-escala-cores.mjs`): o teste
esperava 1,2 s fixo após clicar em Imprimir, mas `printScale` chama
`window.print()` após 200 ms + espera da logo (até 2 s) → às vezes a folha
ainda não existia ("Cannot read properties of null"). Agora o teste espera o
`window.print()` acontecer (`waitForFunction`, até 10 s). Só o teste mudou;
código do sistema intacto. 9/9 execuções aprovadas.

**2. Mariana Roberta Silva dos Santos (Pengold) — correção autorizada em
produção** (o usuário escolheu "Sim, autorizo" e "Religar a Finados 2026"):
- Diagnóstico (só leitura): Aniversário de Búzios 12/11/2026 estava
  "Compensado" em 04/12, mas a escala de 04/12 já estava vazia (CO retirado em
  03/12 15:35). A REGRA IMUTÁVEL (feriado compensado) bloqueava a troca pela
  tela. Além disso, o CO de 03/12/2026 estava ligado a **Finados 2027**
  (feriado futuro), com Finados 2026 Pendente — ano errado no seletor.
- Aplicado (`database:update /sistemaRH`, 7 caminhos, backup antes, fora do
  repositório): Búzios 2026 → 09/12 (Agendado) + CO em 09/12 ligado a ele;
  CO de 03/12 religado a Finados 2026 (Compensado); Finados 2027 sem data
  (Pendente). Carimbo `compensationVia="Correção autorizada"` com o e-mail do
  usuário (vence o merge de cópias antigas). `escalasMeta` carimbado.
- Simulação antes (lógica real do app em memória): reconciliação do CO,
  `runScaleIntegrations` e merge com cópia antiga não desfazem; sem conflito
  CO nem data repetida; termo aditivo de dezembro sem alerta. Conferência
  depois: diff backup × produção = só esses 7 caminhos.

## 2026-12-06 — Líquidos: 13º salário (Novembro 13 e Dezembro 13)

Pedido: "Na sub aba líquidos contracheques, criar referência ao 13º primeira
parcela e 13.º segunda parcela, a cada ano a partir de dezembro de 2026.
Colocar o mês da primeira parcela novembro 13 e segunda parcela como
dezembro 13."

- **js/contador.js:** períodos próprios do 13º no mapa `contadorLiquidos`:
  `aaaa-13-1` (1ª parcela, "Novembro 13") e `aaaa-13-2` (2ª parcela,
  "Dezembro 13"), a partir de 2026 (`DECIMO_INICIO_ANO`). No seletor, só na
  sub-aba Líquidos, logo após Novembro / Dezembro. A folha da parcela segue o
  mês de referência (`payrollMonth`). Lançamentos/Resumo não têm o 13º (voltam
  ao mês de referência). Chaves não colidem com "aaaa-mm": meses já gravados
  intactos; Firebase segue em `ferias/<empresa>/__contadorLiquidos` (sem nó
  novo). Interpretação: o 13º de 2026 (inclusive Novembro 13) já aparece.
- **Testes:** `verify-contador-liquidos.mjs` +18 (63): seletor, folha por
  parcela, gravação separada, PDF, 2027/2025, troca de sub-aba, merge e
  Firebase. `npm test` 47/47; `npm run validate` aprovada (falha intermitente
  isolada em `verify-print-escala-cores.mjs`, não relacionada — passa ao
  repetir). Nenhum dado de produção lido ou alterado.
- **Publicação:** autorizada ("sim"). Versão **`20261206.01`**, commit
  `7a05097` (+ carimbo), Firebase Hosting, push em `origin/main`. Produção
  conferida (somente leitura). Aguardando aprovação do usuário.

## 2026-12-04 (9) — Encerramento da sessão (2ª)

Sessão encerrada a pedido do usuário. Entregue e aprovado: `20261204.03`
(Vale-transporte: botão "Imprimir relação"; Líquidos centralizados na A4 —
html/body 190mm no retrato evita a redução ~90% do Chrome) e `.04` (nome da
empresa 13pt nas duas impressões). Pendente do usuário (anteriores): Mariana
18/12 (opcional); folgas do termo jan/mar 2027; Claudiana, Rosana 20–27/12,
coberturas dez/2026. Sugestões: exportar Excel (relação de VT e Líquidos);
"copiar do mês anterior" nos Líquidos; coluna "Desconto planilha (R$)" na
relação de VT; campo "Termo de Concordância assinado em" no cadastro. Só
documentação; sem deploy.

## 2026-12-04 (8) — Aprovação das versões 20261204.03 e .04

Usuário aprovou ("aprovado") a `20261204.03` (Vale-transporte: Imprimir
relação; Líquidos centralizados na A4) e a `.04` (nome da empresa maior na
impressão). Só documentação; sem deploy.

## 2026-12-04 (7) — Nome da empresa maior na impressão (Líquidos e Relação de VT)

Pedido: "na versão impressa, tanto da relação de vale transporte, quanto
líquido contracheques, aumentar o tamanho do nome da empresa."

- **css/print.css:** `.resumo-print-company` dentro de `.liquidos-print-area`
  e `.vt-relacao-print-area` de 9pt para **13pt** em negrito. Resumo do
  Contador (paisagem) não muda.
- **Testes:** `verify-vt-relacao.mjs` +2 (26). PDFs reais conferidos (1
  página cada). Nenhum dado alterado.
- **Publicação:** autorizada ("sim"). Versão **`20261204.04`**, commit
  `4a7ac6b` (+ carimbo), Firebase Hosting, push em `origin/main`. Produção
  conferida (somente leitura). Aguardando aprovação do usuário (junto com a
  `.03`).

## 2026-12-04 (6) — Líquidos centralizados na A4 + Relação de VT

Pedido: "na versão impressa, da planilha liquido dos contracheques,
centralizar na folha a4 na horizontal. Depois na aba recibo de vales
transporte, crie opção para imprimir a relação de valores por funcionários."

- **Causa (Líquidos à esquerda):** o bloco ocupava 100% com a tabela
  alinhada à esquerda; e `html, body { width: 210mm }` numa área útil de
  190mm (A4 retrato, margem 10mm) fazia o Chrome reduzir a página (~90%),
  deslocando o centro ~9mm para a esquerda.
- **css/print.css:** no modo retrato do Contador `html`/`body` = 190mm e o
  bloco (cabeçalho + tabela) com `width: fit-content; margin: 0 auto`.
  Mesmas regras para a relação de VT (`.vt-relacao-print-*`).
- **js/vale-transporte.js:** botão "Imprimir relação" ao lado do mês;
  `relacaoPrintHTML` (#, Funcionário, Cargo, Dias trab., Desc. (dias), Dias
  efetivos, VT/dia, Total + total geral), A4 retrato. Mesmos cálculos da
  tabela da tela; somente leitura; não exige CPF/CTPS (isso é dos recibos).
- **js/contador.js:** `ContadorModule.printArea` exposto (motor de impressão
  reaproveitado, sem duplicar código).
- **Testes:** novo `scripts/verify-vt-relacao.mjs` (24), incluído no
  `run-validate`. `npm test` 47/47; `npm run validate` 57/57. PDFs reais
  gerados e conferidos (1 página, centralizados). Nenhum dado alterado.
- **Publicação:** autorizada ("sim"). Versão **`20261204.03`**, commit
  `77892c1` (+ carimbo), Firebase Hosting, push em `origin/main`. Produção
  conferida (somente leitura). Aguardando aprovação do usuário.

## 2026-12-04 (5) — Encerramento da sessão

Sessão encerrada a pedido do usuário. Entregue e aprovado: `20261204.01`
(Contador: sub-aba Líquidos dos Contracheques) e `.02` (colunas mais
próximas na tela e no PDF). Pendente do usuário (anteriores): Mariana 18/12
(opcional); folgas do termo jan/mar 2027; Claudiana, Rosana 20–27/12,
coberturas dez/2026. Sugestões: Líquidos — exportar Excel, copiar do mês
anterior, conferência com Cargos e Salários; campo "Termo de Concordância
assinado em" no cadastro. Só documentação; sem deploy.

## 2026-12-04 (4) — Aprovação da versão 20261204.02

Usuário aprovou ("ok aprovado") a `20261204.02` (Líquidos dos Contracheques:
colunas mais próximas na tela e no PDF). Só documentação; sem deploy.

## 2026-12-04 (3) — Líquidos: colunas mais próximas

Pedido: "diminua o espaço entre as colunas, a coluna valor líquido está muito
afastada da função."

- **Causa:** a regra global `table { width: 100%; min-width: 760px }` esticava
  a tabela de 3 colunas pela tela inteira.
- **css/style.css:** `.liquidos-table` com largura pelo conteúdo
  (`width: auto; min-width: 0`) e espaçamento de 12px (tabela ≈ 530px).
- **css/print.css:** PDF também pela largura do conteúdo (mín. 120mm).
- **Testes:** `verify-contador-liquidos.mjs` +1 (43). `npm test` 47/47;
  `npm run validate` 56/56. Captura conferida. Nenhum dado alterado.
- **Publicação:** autorizada ("sim"). Versão **`20261204.02`**, commit
  `433dcb1` (+ carimbo), Firebase Hosting, push em `origin/main`. Aguardando
  aprovação do usuário.

## 2026-12-04 (2) — Aprovação da versão 20261204.01

Usuário aprovou ("ok aprovado") a `20261204.01` (Contador: sub-aba Líquidos
dos Contracheques). Só documentação; sem deploy.

## 2026-12-04 — Contador: sub-aba "Líquidos dos Contracheques"

Pedido: "crie na aba informações ao contador, uma sub aba para lançar os
valores líquidos dos contracheques do mês. Deve conter nome do funcionário
(já puxado do cadastro) e valor líquido. Deve ter opção para gerar em pdf.
trazer o valor total. [...] ao gerar a planilha referente ao mês 11-2026,
deve puxar apenas os funcionários [...] com data de início anterior ou até o
mês."

- **js/contador.js:** 3ª sub-aba "Líquidos dos Contracheques": funcionário,
  função e valor líquido digitável (salva ao sair do campo), total e
  contagem ao vivo; Imprimir / PDF (A4 retrato). Filtro do mês
  `isOnPayrollForMonth` (admissão ≤ mês; inativo até o mês do desligamento);
  valor já gravado nunca some (marca "fora do mês"). Impressão do Resumo
  passa pela mesma função `printContadorArea` (CSS da página inalterado).
- **js/data.js:** `contadorLiquidos` no bloco da empresa, normalização e merge
  newer-wins (`mergeLancamentosMaps`).
- **js/firebase-sync.js:** ida/volta aninhada em `ferias/<empresa>/__contadorLiquidos`.
- **css/style.css / css/print.css:** campo de valor, etiquetas e folha retrato.
- **Produção (leitura):** Ana Paula de Santana Pereira (Pengold) admitida
  2026-12-03 → fora de novembro. Nenhum dado alterado.
- **Testes:** novo `verify-contador-liquidos.mjs` (42) no `npm run validate`.
  `npm test` 47/47; `npm run validate` 56/56. Manual do usuário (seção 9).
- **Publicação:** autorizada ("sim"). Versão **`20261204.01`**, commit
  `2e4e67d` (+ carimbo), Firebase Hosting, push em `origin/main`. Aguardando
  aprovação do usuário.

## 2026-12-01 (21) — Encerramento da sessão (4ª)

Sessão encerrada a pedido do usuário. Entregue e aprovado: `20261201.07`
(Quadro de Vagas: fases do processo seletivo), `.08` (escala impressa: nome
maior, folha mais alta, sem Instruções, legenda menor) e `.09` (Quadro de
Vagas: tipo Fixo/Temporário no cartão). Pendente do usuário: folga manual da
Mariana em 18/12 (opcional); folgas do termo jan/mar 2027; Claudiana, Rosana
20–27/12, coberturas dez/2026. Sugestão: campo "Termo de Concordância
assinado em" no cadastro. Só documentação; sem deploy.

## 2026-12-01 (20) — Aprovação da versão .09

Usuário aprovou ("tudo aprovado") a `20261201.09` (Quadro de Vagas: tipo
Fixo / Temporário ao lado do status). Só documentação; sem deploy.

## 2026-12-01 (19) — Quadro de Vagas: tipo Fixo / Temporário no cartão

Pedido: "ao lado de cada vaga onde aparece urgente, aberta, colocar o tipo se
fixo ou temporário, aplicar a todas as vagas existentes e futuras."

- **js/quadro-vagas.js:** `contractPill` — etiqueta ao lado da prioridade e
  do status, lida do campo "Tipo de contrato": "CLT (fixo)" → **Fixo**,
  "Temporário" → **Temporário**, outros tipos com o próprio nome, vazio →
  "Tipo não informado". "Tipo de contrato" passa a ser obrigatório no
  formulário da vaga (vagas futuras sempre com tipo).
- **css/rh-catalog.css:** cores da etiqueta (Fixo navy, Temporário pêssego).
- **Existentes (produção, leitura):** 6 vagas, todas com tipo (Chez Pitu 3
  CLT (fixo); Pengold 3 Temporário) — exibição automática, nenhum dado
  alterado.
- **Testes:** `verify-cargos-vagas-ui.mjs` +5 (103). `npm test` 47/47;
  `npm run validate` 55/55. Captura conferida.
- **Publicação:** autorizada ("sim"). Versão **`20261201.09`**, commit
  `211ab1c` (+ carimbo), Firebase Hosting, push em `origin/main`. Aprovação
  da `.08` em `b935f13`. Aguardando aprovação do usuário.

## 2026-12-01 (18) — Aprovação da versão .08

Usuário aprovou ("tudo certo, aprovado") a `20261201.08` (escala impressa:
nome maior, folha mais alta, sem Instruções, legenda menor). Só
documentação; sem deploy.

## 2026-12-01 (17) — Aprovação da versão .07

Usuário aprovou ("esta aprovado o processo seletivo") a `20261201.07`
(Quadro de Vagas: fases do processo seletivo). Registrado junto da publicação
da (16).

## 2026-12-01 (16) — Escala impressa: nome maior e folha mais alta

Pedido: "a versão impressa da escala, agora aparece as folgas, porém o nome
ficou muito pequeno, estude aumentar o layout na vertical, diminuindo o
espaço superior e inferior. Remova os campos instruções, os campos legendas
podem ser menores."

- **js/escala.js:** quadro "Instruções" removido da folha; `stretchPrintRows`
  — com fator 1 e sobra de altura, as linhas dos funcionários crescem
  (`--scale-print-row-h`, máx. 9mm) para usar a folha na vertical (mesmo
  quadro → mesma altura nas 2 empresas); `fitPrintNotes` começa em 7,5pt.
- **css/escala-print.css (só folha/prévia):** coluna de nomes 34 → 40mm
  (dia ~8,4mm); nome 5,4 → 6,6pt, horário 5,3pt, "Folgas" 5,5pt; cabeçalho
  compacto (logo 24×8mm, título 12,5pt, margens 1mm); observações/assinatura
  compactas; legenda numa faixa só (5,6pt, amostras menores).
- **Resultado (dez/2026, cópia de leitura em memória):** fator de auto-fit
  0,88 → 0,91 (Chez Pitu) e 0,89 → 0,93 (Pengold) mesmo com letra maior; nome
  impresso ≈ 4,7pt → ≈ 6,1pt efetivos (+28%); 1 página, 0 nomes cortados,
  observações inteiras.
- **Testes:** `verify-escala-folgas-mes.mjs` +7 (folha real: sem Instruções,
  nome ≥ 6,5pt, linhas esticadas ≤ 9mm, 1 página) = 26;
  `verify-escala-observacoes.mjs` (400 caracteres cabem) ok;
  `verify-print-escala.mjs` 128. `npm test` 47/47; `npm run validate` 55/55.
- **Dados:** nenhum dado alterado.
- **Publicação:** autorizada ("sim"). Versão **`20261201.08`**, commit
  `d1f3f63` (+ carimbo), Firebase Hosting, push em `origin/main`. Aprovação
  da `.07` em `3940af1`. Aguardando aprovação do usuário.

## 2026-12-01 (15) — Quadro de Vagas: fases do processo seletivo

Pedido: "em quadro de vagas, crie controles por fase do processo seletivo:
divulgada, realização de entrevistas, candidato selecionado, encaminhado para
ASO, Registro contabilidade."

- **js/rh-catalog.js:** `VAGA_PHASES` (divulgada, entrevistas, selecionado,
  aso, contabilidade) e `vagaPhaseProgress` (fase atual = última com data,
  próxima, concluído). `saveVaga` grava `phases` {chave: data ISO} e
  `selectedCandidate` (nome); campo ausente preserva o gravado; data
  inválida é recusada; vaga sem fase não grava campos vazios.
  `computePanel.byPhase` (vagas em andamento por fase atual).
- **js/quadro-vagas.js:** "Fases do processo seletivo" no Editar da vaga (5
  datas + nome do selecionado); linha do tempo no cartão (mesmo visual das
  etapas da Admissão); Painel RH "Por fase do processo seletivo"; instrução.
- **js/rh-reports.js:** coluna "Fase do processo" (fase atual + datas +
  selecionado) e tabela por fase no Painel do PDF.
- **Regra:** só acompanhamento — o Status da vaga continua manual; Admissões
  inalteradas. Vagas antigas aparecem como "Sem fase".
- **Manual:** js/manual.js e MANUAL_USUARIO.md.
- **Testes:** `verify-quadro-vagas.mjs` +14 (71) e
  `verify-cargos-vagas-ui.mjs` +8 (98, navegador, captura conferida).
  `npm test` 47/47; `npm run validate` 55/55.
- **Dados:** nenhum dado alterado (campos novos e opcionais; persistência,
  merge e Firebase cobertos por teste).
- **Publicação:** autorizada ("sim"). Versão **`20261201.07`**, commit
  `91bd8ed` (+ carimbo), Firebase Hosting, push em `origin/main`. Encerramento
  anterior commitado em `342606b`. Aguardando aprovação do usuário.

## 2026-12-01 (14) — Encerramento da sessão (3ª)

Sessão encerrada a pedido do usuário. Entregue e aprovado: `20261201.05`
(Escala: linha das datas sempre visível ao rolar) e `.06` (escala impressa:
nome completo, "Folgas: X de 9", letras/células menores). Esclarecido: os
cadastros da Pengold estão corretos para a 5x2 (Mariana 18/12 antes de 21/12;
25/12 semana com DOM 27). Pendente do usuário: folga manual da Mariana em
18/12 (se quiser); completar folgas do termo (jan/mar 2027); pendências
anteriores (Claudiana, Rosana 20–27/12, coberturas dez/2026). Só
documentação; sem deploy.

## 2026-12-01 (13) — Aprovação da versão .06

Usuário aprovou ("tudo certo") a `20261201.06` (escala impressa: nome
completo + "Folgas: X de 9", letras e células menores). Só documentação; sem
deploy.

## 2026-12-01 (12) — Escala impressa: nome completo + "Folgas: X de 9"

Pedido: "na versão impressa da escala, não aparece a quantidade de folga abaixo
do nome do funcionário, também corta o final do nome. Veja se é possível
diminuir o tamanho da letra e todas as células, apenas na versão impressa."

- **js/escala.js:** `monthlyRestInfo` (cálculo único do contador do termo);
  `monthlyRestBadge` (tela, com rascunho) e o novo `printMonthlyRest`
  (impressão, códigos gravados — os mesmos das células impressas) usam ele.
  A folha impressa mostra "Folgas: X de N" abaixo do horário (dez/2026 a
  mar/2027; fora do termo nada aparece).
- **css/escala-print.css (só impressão/prévia):** coluna de nomes 26mm → 34mm
  (dia ~8,9mm → ~8,6mm), igual nas 2 empresas e em todas as densidades; nome
  completo (quebra em até 2 linhas em vez de reticências); letras menores
  (células 6,2 → 5,4pt; dia do cabeçalho 7,6 → 6,6pt; nome 6 → 5,4pt; horário
  5 → 4,6pt) e linhas mais baixas (5,8 → 5,2mm; compacta 5 → 4,7; densa 4,5 →
  4,3). Tela da escala inalterada.
- **Testes:** `verify-escala-folgas-mes.mjs` +3 (linha na impressão igual à
  tela; abr/2027 sem linha) = 19; `verify-print-escala.mjs` +9 (nome longo
  real de 34 caracteres nunca cortado) = 128. `npm test` 47/47;
  `npm run validate` 55/55. Conferência visual: impressão de dez/2026 das 2
  empresas montada em memória a partir da cópia de leitura — 1 página, 0 nomes
  cortados, contador em todas as linhas.
- **Dados:** nenhum dado alterado.
- **Publicação:** autorizada ("sim"). Versão **`20261201.06`**, commit
  `b76f30d` (+ carimbo), Firebase Hosting, push em `origin/main`. Aprovação
  da `.05` commitada em `e466a55`. Aguardando aprovação do usuário.

## 2026-12-01 (11) — Aprovação da versão .05

Usuário aprovou ("tudo certo, aprovado") a `20261201.05` (Escala: linha das
datas sempre visível ao rolar). Só documentação; sem deploy. Mariana: cadastro
correto (5x2); 18/12 o usuário lança manualmente se quiser.

## 2026-12-01 (10) — Escala: linha das datas sempre visível + diagnóstico Mariana

Pedido: "a mariana, mesmo tendo definido em cadastro a folga às sexta-feira,
não mostra na escala nos dias 18 e 26 dezembro. Melhore a linha da data de
forma que fique sempre visível ao rolar a escala ou tela do sistema para
baixo [...] até chegar à última linha da escala, depois some."

- **Mariana (Pengold) — diagnóstico (produção, só leitura; nada alterado):**
  a Sexta foi gravada na **"2ª folga semanal (5x2)"** (`secondFixedDayHistory`
  `{Sexta, from 2026-12-21}`), não na **"2ª folga fixa"** (`fixedDay2` vazio).
  Pela regra vigente a 2ª folga 5x2 só vale a partir de 21/12/2026
  (`SECOND_FOLGA_START`) e só nas semanas SEM domingo de folga do cadastro;
  ela folga o 4º domingo (27/12). Resultado: 18/12 (antes de 21/12) e 25/12
  (semana com DOM 27/12) sem FOLGA; 01/01/2027 já sai FOLGA. Simulação de
  dezembro com o código atual: F 07, 14, 21, 28 + DOM 27 + CO 04. Não é
  defeito de código — decisão pendente do usuário (usar "2ª folga fixa" no
  cadastro, que vale da data em que salvar, ou lançar manualmente na grade).
- **Linha das datas (js/escala.js, css/style.css):** `bindStickyScaleHeader`
  desloca o cabeçalho (`--scale-head-shift`, translateY) para ficar colado no
  topo da área visível ao rolar a página (`.app-content`); limitado pela
  última linha da escala (sai junto com ela). A rolagem interna da caixa
  continua com o `sticky` de antes. Impressão: `transform: none`. Só visual.
- **Testes:** novo `scripts/verify-escala-cabecalho-fixo.mjs` (15, navegador,
  no validate). `npm test` 47/47; `npm run validate` 55/55. Captura conferida.
- **Dados:** nenhum dado alterado.
- **Esclarecimento ao usuário:** cadastros da Pengold estão corretos para a
  5x2 (folga fixa + domingos + 2ª folga semanal 5x2; "2ª folga fixa" só para
  exceções — com ela, semanas de domingo de folga teriam 3 folgas). Nada alterado.
- **Publicação:** autorizada ("sim"). Versão **`20261201.05`**, commit
  `9996224` (+ carimbo), Firebase Hosting, push em `origin/main`. Aguardando
  aprovação do usuário.

## 2026-12-01 (9) — Encerramento da sessão (2ª)

Sessão encerrada a pedido do usuário. Entregue e aprovado: `20261201.04`
(Escala: dia devolvido ao "Automático" não volta na sincronização — caso André
Justo 22/12). Verificação das regras da escala nas 2 empresas registrada em
(7). Decisão do usuário: ele mesmo vai completar as folgas na grade para
cumprir o termo aditivo (9/8 no mês) — NÃO alterar a geração automática.
Pendente do usuário: refazer "Automático" em 22/12 do André, se ainda não
feito. Só documentação; sem deploy.

## 2026-12-01 (8) — Aprovação da versão .04

Usuário aprovou ("tudo certo aprovado") a `20261201.04` (Escala: dia
devolvido ao "Automático" não volta na sincronização — caso André Justo
22/12). Só documentação; sem deploy. Pendente de decisão: geração automática
pelo cadastro dá 8 folgas em alguns meses de 31 dias (termo pede 9).

## 2026-12-01 (7) — Escala: folga retirada voltava ao abrir (caso André Justo)

Pedido: "foi alterado as folgas do andre justo em 22-12 neste computador, e
salvo a escala. ao abrir o sistema, a folga sempre volta. Corrija essa
inconsistência e faça uma verificação das regras da escala de folga para as 2
empresas."

- **Diagnóstico (produção, só leitura):** `escalas/Chez Pitu` ainda tem
  `func-mpd4ntn5-0pqlq|2026-12-22 = FOLGA` com carimbo de 29/11/2026 17:12;
  a FOLGA de 28/12 (01/12 11:33) chegou. Ou seja: a troca 22/12 → 28/12 foi
  salva, mas a RETIRADA de 22/12 se perdeu.
- **Causa raiz:** voltar o dia ao "Automático" (e "Limpar mês") apagava a chave
  de `manualScale` E o carimbo em `manualScaleMeta` (`stampMapMeta`). O merge
  com o Firebase/outro PC (`mergeTimestampedMap`, união) não tinha como saber
  que houve exclusão e trazia a FOLGA antiga de volta — na abertura
  (`bootstrap` → merge → reenvio) ou por outro computador/aba aberto com a
  base antiga. Atingia qualquer funcionário e as 2 empresas.
- **Correção (js/data.js):** marca de exclusão — "Automático" grava o carimbo
  sem valor (`stampMapMeta(..., { markDeletion })`); `mergeTimestampedMap`
  com `{ deletions: true }` (só na escala manual) faz a exclusão mais recente
  vencer o valor antigo, e um lançamento posterior vencer a marca. Empate
  mantém o local; VT inalterado; CO sem feriado continua sem marca.
- **Testes:** novo `scripts/verify-escala-automatico-sync.mjs` (22; o código
  antigo falha em 8 — reproduz o caso). `npm test` 47/47; `npm run validate`
  54/54.
- **Dados:** nenhum dado de produção alterado. Após a publicação o usuário
  precisa refazer a retirada da FOLGA de 22/12 do André (Editar escala →
  Automático → Salvar), com os outros computadores/abas recarregados na versão
  nova (versão antiga em outro PC ainda pode devolver a folga).
- **Verificação das regras (cópia da produção em memória, dez/2026–mar/2027):**
  Chez Pitu — dez: Claudiana 9 dias seguidos (23–31/12, já pendente), Rosana
  domingos 20/12 e 27/12 trabalhados, 8 coberturas sem código, 2 dias com 3 de
  folga no setor; jan: 4 com 8 de 9 folgas (Catherina, Claudiana, Renan,
  Verônica), Claudiana 12 dias e Rosana 7 dias seguidos na virada; mar: 3 com 8
  de 9 (Jéssica, Rosiane, Tatiane). Pengold — sem dias seguidos/cobertura;
  jan: 3 com 8 de 9 (Aliciane, Ana Paula, Gabriel); mar: 2 (Cleyton, Hyorram).
  Fevereiro ok nas duas. Compensação sem CO: 0. Regras aplicadas pelo mesmo
  código nas 2 empresas (postos de cobertura só existem na Chez Pitu).
- **Publicação:** autorizada ("publique apenas essa correção, faça commit,
  deploy e push"). Versão **`20261201.04`**, commit `c89bae2` (+ carimbo),
  Firebase Hosting, push em `origin/main`. Aguardando aprovação do usuário.

## 2026-12-01 (6) — Encerramento da sessão

Sessão encerrada a pedido do usuário. Entregue e aprovado: `20261201.01`
(Escala — Termo Aditivo CCT 2026/2027, cl. 6ª e 7ª), `.02` (FT + folga
trabalhada no Informações Contador) e `.03` ("Folgas: X de 9" na linha da
Escala). Leitura de produção só para conferir que não havia FP lançado.
Pendente (sugestão): "Termo de Concordância assinado em" no cadastro.
Só documentação; sem deploy.

## 2026-12-01 (5) — Aprovação da versão .03

Usuário aprovou ("tudo certo, aprovado") a `20261201.03` (contador "Folgas: X
de 9" na linha da Escala). Só documentação; sem deploy. Melhoria sugerida
ainda pendente: campo "Termo de Concordância assinado em" no cadastro, com
aviso quando houver FT sem termo.

## 2026-12-01 (4) — Escala: "Folgas: X de 9" na linha do funcionário

Pedido: "implemente a melhoria 2" (contador "folgas no mês: X de 9" na linha da
escala).

- **js/escala.js:** `monthlyRestBadge` — nos meses do Termo Aditivo (dez/2026 a
  mar/2027) a linha mostra "Folgas: X de N" (F/D + FT que contam, "(n FT)",
  "*" proporcional), verde/vermelho/azul (dez/2026 transição) e dica com o
  detalhe. Usa `Scale5x2.evaluateFlexMonth` com os dados da empresa do
  funcionário e o rascunho. Substitui a marca "falta folga no mês"; fora do
  termo nada muda.
- **css/style.css:** `.scale-month-rest` (pílula).
- **Testes:** novo `scripts/verify-escala-folgas-mes.mjs` (16, navegador,
  incluído no validate). `npm test` 47/47; `npm run validate` 53/53. Captura
  conferida.
- **Dados:** nenhum dado alterado (só exibição).
- **Publicação:** autorizada ("sim"). Versão **`20261201.03`**, commit
  `9064193` (+ carimbo), Firebase Hosting, push em `origin/main`. Aguardando
  aprovação do usuário. Aprovação da `.01`/`.02` commitada em `fc7c786`.

## 2026-12-01 (3) — Aprovação das versões .01 e .02

Usuário aprovou ("tudo certo, aprovado") a `20261201.01` (Escala segue o
Termo Aditivo à CCT 2026/2027, cl. 6ª e 7ª: folgas no mês 9/8, máximo de 6
dias seguidos) e a `20261201.02` (FP renomeado para FT; folga trabalhada no
Informações Contador com relatório). Só documentação; sem deploy.
Pendências sugeridas: campo "Termo de Concordância assinado em" no cadastro;
contador "folgas no mês: X de 9" na linha da escala.

## 2026-12-01 (2) — FP vira FT + folga trabalhada no Informações Contador

Pedido: "mude para FT, pode implementar a melhoria do relatório de folga
trabalhada, aproveita e cria na aba informações ao contador (tanto em
lançamentos quanto e resumo a opção de folga trabalhada)".

- **Leitura da produção (somente leitura):** 571 lançamentos da escala, nenhum
  FP/FT lançado — renome sem migração.
- **FP → FT** (js/data.js, js/scale-rules.js, js/scale-5x2.js, js/escala.js,
  css): código "FT — Folga trabalhada (paga — cl. 7ª)". "FP" continua aceito
  como sinônimo (conta, recebe VT, aparece como FT), fora da lista de códigos.
- **Informações Contador (js/contador.js, css/style.css, css/print.css):**
  campo "Folga Trabalhada (dias)" em Lançamentos, pop-up, Resumo e PDF; pop-up
  mostra as FT da Escala e sugere a quantidade quando o campo está vazio;
  aviso "FT a conferir" na sub-aba Lançamentos; relatório "Folgas trabalhadas
  (FT)" no Resumo e no PDF (Escala × lançado, situação, totais, * fora da
  regra da cl. 7ª). A Escala só é lida.
- **Testes:** novo `scripts/verify-contador-folga-trabalhada.mjs` (29,
  navegador, módulos reais; incluído no validate); `verify-termo-aditivo-folgas`
  (FT + FP antigo), `verify-contador-lancamento-popup` (11 colunas) e
  `verify-print-escala-cores` (amostra FT) atualizados. `npm test` 47/47;
  `npm run validate` 52/52. Capturas conferidas (Lançamentos, pop-up, Resumo).
- **Dados:** nenhum dado gravado alterado.
- **Publicação:** autorizada ("sim"). Versão **`20261201.02`**, commit
  `058b0d2` (+ carimbo), Firebase Hosting, push em `origin/main`. Aguardando
  aprovação do usuário (junto com a `20261201.01`).

## 2026-12-01 — Escala: Termo Aditivo CCT 2026/2027 (cl. 6ª e 7ª) — folgas no mês e 6 dias seguidos

Pedido: aplicar à Escala de Folga as cláusulas 6ª e 7ª do Termo Aditivo à CCT
2026/2027 (MR010594/2026 — CCT RJ 001750/2026): flexibilização das folgas no
mês e até 6 dias consecutivos; as regras de segurança da 5x2 seguem o novo
padrão.

- **js/scale-5x2.js:** de dez/2026 a mar/2027 (`FLEX_START`/`FLEX_END`) a
  validação passa a ser mensal (`validateFlexMonth`): 9 folgas (30/31 dias) / 8
  (fevereiro), cobrada desde jan/2027 (dez/2026 = transição); CO não conta;
  dispensa proporcional por férias/atestado/licença/suspensão/vínculo.
  Limite de dias seguidos por data (`maxConsecutiveFor`): 6 na vigência, 5
  fora. FP (cl. 7ª) conta no total só na Alta Temporada e 1 por semana; é dia
  trabalhado (não quebra a sequência). Fora da vigência a 5x2 semanal volta
  sem mudança.
- **js/data.js / js/scale-rules.js:** novo código FP ("Folga paga (trabalhada —
  cl. 7ª)"), dia trabalhado (VT e "trabalhado").
- **js/escala.js:** faixa "Folgas do mês (Termo Aditivo…)", marca "⚠ falta
  folga no mês", faixa/aviso de dias seguidos com o limite vigente (6/7º dia),
  aviso mensal no Salvar; legenda impressa com FP.
- **css/style.css / css/escala-print.css:** cor do FP (pêssego com texto navy).
- **Testes:** novo `scripts/verify-termo-aditivo-folgas.mjs` (55 asserções,
  incluído no `npm run validate`). `verify-escala-5x2`, `verify-folga-sexto-dia`
  e `verify-escala-editar-salvar` passaram a testar a regra semanal/limite de 5
  fora da vigência (2037/2038 e mai/2027 — mesmo comportamento de antes);
  `verify-print-escala-cores` conta 13 amostras (FP). `npm test` 47/47;
  `npm run validate` 51/51.
- **Dados:** nenhum dado gravado alterado; geração automática pelo cadastro
  não mudou.
- Docs: PROJECT_RULES.md ("Termo Aditivo à CCT 2026/2027"), CLAUDE.md.
- **Publicação:** autorizada ("sim, pode fazer o commit, deploy e push").
  Versão **`20261201.01`**, commit `acc5c91` (+ carimbo), Firebase Hosting,
  push em `origin/main`. Aguardando aprovação do usuário.
- Pendência: Termo de Concordância por funcionário não é controlado pelo
  sistema.

## 2026-11-30 (16) — Encerramento da sessão (3ª)

Sessão encerrada a pedido do usuário. Entregue e aprovado: `20261130.06`
(feriados futuros com auto-vínculo pelo padrão do cadastro), `.07` (hotfix:
abertura lenta), `.08` (operador e data da compensação de feriado) e `.09`
(data única de compensação também na sincronização + aviso de repetidas).
Dado alterado com autorização: Evania (Pengold) — 07/09 compensado em 10/09
(CO religado), 12/11 sem data. Diagnóstico sem alteração: aviso 5x2 da
Claudiana (21–27/12).

Pendências do usuário: CO de 03/12 da Evania (feriado 12/11); 17 datas de
compensação repetidas (aviso no Controle de Feriados); folga da Claudiana na
semana 21–27/12; Dia do Trabalhador 2027 da Chez Pitu sem vínculos
(tombstones do duplicado "01 de Maio - Trabalho - 2027"); anteriores (Raquel,
Cinthia, Jéssica, coberturas dez/2026). Sugestões: ação na tela para resolver
cada data repetida; anular auto-vínculo futuro quando o cadastro mudar a
folga. Só documentação; sem deploy.

## 2026-11-30 (15) — Aprovação das versões .08 e .09

Usuário aprovou ("tudo certo") a `20261130.08` (operador e data da compensação
de feriado) e a `20261130.09` (data única de compensação também na
sincronização + aviso de datas repetidas + correção da Evania). Só
documentação; sem deploy. Pendências do usuário: CO de 03/12 da Evania
(feriado 12/11) e decisão dos 17 casos de data repetida (aviso no Controle de
Feriados).

## 2026-11-30 (14) — Data única de compensação na sincronização + correção Evania

Pedido: "o feriado da Evania ref 12-11 consta como já tirado em 10-09, porém no
dia 10-09 também consta como tirado o feriado do dia 07-09. Corrija mantendo o
feriado 07-09 tirado em 10-09 e do dia 12-11 será tirado em 03-12 (deixar campo
em branco da data a ser tirada). Verifique a regra imutável para nunca permitir
que uma mesma data compensação sirva para 2 feriados [...] deve emitir um aviso
e não permitir."

- **Leitura (somente leitura):** Evania (Pengold) — CO da escala 10/09 ligado ao
  Aniversário de Búzios (12/11, lançado em 09/09/2026); Independência (07/09)
  com compensação manual 10/09. Na base inteira: 18 datas repetidas (11 Chez
  Pitu, 7 Pengold).
- **Regra de entrada já existia e funciona** (desde 2026-11-23): Escala,
  Controle de Feriados e importação recusam com aviso. Confirmado em teste.
- **Causa das repetições:** merge entre PCs ressuscitava a data apagada/trocada
  (`mergeWorkedEmployeeItems` mantinha a data do lado que a tinha).
- **Correção (js/data.js):** no merge, com carimbo `compensationAt`, a data
  informada por último vence por inteiro (6 campos). Sem carimbo, regra antiga.
  Novo `findDuplicateCompensationDates` (só lê) + aviso no Controle de
  Feriados (js/feriados.js, css/style.css) listando os casos.
- **Correção de dado Evania (autorizada pelo usuário):** CO 10/09 da escala
  religado à Independência (+ `escalasMeta`); Independência compensado em
  10/09 ligado ao CO; Aniversário de Búzios 12/11 com data em branco, Pendente,
  carimbo "removida" (Correção autorizada). Data 03/12 a ser lançada pelo
  usuário. Simulado antes na cópia da base (reconcile e merge com cópia antiga
  não revertem). Feita depois do deploy (código antigo ainda ressuscitaria).
- **Pendente (decisão do usuário):** os outros 17 casos, listados no aviso.
- **Testes:** `scripts/verify-compensacao-merge.mjs` 24/24 (novo, no
  validate); npm test 47/47; npm run validate aprovada; aviso conferido na tela
  (Chrome, cópia da base).
- **Arquivos:** js/data.js, js/feriados.js, css/style.css,
  scripts/verify-compensacao-merge.mjs, scripts/run-validate.mjs,
  PROJECT_RULES.md, CHANGELOG.md.
- **Publicação:** autorizada ("pode seguir"). Versão **`20261130.09`**, commit
  `b3687db` (+ carimbo), Firebase Hosting, push em `origin/main`. Correção da
  Evania aplicada DEPOIS do deploy (`database:update` de 4 caminhos, backup
  completo antes) e conferida por leitura: escala 10/09 → Independência;
  Independência compensado 10/09 (CO); Aniversário de Búzios sem data,
  Pendente, "removida".

## 2026-11-30 (13) — Regra de segurança: operador e data da compensação de feriado

**Aprovação:** usuário confirmou a `20261130.07` ("TUDO CERTO"). Conferido
na produção (somente leitura): vínculos de 2027 criados — Pengold Carnaval 14,
Sexta-feira Santa 16, Tiradentes 13 ... Ano Novo 2028 15; Chez Pitu completada.

Pedido: "crie mais uma regra de segurança: todos os feriados compensados, seja
via escala ou direto na aba Controle de Feriados, devem mostrar em Controle de
Feriados o operador e data que foi lançada a compensação [...] objetivo
melhorar o controle." Esclarecimento: "a regra é para quando efetivamente for
informada uma data onde o feriado foi ou será compensado, hoje não fiz 240
vínculos" — a 1ª versão (que registrava também a criação do vínculo, inclusive
automático) foi descartada antes da publicação.

- **Novo (data.js):** `stampWorkedCompensation` + `WORKED_VIA`; campos
  compensationAt/By/Via/Action no vínculo, só quando o operador muda a data:
  CO na escala (ligar/desligar via setManualScale), Controle de Feriados (data
  na linha e modal de cadastro/vínculo, feriados.js), importação. Criar
  vínculo e `reconcileCoCompensationLinks` não carimbam. Merge entre PCs: vale
  o carimbo mais recente (4 campos juntos). `WORKED_VIA` no topo do arquivo
  (loadState roda antes — TDZ). `mergeHolidayLists` e
  `workedLinkCompensationDate` exportados.
- **Tela:** "Lançada/Alterada/Removida por ... em ... · via" na coluna de
  compensação; antigas: "Operador não registrado".
- **Limite:** compensações anteriores a esta versão não têm registro — não se
  inventa autor.
- **Testes:** `scripts/verify-feriados-operador.mjs` 19/19 (novo, com tela no
  Chrome; no validate); npm test 47/47; npm run validate aprovada.
- **Arquivos:** js/data.js, js/feriados.js, css/style.css,
  scripts/verify-feriados-operador.mjs, scripts/run-validate.mjs, CLAUDE.md,
  PROJECT_RULES.md, CHANGELOG.md.
- **Publicação:** autorizada ("sim"). Versão **`20261130.08`**, commit `c268174`
  (+ carimbo), Firebase Hosting, push em `origin/main`.

## 2026-11-30 (12) — Hotfix: sistema lento ao abrir (auto-vínculo de feriados futuros)

Usuário: "sistema muito lento, impossível abrir" após a `20261130.06`.

- **Causa:** `syncFutureHolidayAutoLinks` rodava no boot e
  `syncAutoHolidaysWorkedForMonth` lia `getScaleCode` (~3 ms) para TODOS os
  dias de cada mês futuro × funcionários: ~22 s travando a abertura, a cada
  acesso (medido na cópia da base).
- **Correção:** (1) scale-rules.js calcula antes os dias com feriado do mês e
  só neles lê a escala — mesmo resultado (240 vínculos), 22 s → 1,9 s; também
  acelera o recálculo ao trocar de mês na Escala. (2) app.js agenda a rotina 8 s
  depois da abertura, no máximo 1x por dia por computador
  (`localStorage rh.futureHolidayLinks.lastRun`), com try/catch.
- **Testes:** verify-feriados-futuros-autovinculo 25/25; npm test 47/47;
  npm run validate aprovada.
- **Arquivos:** js/scale-rules.js, js/app.js.
- **Publicação:** autorizada ("sim"). Versão **`20261130.07`**, commit `c7f19a2`
  (+ carimbo), Firebase Hosting, push em `origin/main`.

## 2026-11-30 (11) — Feriados futuros: auto-vínculo pelo padrão do cadastro

Pedidos do usuário:
1. "folga da Claudiana do dia 12-10 alterada para trabalhada [...] aparece
   observação que falta folga escala 5x2". **Diagnóstico (somente leitura):** o
   aviso é da semana 21–27/12/2026 — 21/12 (folga fixa, segunda) foi lançado à
   mão como trabalho em 30/11 10:54; a semana ficou só com a folga de 22/12 e
   28/12 já é da semana seguinte. O 12/10 → CO 01/12 está correto. **Nada
   alterado**: o usuário vai lançar uma folga na semana e o alerta 5x2 fica
   como está (regra mantida).
2. "Corrija os feriados futuros da Pengold, pois não mostram todos e também não
   vinculam todos os funcionários". Base lida: feriados de 26/03/2027 a
   01/01/2028 da Pengold com **0 vínculos** (Histórico mostrava "Nenhum
   funcionário marcado"); Carnaval 2027 só com os 5 manuais.

- **Causa:** `syncAutoHolidaysWorkedForMonth` só rodava em mês com escala
  lançada (`monthHasScaleData`, trava criada para não auto-vincular meses
  retroativos sem escala) e só quando o mês era aberto na Escala. Meses de 2027
  nunca abertos e sem escala → nenhum vínculo. Os de 2027 da Chez Pitu vinham
  de antes da trava.
- **Correção:**
  - `AppData.monthUsesScaleForHolidays` (data.js): mês com escala lançada OU
    mês atual/futuro (o padrão do cadastro é a escala planejada). Mês passado
    sem escala continua travado. Usado na trava do auto-vínculo (scale-rules.js).
  - `AppData.syncFutureHolidayAutoLinks` (data.js), chamado no boot (app.js):
    roda o mesmo auto-vínculo nos meses com feriado de hoje em diante, por
    empresa. Só CRIA; respeita tombstones de vínculo/feriado, férias, folgas,
    inativos, admissão; não mexe em vínculo existente nem em cobertura.
  - Feriado com `isDeleted` não recebe auto-vínculo (prefere o registro ativo
    de mesma data+nome).
- **Decisão do usuário (opção a):** quem está de FOLGA no dia do feriado NÃO é
  vinculado (sem trabalho, sem compensação). Ex.: Carnaval 2027 Pengold = 14
  de 19 (Aliciane, Daniele, Evania folga fixa terça; Fernanda, Luciano 2ª
  folga terça).
- **Mantido:** `isAutoLinkVoidedByScale` segue "mês sem escala lançada não
  anula" (mudar esconderia 31 vínculos hoje visíveis da Chez Pitu).
- **Simulação na cópia da base (vm, sem gravar):** 240 vínculos criados
  (Pengold 12–16 por feriado de 2027; Chez Pitu +1 a +5); 2ª rodada cria 0.
- **Pendente (decisão do usuário):** Dia do Trabalhador 2027 da Chez Pitu fica
  sem vínculo para 13 funcionários — tombstones da exclusão do duplicado
  "01 de Maio - Trabalho - 2027".
- **Testes:** `scripts/verify-feriados-futuros-autovinculo.mjs` 25/25 (novo,
  no validate); npm test 47/47; npm run validate aprovada.
- **Arquivos:** js/data.js, js/scale-rules.js, js/app.js,
  scripts/verify-feriados-futuros-autovinculo.mjs, scripts/run-validate.mjs,
  PROJECT_RULES.md, CHANGELOG.md.
- **Publicação:** autorizada pelo usuário ("sim com a opção a"). Versão
  **`20261130.06`**, commit `31ef4de` (+ carimbo), Firebase Hosting, push em
  `origin/main`. Os vínculos são criados no primeiro acesso ao sistema com a
  versão nova (recarregar a página).

## 2026-11-30 (10) — Encerramento da sessão

Sessão encerrada a pedido do usuário. Entregue e aprovado: `20261130.04`
(observações da escala impressa) e `20261130.05` (folha impressa com as cores
e o formato de célula da tela) — ver entradas 8 e 9. Nenhum dado de produção
alterado. Pendências do usuário inalteradas (Raquel, Cinthia, Jéssica,
coberturas de dez/2026). Sugestões: copiar observação do mês anterior;
observações no Dashboard. Só documentação; sem deploy.

## 2026-11-30 (9) — Escala: folha impressa com as cores e o formato de célula da tela

**Aprovação:** usuário aprovou a `20261130.04` (observações da escala impressa)
em 2026-11-30 ("tudo aprovado"). Push da `.04` feito com autorização.

Pedido: "veja se é possível aplicar o layout da versão do sistema online, na
versão impressa da escala, com as cores e formato de células da versão web na
versão impressa."

- **Diagnóstico (capturas lado a lado, fixtures):** a folha usava tons pastel
  quase iguais entre códigos, cabeçalho azul-claro (Chez Pitu) / verde
  (Pengold), e domingo/feriado com `!important` **apagavam a cor do código**
  (FÉR/F/MR num domingo saíam rosa; F no feriado saía âmbar). A grade da tela
  (visual v2) usa cores nítidas e marca domingo/feriado como faixa no topo.
- **Solução:** bloco "VISUAL DA WEB NA FOLHA" no fim de `css/escala-print.css`
  (vale para prévia e folha): cabeçalho navy + borda pêssego, domingo
  `#9b1c1c`, feriado `#b45309`, setor pêssego, mesma paleta de códigos da tela,
  domingo/feriado como faixa (`box-shadow inset`), dia trabalhado no
  domingo/feriado com o tom claro da tela, `print-color-adjust: exact`.
  Especificidade `:is(#scalePrintContainer, .scale-print-area)` + `:not(#_)`
  para vencer os `!important` antigos e o tema Pengold verde (as duas empresas
  ficam idênticas, padrão navy + pêssego). **Só cores** — nenhuma medida muda.
- Legenda impressa com amostra colorida de cada código (`js/escala.js`);
  instrução "feriados em âmbar (cabeçalho e faixa no topo do dia)".
- Regra registrada em PROJECT_RULES → Padrão visual: cor de código mudou na
  tela, muda na folha.
- **Testes:** nova suíte `verify-print-escala-cores` (52: cores computadas da
  folha gerada pelo Imprimir real, nas duas empresas, + PDF em 1 página).
  `verify-print-escala` (8 a 48 funcionários, 1 página) segue aprovada.
  npm test 47/47; npm run validate 47/47.
- **Publicação:** autorizada ("sim, pode fazer commit, push e deploy").
  Versão `20261130.05`, commit `fe5de91` + carimbo; deploy em 2026-11-30,
  produção conferida (`version.js` = `20261130.05` nos dois domínios;
  `escala-print.css`/`escala.js` `?v=20261130.05` com o código novo). Push
  feito em 2026-11-30. **Aprovada** pelo usuário em 2026-11-30 ("tudo
  aprovado").

## 2026-11-30 (8) — Escala: observações da escala impressa escritas pelo sistema

Pedido: "na escala de folga, versão impressa tem campo observações. Crie como
escrever neste campo, via sistema, hoje somente na versão impressa é possível
escrever a mão alguma observação."

- **Causa:** a Prévia já tinha um campo de texto, mas só em memória
  (`scaleState.printNotes`): sumia ao recarregar/trocar de mês, não era
  sincronizado e não aparecia na tela principal (quem clica direto em
  Imprimir nunca o via).
- **Solução:** campo **Observações da escala impressa** abaixo da grade e na
  Prévia (os dois espelhados). Gravação automática (0,8 s após digitar, ao sair
  do campo e antes de imprimir) em `companies[empresa].scaleNotes["aaaa-mm"] =
  { text, updatedAt }` via `AppData.saveScaleNote` / `getScaleNote`. Não toca
  em `manualScale` nem exige Editar/Salvar escala.
- **Sincronização:** aninhado em `ferias/{empresa}/__scaleNotes` (mesmo padrão
  do `__rh`: sem nó novo de topo, não depende de regra nova do RTDB); `mergeScaleNotes` = união por mês, newer-wins; limpar grava `""` com
  carimbo (a limpeza propaga). Base/PC antigo sem o campo não apaga nada.
- **Folha impressa:** caixa OBSERVAÇÕES tem altura fixa (1 página). Medido:
  600 caracteres eram cortados. Limite de 400 caracteres com contador +
  `fitPrintNotes` reduz a fonte (8,5 → mín. 5,5pt) até caber.
- **Sync ao vivo durante a digitação:** `softRefreshFromSync` adia o
  redesenho enquanto o campo está em foco (não perde cursor/texto).
- **Testes:** nova suíte `verify-escala-observacoes` (46: dados, isolamento,
  persistência, payload/round-trip/merge, base antiga + Chrome headless com a
  tela real). npm test 47/47; npm run validate 46/46.
- **Publicação:** autorizada ("sim" para commit e deploy). Versão
  `20261130.04`, commit `048534c` + carimbo; deploy em 2026-11-30, produção
  conferida (`version.js` = `20261130.04`, `escala.js`/`firebase-sync.js`
  `?v=20261130.04` com o código novo). Push autorizado e feito em 2026-11-30.
  **Aprovada** pelo usuário em 2026-11-30 ("tudo aprovado").

## 2026-11-30 (7) — Encerramento da sessão

Sessão encerrada a pedido do usuário. Entregue e aprovado: `20261130.01`,
`.02` e `.03` (ver entradas 1, 3 e 6). Dado corrigido com autorização:
Fernando (CO 23/08 → Trabalhador). Pendências do usuário: datas de compensação
da Raquel e demais vencidos da exclusão de 07/08/2026; Cinthia (Pengold);
Jéssica; coberturas de dez/2026. Sugestão aberta: alerta de CO na escala sem
feriado válido. Só documentação; sem deploy.

## 2026-11-30 (6) — Botão "Backup" (backup manual da base)

Pedido: "tem como criar um backup automático ou como posso fazer se for
manualmente?" → "implemente apenas a opção 3 por enquanto. Hoje já temos o
plano Blaze pago, vale a pena ver a implementação do backup pelo Firebase".

- **Novo `js/backup.js`** + botão **Backup** no cabeçalho (index.html, ao lado
  de Manual): baixa `/sistemaRH` inteiro do Firebase em
  `backup-rh-chezpitu-AAAA-MM-DD-HHhMM.json` (formato `rh-chezpitu-backup/1`,
  com quem/quando/versão/resumo por empresa). Offline ou erro → cópia local do
  navegador, marcada `origem: "local"` com aviso. Somente leitura.
- Manual do Usuário: seção 10.1 "Backup da base".
- **Backup automático do Firebase** (Blaze): orientação passada ao usuário —
  ativação pelo Console (Realtime Database → Backups), não feita pelo agente.
  Regra registrada: nunca restaurar por "Import JSON"/PUT na raiz.
  **Decisão do usuário:** "vamos usar somente a opção de backup no botão
  mesmo" — backup automático do Firebase não será ativado.
- **Testes:** nova suíte `verify-backup` (20, lógica + Chrome headless).
  npm test 47/47; npm run validate 45/45.
- **Publicação:** autorizada ("sim"). Versão `20261130.03`, commit `abf80a6`
  + carimbo; deploy em 2026-11-30, produção conferida (botão e
  `backup.js?v=20261130.03`). Push autorizado e feito em 2026-11-30.
- **Aprovação:** usuário aprovou a `20261130.03` em 2026-11-30 ("tudo certo
  aprovado").

## 2026-11-30 (5) — Aprovação das versões 20261130.01 e .02

Usuário aprovou ("tudo certo aprovado") a `20261130.01` (domingo adicional 5x2
só com "Domingos alternados" — Claudiana) e a `20261130.02` (REGRA IMUTÁVEL:
feriado já compensado não se apaga; Fernando CO 23/08 → Trabalhador). Cópia
local da base de produção apagada a pedido do usuário. Pendente do usuário:
datas de compensação da Raquel (perdidas em 07/08/2026), se forem obtidas.

## 2026-11-30 (4) — Varredura da cópia da base por compensações perdidas (só leitura)

Pedido: "veja a cópia da base com os feriados compensados atualizados e
corrija no sistema". A cópia é a base atual (lida em 30/11), não uma versão
antiga. Varridos feriados excluídos/duplicados, `holidaysWorked`, lixeira e CO
da escala sem feriado compensado.
- **Raquel:** nenhuma data de compensação em nenhum ponto da cópia.
- **Lixeira:** 24 vínculos compensados excluídos. 23 foram exclusões
  intencionais (correção autorizada de 30/10, limpeza de 21/11 por
  compras@, regra de data única de 23/11), já têm compensação ativa ou
  repetem data usada por outro feriado — não restaurados. Edna (Proclamação
  da República 15/11, CO 26/09, excluído em 30/10): usuário decidiu **não
  mexer**.
- Nenhum dado alterado.

## 2026-11-30 (3) — Correção do Fernando + REGRA IMUTÁVEL: feriado compensado não se apaga

Pedido: "sim, faça a ligação do fernando. com relação a Raquel, não tenho a
data aqui mas estava tudo registrado no sistema. Quero que crie uma regra para
nunca apagar um feriado já compensado, regra imutável."

- **Correção de dado (autorizada, "sim"):** Fernando (Chez Pitu) — CO de
  23/08/2026 na escala religado do feriado excluído `feriado-mph9gd8l-nlr75`
  ao Trabalhador 01/05/2026 (`feriado-mpfwworm-ai1gn`); vínculo com
  compensationDate/scheduledCoDate/scaleCoDate = 23/08, linkedFromScale,
  status Compensado; `escalasMeta` carimbado. Gravado só nesses 3 caminhos via
  `firebase database:update`; backup antes (fora do repositório). Conferido na
  base: vencidos visíveis 12 → 11.
- **Raquel — causa provável:** Tiradentes, São Jorge e Trabalhador 2026 da
  Chez Pitu foram excluídos INTEIROS em 07/08/2026 (antes da Lixeira; ver
  entradas 2026-10-30 (2) e (4)). A recriação de 30/10 só devolveu
  compensações provadas por CO na escala; as da Raquel (sem CO) se perderam e
  a escala recriou o vínculo como "Automático" → Vencido. Mesmo quadro
  provável para Verônica, Winicius, Jefferson e Carlos Roberto. Sem data em
  nenhum registro (base, lixeira, tombstones, VT, Contador, snapshots locais):
  só é possível relançar com as datas informadas pelo usuário.
- **Regra imutável (js/data.js, js/feriados.js):** ver PROJECT_RULES.md →
  "Feriado já compensado é imutável". Fonte única `isWorkedLinkCompensated`;
  guardas em excluir vínculo, data de compensação, CO da escala, religação,
  reconciliação, tombstone, merge e exclusão de funcionário.
- **Testes:** nova suíte `verify-feriado-compensado-imutavel` (28).
  `verify-lixeira` e `verify-compensacao-unica` ajustadas: o exemplo de
  exclusão/troca passou a usar vínculo agendado (futuro), e cada uma ganhou a
  checagem do bloqueio do compensado. npm test 47/47; npm run validate 44/44.
  Lógica nova sobre cópia da base de produção (memória): mesmos 11 vencidos.
- **Publicação:** autorizada ("sim"). Versão `20261130.02`, commit `d29c4c5`
  + carimbo; deploy e push em 2026-11-30; produção conferida (`?v=20261130.02`,
  `isWorkedLinkCompensated` em data.js).

## 2026-11-30 (2) — Verificação dos feriados vencidos (Raquel, Fernando) — só leitura

Pedido: "vários funcionários que haviam tirado folga compensatória agora
aparece como não tirado e vencido, caso de Raquel, Fernando".

- Leitura somente da base (`firebase database:get /sistemaRH`, cópia fora do
  repositório); nada gravado.
- 12 vínculos vencidos visíveis (Chez Pitu: Raquel — Tiradentes, São Jorge,
  Trabalhador; Fernando, Carlos Roberto, Jefferson — Trabalhador; Verônica —
  Tiradentes, São Jorge, Trabalhador; Winicius — Trabalhador, Corpus Christi.
  Pengold: Adonias (inativo) — Padroeira de Búzios).
- **Código não é a causa:** a lógica de 5 versões (desde 23/11 até a
  `20261130.01`) rodada sobre a mesma base dá os mesmos 12 vencidos.
- **Dado:** esses vínculos não têm data de compensação nem CO na escala, e não
  há rastro de compensação apagada (lixeira, tombstones, `holidaysWorked`).
- **Achado:** CO na escala ligado a feriados que não existem mais (excluídos
  antes da Lixeira, ~06/08/2026). Ex.: Fernando 23/08/2026 (CO lançado em
  27/07), dentro do prazo do Trabalhador (29/08) — possível compensação dele.
  Correção de dado só com autorização do usuário.

## 2026-11-30 (1) — Domingo adicional da 5x2 só com "Domingos alternados"

Pedido: "no cadastro da Claudiana está definido como domingo de folga o 3
domingo, porém na escala também traz o 4 domingo no mês de dezembro … corrija
para trazer 2 domingos na escala apenas quando essa marcação estiver ativada".

- **Causa:** `getScaleCode` e `sundayOffWeeksForDate` somavam os domingos
  adicionais da 5x2 (`secondFixedDayHistory[].extraSundays`, gravados pela
  "Sugerir 2ª folga" quando o regime alternado estava marcado) mesmo com
  "Domingos alternados" desmarcado no cadastro. Dez/2026 tem 4 domingos: 3º
  (20/12) do cadastro + 4º (27/12) adicional a partir de 21/12.
- **Correção (js/data.js):** `effectiveExtraSundays` — adicionais só valem
  com o regime alternado vigente na data; sem ele, só para quem não tem
  domingo no cadastro, no máximo 1. Histórico gravado intacto. Efeito
  colateral correto: a semana 21–27/12 da Claudiana deixa de ter domingo de
  folga e recebe a 2ª folga 5x2 no dia da semana do cadastro.
- **Testes:** nova suíte `verify-domingo-extra-sem-alternado` (11; 7 falham
  no código anterior). npm test 47/47; npm run validate 43/43.
- **Não verificado em produção:** dado real da Claudiana não lido (Chrome
  indisponível na sessão); causa deduzida do código.
- **Publicação:** autorizada pelo usuário ("sim"). Versão `20261130.01`,
  commit `574c474` + carimbo; deploy Firebase Hosting em 2026-11-30, conferido
  em produção (index com `?v=20261130.01`, `data.js` com a correção).

## 2026-11-29 (13) — Encerramento da sessão

Sessão encerrada a pedido do usuário. Entregue e aprovado: `20261129.05`
(escala salva sempre — regras só alerta), `20261129.06` (2ª folga 5x2 quando
passaria de 5 dias seguidos — Rosana 28/12) e `20261129.07` (alerta
"Compensação de feriado sem CO" + seletor do CO). Dados corrigidos com
autorização: CO religado de Edna, Tatiane, Catherina, Cristiane, Jefferson
(Chez Pitu), André Elias e Hyorram (Pengold). Pendências do usuário: datas de
compensação da Cinthia (Pengold) em férias (01/07 e 03/07, esta usada por 2
feriados); confirmar Jefferson 10/06 (antes TR); Jéssica (Sábado + 2ª folga
fixa Domingo); coberturas de dez/2026. Observação: o modo automático do Claude
Code bloqueou commit/push algumas vezes — o usuário executou pelo prompt com `!`.
Só documentação; sem deploy.

## 2026-11-29 (12) — Alerta "Compensação de feriado sem CO" + correção dos demais casos

Pedido: "corrija os outros e crie o alerta".

- **Correção de dado (autorizada pelo usuário, "sim"):** mesmo procedimento da
  entrada (11) — CO na escala ligado ao feriado + vínculo com
  scaleCoDate/linkedFromScale. Catherina 09/06 (FOLGA→CO, Sexta-Feira Santa),
  Cristiane 10/06 (FOLGA→CO, Tiradentes), Jefferson 10/06 (TR→CO,
  Independência) — Chez Pitu; André Elias 10/06 (branco→CO, Sexta-Feira
  Santa), Hyorram 21/06 (branco→CO, Padroeira de Búzios) — Pengold. Backup
  antes; conferido após `FirebaseSync.loadFromFirebase()`. Status seguem
  Compensado.
- **Não alterado:** Cinthia (Pengold) — compensações de 01/07 e 03/07 (esta
  usada por 2 feriados) caem em FÉRIAS; aguarda decisão do usuário.
- **Alerta novo (js/data.js, js/escala.js):**
  `AppData.getCompensationScaleConflicts` (só leitura) + painel "Compensação
  de feriado sem CO na escala" na Escala: dia em que o feriado registra a
  compensação mas a escala mostra outro código (F, trabalho, branco, férias).
  Avalia o rascunho; só aviso.
- **Seletor do CO:** passa a oferecer o feriado cuja compensação já está
  naquele dia (sem CO na escala), para religar pela tela
  (`getAvailableCoHolidayOptions`).
- **Testes:** nova suíte `verify-compensacao-sem-co` (23) no validate.
  npm test 47/47; npm run validate 42/42.

**Publicação:** versão `20261129.07`, commit `d8b682d` (feito pelo usuário,
junto com o histórico da entrada 11) + carimbo; deploy e push executados pelo
usuário em 2026-11-29.
**Aprovação:** usuário aprovou as versões `20261129.05`, `20261129.06` e
`20261129.07` em 2026-11-29 ("tudo certo aprovado").

## 2026-11-29 (11) — Correção de dado: CO da Edna (16/11) e da Tatiane (19/11)

Pedido: "na escala de novembro, em 16-11 Edna está como folga, mas foi CO,
Tatiane em 19-11 também, faça o ajuste para não haver confusão futura."
Correção de dado em produção **autorizada pelo usuário** ("sim") após descrição.

- **Causa:** os feriados já registravam a compensação nesses dias (Edna: Natal
  25/12 compensado em 16/11; Tatiane: Aniversário de Búzios 12/11 compensado
  em 19/11), mas a escala tinha "FOLGA" lançado à mão, que prevalece sobre o
  CO automático e não estava ligado ao feriado.
- **Alterado (Chez Pitu):** `manualScale` dos 2 dias → `{code:"CO",
  linkedHolidayId}` + `manualScaleMeta`; nos 2 vínculos: compensationDate/
  scheduledCoDate/scaleCoDate = dia, linkedFromScale=true, linkedHolidayId;
  status recalculado (segue Compensado). Sem `runScaleIntegrations`.
- **Backup** do estado anterior (FOLGA, vínculos sem ligação à escala) guardado
  fora do repositório antes da alteração.
- **Conferido** após `FirebaseSync.loadFromFirebase()`: 16/11 e 19/11 = CO.
- **Não alterados (achados, aguardam decisão do usuário):** Catherina 09/06
  (FOLGA), Cristiane 10/06 (FOLGA), Jefferson 10/06 (TR) — Chez Pitu; André
  Elias 10/06 e Hyorram 21/06 (em branco) — Pengold: dia da compensação sem CO
  na escala.
- Sem alteração de código.

## 2026-11-29 (10) — 2ª folga 5x2 entra quando passaria de 5 dias seguidos

Pedido: "no dia 28-12, segunda-feira, a Rosana está de folga como segunda
folga 5x2 porém não aparece na escala."

- **Causa:** a 2ª folga 5x2 só entrava nas semanas sem domingo de folga. A
  semana de 28/12/2026 fecha em 03/01/2027 (1º domingo de janeiro, folga da
  Rosana), então a segunda-feira não era lançada e ela ficava 24–29/12 (6 dias
  seguidos) sem folga. Diagnóstico por fixture; base de produção não lida.
- **Decisão do usuário (pergunta na sessão):** lançar a 2ª folga também
  quando, sem ela, passaria de 5 dias seguidos sem folga. Vale para todos.
- **Correção (js/data.js):** `getScaleCode` + `secondFolgaNeededForSixthDay`
  (janela de 5 dias para trás/frente; só F/D quebram; férias/atestado/
  licença/suspensão zeram; manual no dia prevalece). Não retroativo: a 2ª
  folga só existe a partir de 21/12/2026. Nenhum dado gravado é alterado — o
  código é calculado.
- **Testes:** verify-segunda-folga 56 (+11, seção 7 caso Rosana);
  verify-folga-sexto-dia e verify-cobertura-domingos ajustados ao novo
  comportamento. npm test 47/47; npm run validate 41/41.

**Publicação:** versão `20261129.06`, commit `704d9e1` + carimbo; commit,
deploy e push autorizados pelo usuário em 2026-11-29 ("sim").

## 2026-11-29 (9) — Escala salva sempre: todas as regras viram só alerta

Pedido: "o sistema continua não permitindo salvar a escala, mesmo com a Rosana
tendo 1 folga entre 21 a 27-12. Corrija o erro. Depois quero que retire todas
as regras de bloqueio para salvar a escala, manter apenas os alertas."

- **Causa:** a semana 21–27/12/2026 é a 1ª cobrada pela 5x2, que exigia **2**
  folgas (F ou D) na semana e bloqueava o Salvar; com 1 folga a Rosana ficava
  "1 de 2". Também bloqueavam: cobertura dos postos TR/TM/MR e domingos
  intercalados da Rosana.
- **Correção (js/escala.js):** `saveScaleDraft` grava sempre o rascunho; 5x2,
  domingos intercalados, cobertura (todos os postos) e folga no 6º dia viram
  aviso na mensagem "Escala salva com avisos". Pop-ups de bloqueio
  (`show5x2ViolationsPopup`, `showSafetyPopup`) removidos; faixas da tela
  passam a dizer "só aviso — não impede salvar". Regras de cálculo
  (`scale-5x2.js`, `scale-rules.js`) inalteradas.
- **Testes:** verify-escala-editar-salvar (salva sem as 2 folgas, com aviso),
  verify-cobertura-domingos-ui (TM salva com aviso), verify-escala-5x2 e
  verify-folga-sexto-dia (sem `return false`/pop-ups no Salvar).
  npm test 47/47; npm run validate 41/41.
- Nenhum dado de produção lido ou alterado.

**Publicação:** versão `20261129.05`, commit `a6fafe4` + carimbo; commit,
deploy e push autorizados pelo usuário em 2026-11-29 ("sim").

## 2026-11-29 (8) — Encerramento da sessão

Sessão encerrada a pedido do usuário. Entregue e aprovado: `20261129.04`
(alerta de folga no 6º dia — máx. 5 dias seguidos sem folga), commits
`9c0743d`, `d52a440`, `200b8e5`. Pendências do usuário (pela tela): ajustar
folga fixa/2ª folga da Rosana para 21–27/12 (dezembro não salva sem isso);
configurar a Jéssica (Sábado + 2ª folga fixa Domingo); posto dos 5 titulares
e coberturas TR/TM/MR de dez/2026. Sugestões: geração automática pôr a 2ª
folga no 6º dia; domingos alternados para todas as funcionárias (CLT art.
386); alerta do 6º dia no Dashboard.

## 2026-11-29 (7) — Rosana sem folga em 21–27/12 + folga no 6º dia (alerta)

Pedido: a escala não salva porque a Rosana não tem folga de 21 a 27/12;
analisar o erro e revisar as regras pela legislação, com o critério "trabalhar
5 dias e folgar no sexto".

- **Diagnóstico (fixtures; leitura da base não autorizada nesta sessão):** o
  bloqueio está correto — é a 5x2 (`Scale5x2.validateMonth`). 27/12 é o 4º
  domingo de dez/2026; com domingos 1º+3º ele é trabalhado e, na semana sem
  domingo de folga, só a folga fixa e a 2ª folga 5x2 cobrem a semana. "0 de 2"
  só acontece se a folga fixa da Rosana não estiver valendo em 21–27/12 (campo
  vazio, histórico de folga fixa, ou folga sobrescrita na grade); "1 de 2" =
  falta a 2ª folga 5x2 no cadastro. Correção é de dado (cadastro/grade), pelo
  usuário.
- **Lacuna encontrada:** a 5x2 por semana calendário aceitava até 10 dias
  seguidos sem folga; e a geração pelo cadastro cria 6 dias seguidos na virada
  de semana (2ª folga não lançada na semana com domingo de folga).
- **Decisão do usuário:** manter 2 folgas/semana (bloqueia) + máx. 5 dias
  seguidos **só alerta**. `Scale5x2.consecutiveWorkAlerts` + faixa na escala +
  aviso no salvar. Comentários "2026-11-30" corrigidos para 29/11.
- **Arquivos:** js/scale-5x2.js, js/escala.js, js/data.js e js/scale-rules.js
  (só comentários), scripts/verify-folga-sexto-dia.mjs (30),
  scripts/run-validate.mjs, PROJECT_RULES.md.
- **Testes:** npm test 47/47; npm run validate 41/41.
- **Publicação:** versão `20261129.04`, commit `9c0743d` + carimbo; commit,
  deploy e push autorizados pelo usuário em 2026-11-29.
- **Aprovação:** usuário aprovou a `20261129.04` em 2026-11-29 ("tudo certo,
  aprovado").

## 2026-11-29 (6) — Encerramento da sessão

Sessão encerrada a pedido do usuário. Entregue e aprovado: `20261129.03`
(cobertura de Fernando/NM e Carlos Andrey/NR apenas alerta), além da
`20261129.02` já encerrada antes. Pendências do usuário (pela tela): conferir o
posto dos 5 titulares no cadastro; lançar coberturas TR/TM/MR de dez/2026 (e a
folga da Rosana em 06/12 se trabalhou em 29/11); configurar a Jéssica. Ajuste
técnico menor pendente: comentários em js/data.js, js/scale-rules.js e
js/escala.js citam "2026-11-30" (data correta 29/11) — corrigir na próxima
alteração de código. Só documentação; sem deploy.

## 2026-11-29 (5) — Cobertura de Fernando (NM) e Carlos Andrey (NR) vira só alerta

Pedido: "ao invés de não permitir salvar a escala, mantenha apenas o alerta e
permita salvar a escala, apenas para eles, demais regras mantidas".

- `js/data.js`: `COVERAGE_ALERT_ONLY_CODES = ["NM", "NR"]` e
  `isCoverageAlertOnly` — a regra segue o posto (sucessor herda o alerta).
- `js/scale-rules.js`: violação de cobertura com `blocking` (false para NM/NR).
- `js/escala.js`: Salvar só bloqueia pelas pendências que bloqueiam (TR, TM,
  MR e domingos da Rosana); faixa separada "Atenção — cobertura sem código (só
  aviso, não impede salvar)"; mensagem "Escala salva com avisos: N dia(s) sem
  cobertura nos postos NM/NR (só aviso)".
- Testes: `verify-cobertura-domingos` 65 (+5) e `verify-cobertura-domingos-ui`
  26 (André/TM bloqueia, Fernando/NM salva com alerta).
- Nenhum dado de produção alterado.

**Publicação:** versão `20261129.03`, commit `9b56afa` + carimbo; commit e
deploy autorizados pelo usuário em 2026-11-29 ("sim"); push autorizado em seguida ("sim").
**Aprovação:** usuário aprovou a `20261129.03` em 2026-11-29 ("tudo certo, aprovado").
(Comentários no código citam "2026-11-30" por engano; a data correta é 29/11.)

## 2026-11-29 (4) — Encerramento da sessão

Sessão encerrada a pedido do usuário. Entregue e aprovado: `20261129.02`
(domingos alternados com 3 domingos em mês de 5, cobertura obrigatória por
posto, domingos intercalados da Rosana, sucessão do posto ao inativar).
Pendências do usuário (pela tela): conferir o posto dos 5 titulares no
cadastro e lançar os códigos de cobertura da escala de dez/2026 (e folga da
Rosana em 06/12 se trabalhou em 29/11). Pendente desde a sessão anterior:
configurar a Jéssica (Sábado + 2ª folga fixa Domingo). Só documentação; sem deploy.

## 2026-11-29 (3) — Domingos alternados (3 em mês de 5) + cobertura obrigatória + domingos intercalados da Rosana

Pedido: (1) campo de domingos de folga — mês com 5 domingos = 3 domingos
alternados; renomear o campo; (2) Rosana: domingos sempre intercalados, senão a
escala não salva; (3) Fernando Conceição, Carlos Andrey, Rosana Freitas,
Catherina Vitória e André Justo: de folga/domingo, alguém precisa estar no
horário deles, senão a escala não salva; (4) a regra passa para quem assumir
o lugar de quem for desligado.

Decisões do usuário (perguntas na sessão): cobertura = **código de cobertura
na escala**; vale para **qualquer dia sem trabalhar**; sucessão por
**marcação no cadastro**; códigos: Fernando **NM**, Carlos Andrey **NR**
(Catherina TR, André TM, Rosana MR como antes).

- `js/data.js`: `isFiveSundayAlternating` / `monthHasFiveSundays` /
  `cadastroAlternatingForDate` (regime no histórico de domingos, não
  retroativo; desde dez/2026); `getScaleCode` e `weekHasCadastroSundayOff`
  com 1º/3º/5º em mês de 5; cobertura: `COVERAGE_SEED`,
  `resolveCoverageCodeForDate`, `getCurrentCoverageCode`,
  `scheduleCoverageChange`, `transferCoveragePost`, `nameMatchesTokens`;
  `upsertEmployee` grava `coverageHistory` (campo `coverageCode`) e trata
  troca só do regime alternado.
- `js/scale-rules.js`: `validateCoverageForMonth`,
  `validateAlternatingSundaysForMonth` (puras, sobre `getCode`).
- `js/escala.js`: Salvar bloqueia com pop-up de segurança após a 5x2; faixa
  de aviso na tela.
- `js/funcionarios.js`: "Domingos alternados" (par intercalado automático),
  campo "Posto com cobertura obrigatória", pop-up de inativação pergunta quem
  assume o posto, Excel coluna AF, textos da sugestão 5x2.
- `js/scale-5x2.js`: sugestão considera 1º/3º/5º em mês de 5 domingos.
- Testes: novos `verify-cobertura-domingos.mjs` (60) e
  `verify-cobertura-domingos-ui.mjs` (22, navegador), cadastrados no
  `run-validate`. Ajustados (efeito esperado da regra): `verify-segunda-folga`
  (jan/2027 agora 1º/3º/5º; excesso da sugestão só no domingo),
  `verify-exportar-excel` (coluna AF), `verify-inativos-visibilidade`
  (assinatura nova), `verify-escala-editar-salvar` (André da fixture sem
  posto — suíte é só da 5x2). `npm test` 47/47, `npm run validate` 40/40.
- **Nenhum dado de produção alterado.** Postos iniciais reconhecidos pelo nome
  só em memória.

**Publicação:** versão `20261129.02`, commit `7b3c5e5` + carimbo; commit e
deploy autorizados pelo usuário em 2026-11-29 ("sim, pode fazer o commit e
deploy"); push autorizado em seguida ("sim, pode fazer o push").
**Aprovação:** usuário aprovou a `20261129.02` em 2026-11-29 ("tudo certo,
aprovado").

## 2026-11-29 (2) — Aprovação da 20261129.01 + dúvida sobre domingos e 5x2

Usuário: "Ok aprovado" — aprovada em produção a `20261129.01` (2ª folga fixa).

Dúvida respondida (sem alteração de código): na semana (seg→dom) em que o
funcionário tem domingo de folga pelo cadastro, a 2ª folga da 5x2 NÃO é
lançada — o domingo é a 2ª folga daquela semana (`weekHasCadastroSundayOff`).
Vale igual para 1 domingo/mês e para 2 domingos (regime feminino, ex.:
Rosana): só as semanas com DOM perdem a 2ª folga da 5x2; VT, Dashboard e
Feriados acompanham (todos leem `getScaleCode`). Não precisa lançar manual.
O campo "2ª folga fixa" (caso Jéssica) é diferente: vale toda semana e não é
cancelado pelo domingo — usar só para quem folga sempre os mesmos 2 dias.
Simulado com fixtures (jan/2027). Só documentação; sem deploy (sem mudança
de código).

## 2026-11-29 — Cadastro: 2ª folga fixa (2 folgas fixas por semana)

Pedido: a Jéssica (Chez Pitu) folga todo sábado e domingo, independente da
regra 5x2 — permitir definir 2 folgas fixas no caso dela.

- `js/data.js`: campos `fixedDay2` / `fixedDay2History` (histórico igual ao da
  folga fixa — não retroativo), `resolveFixedDay2ForDate`; `getScaleCode`
  lança FOLGA (domingo = DOM) e, com ela vigente, ignora a 2ª folga da 5x2 e
  os domingos adicionais; `upsertEmployee` recusa 2ª folga fixa = folga fixa.
- `js/funcionarios.js`: campo "2ª folga fixa" no formulário, validação, aviso
  ao salvar, lista ("Sábado + Domingo"), sugestão 5x2 trava e não grava quem
  tem 2ª folga fixa, Exportar Excel com coluna AE "2ª folga fixa" (fim) e
  coluna X "Não se aplica (2 folgas fixas)".
- `js/escala.js`: coluna "Folga fixa" do CSV mostra as duas folgas.
- `js/manual.js`: parágrafo da 2ª folga fixa.
- Testes: `scripts/verify-segunda-folga-fixa.mjs` (23, novo, cadastrado em
  `run-validate.mjs`), `verify-exportar-excel.mjs` (49), `npm test` 47/47,
  `npm run validate` 38/38.
- Nenhum dado de produção alterado. A configuração da Jéssica (Folga fixa
  Sábado + 2ª folga fixa Domingo) será feita pelo usuário na tela, valendo a
  partir da data em que salvar.

**Publicação:** versão `20261129.01`, commit `5499cec` + carimbo; autorizados
pelo usuário em 2026-11-29 ("sim pode seguir commit e deploy").

## 2026-11-23 (3) — Encerramento da sessão

Sessão encerrada a pedido do usuário. Entregue e aprovado: `20261123.01`
(data de compensação única) + correção dos dados de Carlos Mathews e André
Elias. Sugestões adiadas pelo usuário ("agora não"): auditoria somente leitura
de datas repetidas nos demais funcionários e conferência dos recibos de VT de
jun/set/out da Pengold. Só documentação; sem deploy.

## 2026-11-23 (2) — Aprovação da versão 20261123.01

Usuário: "tudo certo, aprovado". Aprovadas em produção a `20261123.01` (regra
de data de compensação única por funcionário) e a correção dos dados de Carlos
Mathews e André Elias (Pengold). Só documentação; sem deploy.

## 2026-11-23 — Feriados: data de compensação única (regra) + diagnóstico Carlos/André

Relato: no Controle de Feriados (Pengold), Carlos Mathews e André Elias tinham a
mesma data de compensação em feriados distintos.

Causa raiz (leitura em produção, sem gravar):
- CO da escala ligado ao feriado errado (Carlos: CO 10/06 **e** 12/06 apontando
  ambos para Corpus Christi; CO 13/06 → Padroeira, 23/08 → Finados, 26/10 →
  Consciência Negra; André: CO 18/08 → Independência), enquanto outro feriado
  recebia a mesma data pela tabela. `reconcileCoCompensationLinks` reimpõe a
  ligação da escala, então corrigir só a data na tabela não basta.
- Trocar o feriado de um CO no mesmo dia não desfazia o vínculo anterior.
- Não existia checagem de data repetida na tabela, formulário ou importação.

Código (regra nova — ver PROJECT_RULES.md → "Data de compensação única"):
- `js/data.js`: `findCompensationDateConflict`, `compensationDateConflictMessage`;
  aplicadas em `applyManualScaleEntry`, `linkScaleCoToHoliday` e
  `importHolidaysBatch`; troca de feriado no CO desfaz o vínculo anterior.
  `isCoDateAlreadyLinked` removida (substituída).
- `js/feriados.js`: `setCompensationDate` e `submitWorkedHolidayForm` recusam
  com o aviso.
- `scripts/verify-compensacao-unica.mjs` (29 testes, inclui réplica do caso
  Carlos) cadastrado em `run-validate.mjs`.
- `npm test` 47/47, `npm run validate` 37/37.

Correção de dados (Pengold), com autorização explícita do usuário ("sim pode
corrigir os dados"), em 2026-11-23 ~19:40Z. Cada data pedida passou a ser um
CO da escala ligado ao feriado certo (`manualScale` + `manualScaleMeta` carimbado
com `AppData.now()`; item com `linkedFromScale` + `scaleCoDate`) — assim o merge
entre PCs (que une `linkedFromScale` com OU) não traz a data antiga de volta:
- Carlos Mathews: 10/06→Trabalhador, 11/06→Corpus Christi (novo CO),
  12/06→Padroeira de Búzios, 13/06→Comércio Hoteleiro, 29/06→Finados (novo CO),
  23/08→Aniversário de Búzios, 05/10→Consciência Negra (novo CO), 26/10→Natal.
  Já corretos e intocados: 15/06 (12/10), 05/11 (01/01/27), 16/11 (09/02/27),
  29/05 (Sexta-Feira Santa), 06/06 (São Jorge).
- André Elias: 18/08→Padroeira de Búzios, 17/09→Independência (novo CO). Demais
  intocados.
Sem `runScaleIntegrations`/seed/migração. Backup do estado anterior guardado
fora do repositório. Conferido após recarregar e lendo direto do Firebase:
datas conforme o pedido, nenhuma data repetida nos dois funcionários.
Nenhum outro funcionário alterado.

**Publicação:** versão `20261123.01`, commit `4986a82` + carimbo; autorizados
pelo usuário em 2026-11-23 ("sim, pode fazer commit, push e deploy").

## 2026-11-22 (20) — Encerramento da sessão: documentação atualizada

Atualizados com as mudanças `.10`–`.12`: `MANUAL_USUARIO.md` (relatório de
comissões por empresa, exclusão sem Lixeira, "+N inativos"), `TEST_CHECKLIST.md`
(Cargos e Salários) e `js/manual.js` (comissões por empresa). Só
documentação/texto do manual. **Publicação:** versão `20261122.13`, commit
`d41b08c` + carimbo; autorizados pelo usuário em 2026-11-22.

## 2026-11-22 (19) — Aprovação das versões 20261122.11 e .12

Usuário: "tudo certo, aprovado". Aprovadas em produção: `.11` (tela de
Cargos sem botão Lixeira; função excluída sai da lista) e `.12` (coluna de
ativos com "+N inativo(s)"). Todas as entregas do dia (`.01` a `.12`)
aprovadas. Só documentação; sem deploy.

## 2026-11-22 (18) — Cargos: coluna de ativos com "+N inativo(s)"

Dúvida do usuário: coluna "Funcionários ativos" mostrava "4" e embaixo "5 no
total". Não era erro (total = ativos + inativos vinculados). A pedido do
usuário, o texto de baixo passa a ser "+1 inativo" / "+N inativos", e nada
quando não há inativos. Dica ao passar o mouse mantida.

- `js/cargos.js`: `inactiveNoteHTML`.
- `scripts/verify-cargos-vagas-ui.mjs` [10]: +4 testes — 90/90.
- `npm test` 47/47, `npm run validate` 36/36. Captura conferida.
- Dados de produção: nenhum alterado. **Publicação:** versão `20261122.12`,
  commit `cb96254` + carimbo; autorizados pelo usuário em 2026-11-22.

## 2026-11-22 (17) — Cargos e Salários sem botão Lixeira

Pedido do usuário: "remova a opção de lixeira, ao excluir uma função já deve
sair da lista". A exclusão já tirava a função da lista; removido o botão
"Lixeira (N)" da tela de Cargos e Salários e a menção à Lixeira na confirmação
e no aviso ("Função "X" excluída."). **Regra fixa preservada:** a cópia
continua em `deletedArchive` + tombstone (nada some); restauração só por
suporte técnico. Quadro de Vagas e demais telas mantêm a Lixeira.

- `js/cargos.js`: sem botão/handler da Lixeira; textos de exclusão.
- `js/manual.js`, `PROJECT_RULES.md` (Cargos e Salários, item 7).
- `scripts/verify-cargos-vagas-ui.mjs` [9]: +4 testes (sem botão; some da
  lista; cópia arquivada; confirmação sem Lixeira) — 86/86.
- `npm test` 47/47, `npm run validate` 36/36.
- Dados de produção: nenhum alterado. **Publicação:** versão `20261122.11`,
  commit `4e8ab16` + carimbo; autorizados pelo usuário em 2026-11-22.

## 2026-11-22 (16) — Aprovação da versão 20261122.10

Usuário: "tudo certo aprovado". Aprovada em produção a `.10` (relatório de
Cargos com só as comissões vinculadas à empresa) e as correções de dados
(Camareira → Frigobar; explicações copiadas para a Pengold).

## 2026-11-22 (14) — Correção de dado: Camareira na Taxa de Serviço Frigobar

Relato: o relatório de Cargos e Salários (Chez Pitu), na explicação da
"Taxa de Serviço Bar", listava Camareira. Causa: **dado**, não código — a
função Camareira estava marcada com `taxa-servico-bar` (a explicação da
comissão diz que o Bar vai para garçons, barman e cozinha; a do Frigobar,
"apenas para camareiras"). Relatório e tela já listam só as funções marcadas
(`rh-reports.js` `cargosComissoesHTML`, `cargos.js` `comissoesTabHTML`).

Com autorização explícita do usuário ("sim, pode trocar para frigobar"):
na função Camareira (Chez Pitu) `taxa-servico-bar` → `taxa-servico-frigobar`,
via `RhCatalog.saveCargo` (mesma rotina da tela; salário, CBO, insalubridade,
gratificação e históricos preservados). Conferido após recarregar: gravado no
Firebase; relatório mostra Frigobar → Camareira, Bar → nenhuma. Sem alteração
de código, sem deploy.

Usuário: "taxa de serviço bar só existe na empresa pengold". Conferido: na
Pengold as funções de bar/cozinha já estão marcadas, mas `comissoes` da
Pengold está vazio (todas as explicações foram escritas na Chez Pitu).

## 2026-11-22 (15) — Relatório de Cargos: só comissões vinculadas à empresa

Decisão do usuário: no relatório de cada empresa, a seção Comissões mostra só
as comissões que alguma função **daquela empresa** recebe (some "Funções:
nenhuma"); sem nenhuma, aviso "Nenhuma comissão vinculada a funções desta
empresa". A tela de Comissões continua listando todas para edição.

- `js/rh-reports.js` (`cargosComissoesHTML`): filtra comissões sem função.
- `scripts/verify-rh-reports.mjs`: +3 testes (só funções marcadas; comissão
  sem função fora; aviso para empresa sem comissão).
- Testes: verify-rh-reports 29/29, `npm test` 47/47, `npm run validate` 36/36.
- **Publicação:** versão `20261122.10`, commit `519785a` + carimbo; autorizados
  pelo usuário em 2026-11-22.

Dado (autorizado pelo usuário — "Copiar as 3" / "pode copiar"): copiadas
para a Pengold as explicações de Taxa de Serviço Bar, Comissão Ocupação e PL
Anual da Chez Pitu, via `RhCatalog.saveComissao` em produção. A Pengold não
tinha nenhuma explicação (nada sobrescrito); Chez Pitu intacta. Conferido após
recarregar: gravado no Firebase.

## 2026-11-22 (13) — Aprovação das versões 20261122.08 e .09

Usuário: "tudo certo, aprovado". Aprovadas em produção: `.08` (admissões por
etapas; cadastro do funcionário só ao concluir) e `.09` (vaga amarrada à
função na admissão). Todas as entregas do dia (`.01` a `.09`) aprovadas. Só
documentação; sem deploy.

## 2026-11-22 (12) — Admissão: vaga amarrada à função

Pedido do usuário: na Nova admissão, após escolher a função, a lista de vagas
mostrava todas as vagas; deve mostrar só as da função selecionada.

- `js/quadro-vagas.js`: `vagaOptions(selectedId, cargoId)` filtra pela função
  ("Nenhuma vaga para esta função" quando não houver); trocar a função refaz a
  lista e limpa vaga de outra função; escolher a vaga sem função preenche a
  função da vaga.
- `js/rh-catalog.js`: `saveAdmissao` recusa vaga de outra função.
- Testes: `verify-quadro-vagas` 56, `verify-cargos-vagas-ui` 82.
- Dados de produção: nenhum alterado. **Publicação:** versão `20261122.09`,
  commit `304c12b` + carimbo; autorizados pelo usuário em 2026-11-22.

## 2026-11-22 (11) — Admissões: etapas do processo e cadastro só ao concluir

Pedido do usuário: "Nova admissão" deve mostrar as etapas do processo (ASO
marcado para tal data, documentação enviada à contabilidade em tal data…) e,
só após o processo concluído, ir para o Cadastro de Funcionários. (Ideia
anterior de abrir o cadastro direto foi descartada pelo usuário — evita
funcionário na Escala/VT antes de começar.)

- `js/rh-catalog.js`: `ADMISSION_STEPS` (5 etapas com data), `admissionProgress`,
  situação derivada em `saveAdmissao` (nova situação "Pronta para cadastro"),
  `linkAdmissaoEmployee`; compatível com admissões antigas.
- `js/quadro-vagas.js`: Admissões em cartões com linha do tempo; formulário com
  as datas das etapas e "Admissão cancelada"; botão "Cadastrar funcionário →"
  só com todas as etapas → abre Cadastro de Funcionários pré-preenchido e, ao
  salvar, vincula a admissão.
- `js/funcionarios.js`: `openEmployeeFromAdmission(prefill, onSaved)` (pop-up
  real do cadastro, pré-preenchido, aviso para completar; `onSaved` após
  `upsertEmployee`). `js/rh-reports.js`: etapas no PDF. CSS das etapas.
- Testes: `verify-quadro-vagas` 54, `verify-cargos-vagas-ui` 78 (fluxo
  completo no Chrome: etapas parciais sem botão e sem funcionário; completas
  liberam; cadastro pré-preenchido; fechar não grava; salvar vincula).
- Dados de produção: nenhum alterado. **Publicação:** versão `20261122.08`,
  commit `174d51f` + carimbo; autorizados pelo usuário em 2026-11-22.

## 2026-11-22 (10) — Aprovação das versões 20261122.04 a .07

Usuário: "tudo certo, aprovado". Aprovadas em produção: `.04` (escolaridade,
atribuições, requisitos e cartões), `.05` (CBO menor, Urgente maior,
quantidade sem admitidos), `.06` (dados do cartão em uma linha) e `.07`
(etiqueta de entrevista agendada). Com isso, todas as entregas do dia
(`.01` a `.07`) estão aprovadas. Só documentação; sem deploy.

## 2026-11-22 (9) — Etiqueta de entrevista agendada no cartão da vaga

Pedido do usuário: quando houver entrevista agendada para a vaga, mostrar um
banner pequeno no espaço em branco da linha de Editar/Excluir.

- `js/rh-catalog.js`: `interviewsForVaga` (candidatos "Agendado" da vaga:
  hoje, próximas, sem data, passadas — só leitura; "hoje" pela data LOCAL via
  `localTodayISO`, pois `todayISO()` é UTC e vira o dia às 21h em Brasília);
  candidato ganha `time` (HH:MM opcional, inválido descartado).
- `js/quadro-vagas.js`: etiqueta 📅 no topo do cartão ("Entrevista · Nome ·
  dd/mm às hh:mm", "Hoje às …" em destaque, passada em alerta "atualizar
  situação", +N, dica com todas, clique abre R&S); campo "Horário da
  entrevista" no candidato e horário na tabela R&S. `js/rh-reports.js`: horário
  no PDF. `css/rh-catalog.css`: estilos da etiqueta.
- Docs: PROJECT_RULES, manuais, TEST_CHECKLIST.
- Testes: `verify-quadro-vagas` 46, `verify-cargos-vagas-ui` 68 (etiqueta na
  mesma linha de Editar/Excluir, sem sobrepor, clique leva ao R&S).
- Dados de produção: nenhum alterado. **Publicação:** versão `20261122.07`,
  commit `e32222f` + carimbo; autorizados pelo usuário em 2026-11-22.

## 2026-11-22 (8) — Vagas em aberto: dados do cartão em uma só linha

Pedido do usuário: Setor, Quantidade, Contrato, Motivo, Abertura, Prazo
desejado, Gestor solicitante e Escolaridade na mesma linha (Escolaridade caía
sozinha na linha de baixo).

- **Causa:** grade `auto-fill` com mínimo de 170px — na largura do cartão
  cabiam 7 colunas; a 8ª (Escolaridade) descia sozinha.
- `css/rh-catalog.css`: grade fixa de 8 colunas iguais; até 1100px vira 2
  linhas de 4 e até 600px 4 linhas de 2 (sempre completas); rótulo em uma
  linha (0,68rem). `js/quadro-vagas.js`: rótulo com dica (`title`).
- Teste: `verify-cargos-vagas-ui` 62 — mede no Chrome: 1 linha a 1500px e a
  1280px sem rótulo cortado; 2 linhas de 4 a 1000px.
- Dados de produção: nenhum alterado. **Publicação:** versão `20261122.06`,
  commit `9b8b227` + carimbo; autorizados pelo usuário em 2026-11-22.

## 2026-11-22 (7) — Vagas em aberto: ajustes de leitura do cartão

Pedido do usuário: fonte do CBO menor, fonte do "Urgente" um pouco maior e
Quantidade só com o número (sem "admitidos" nesta aba).

- `js/quadro-vagas.js`: CBO em `.vaga-card-cbo`; prioridade em
  `.vaga-card-priority`; Quantidade = só o número. Admitidos seguem no Painel
  RH e no relatório PDF.
- `css/rh-catalog.css`: CBO 0,72rem (11,5px); prioridade 13px (status 11px).
- Teste: `verify-cargos-vagas-ui` 59 (mede as fontes no Chrome e confere a
  Quantidade sem admitidos).
- Dados de produção: nenhum alterado. **Publicação:** versão `20261122.05`,
  commit `b778722` + carimbo; autorizados pelo usuário em 2026-11-22.

## 2026-11-22 (6) — Quadro de Vagas: escolaridade, atribuições, requisitos e cartões

Pedido do usuário: campos de escolaridade, atribuições do cargo, requisitos
obrigatórios, desejáveis e diferenciais; melhorar a visualização de "Vagas em
aberto" (observação em linha reta conflitando com Editar/Excluir).

- **Causa (visual):** a tabela tinha 11 colunas; a observação longa ocupava a
  coluna antes de "Ações" e empurrava/espremia Editar/Excluir.
- `js/rh-catalog.js`: `ESCOLARIDADES`, `VAGA_PERFIL_FIELDS` (atribuicoes,
  requisitosObrigatorios, requisitosDesejaveis, requisitosDiferenciais) em
  `saveVaga`; `lastVagaPerfil` (sugestão para vaga nova da mesma função).
- `js/quadro-vagas.js`: vagas em **cartões** (título com CBO, prioridade e
  status; Editar/Excluir no topo; dados em grade; atribuições, requisitos e
  observações em blocos com quebra de linha); formulário com escolaridade e os
  4 textos; sugestão do perfil só em campos vazios.
- `css/rh-catalog.css`: estilos dos cartões. `js/rh-reports.js`: coluna
  Escolaridade e linha de perfil sob cada vaga no PDF.
- Docs: PROJECT_RULES (Quadro de Vagas), manuais, TEST_CHECKLIST.
- Testes: `verify-quadro-vagas` 39, `verify-rh-reports` 26,
  `verify-cargos-vagas-ui` 56 (inclui checagem geométrica: observação longa
  quebra dentro do cartão e não sobrepõe Editar/Excluir).
- Dados de produção: nenhum alterado (vagas antigas seguem válidas; campos
  novos vazios).
- **Publicação:** versão `20261122.04`, commit `1835bde` (feat) + carimbo;
  commit, push e deploy autorizados pelo usuário em 2026-11-22.

## 2026-11-22 (5) — Aprovação e revisão final da documentação

Usuário: "tudo certo e aprovado — revise todos os arquivos e atualize os
necessários". Entregas `20261122.01` a `.03` aprovadas.

- Revisão de código das entregas do dia (merge por id, listas vazias no RTDB,
  Lixeira, escape de HTML nos relatórios, cargos legados, logo no PDF via
  `companyInfo.logoDataUrl` importado do Storage no boot): nenhum defeito.
- Documentação atualizada: `CHANGELOG.md` (entrada 2026-11-22),
  `PROJECT_STATUS.md` (versão, último deploy, módulos, testes, evolução),
  `TEST_CHECKLIST.md` (Cargos e Salários, Quadro de Vagas, Cadastro; item de
  cobertura TR/TM/MR corrigido — regras retiradas em 17/11), `ARCHITECTURE.md`
  (`rh-reports.js`), `BUGS_CONHECIDOS.md` (risco de versão antiga aberta x
  `ferias/{empresa}.__rh`), `.claude/project-state.md`.
- Sem mudança de código; sem deploy (só documentação).

## 2026-11-22 (4) — CBO repetido com aviso + campo Gratificação

Pedido do usuário: CBO de outra função só avisa e, com confirmação, permite;
novo campo Gratificação (R$, formato do salário).

- `js/data.js`: `findCargoConflict` só bloqueia NOME repetido;
  `findCboShared` (novo) lista funções de outra família com o mesmo CBO.
- `js/rh-catalog.js`: `saveCargo` lança `CBO_SHARED` até `confirmCboShared`;
  grava `cboShared` {with, by, at}; reconfirma só se o CBO mudar.
  `gratificacao` + `gratificacaoHistory`; `remuneracaoCargo`.
- `js/cargos.js`: confirmação "Deseja atribuir o mesmo CBO…?", aviso "⚠ também
  em …" na tabela; campo e coluna Gratificação; histórico.
- `js/funcionarios.js`: gratificação somente leitura no pop-up; Excel AD.
- `js/rh-reports.js`: coluna Gratificação; folha e remuneração incluem a
  gratificação.
- Testes: `verify-cargos-salarios` 100, `verify-rh-reports` 23,
  `verify-cargos-vagas-ui` 49, `verify-exportar-excel` 46 (A1:AD4).
- Dados de produção: nenhum alterado.
- **Publicação:** versão `20261122.03`, commit `4c53b99` (feat) + carimbo;
  commit, push e deploy autorizados pelo usuário em 2026-11-22.

## 2026-11-22 (3) — Salário base da insalubridade + relatórios PDF

Pedido do usuário: salário base para cálculo ao lado da insalubridade; depois,
opção de gerar relatórios em PDF.

- `js/rh-catalog.js`: `cargo.insalubridadeBase` (R$, só com insalubridade),
  `insalubridadeValor` (base × %, ao centavo); base no histórico.
- `js/cargos.js`: campos "Salário base para cálculo" e "Valor da
  insalubridade" (calculado na hora) ao lado da insalubridade; valor e base na
  tabela; botão "Relatório PDF" (Funções e Salários e Comissões).
- `js/funcionarios.js`: pop-up mostra "40% (grau máximo) — R$ 607,20";
  Excel colunas AB (base) e AC (valor).
- `js/rh-reports.js` (novo): relatórios PDF de Cargos e Salários (funções +
  folha estimada, comissões, funcionários por função) e Quadro de Vagas
  (painel, vagas, R&S, admissões, paisagem), com escolha de seções; iframe
  isolado, somente leitura, texto escapado. `js/quadro-vagas.js`: botão
  "Relatório PDF". `index.html`: script novo.
- Testes: nova `verify-rh-reports.mjs` (21); `verify-cargos-salarios` 91,
  `verify-cargos-vagas-ui` 44 (gera os 2 PDFs no Chrome),
  `verify-exportar-excel` 45 (A1:AC4).
- Dados de produção: nenhum alterado.
- **Publicação:** versão `20261122.02`, commit `66ad6d2` (feat, inclui a
  entrada (2) — insalubridade) + carimbo; commit, push e deploy autorizados
  pelo usuário em 2026-11-22.

## 2026-11-22 (2) — Insalubridade na função (Cargos e Salários)

Pedido do usuário: opção para cadastrar insalubridade e informar o percentual.

- `js/rh-catalog.js`: `cargo.insalubridade` (%, 0,01–100) +
  `insalubridadeHistory`; graus CLT art. 192 (10/20/40) e percentual próprio
  (CCT/laudo); `parsePercent`, `insalubridadeLabel`. Edição sem o campo
  mantém o valor.
- `js/cargos.js`: campo no formulário (Não / grau mínimo / médio / máximo /
  outro percentual), coluna na tabela, histórico no pop-up.
- `js/funcionarios.js`: insalubridade da função somente leitura no pop-up
  (fora do payload); Exportar Excel coluna AA "Insalubridade (%)".
- Docs: PROJECT_RULES (item 8), CLAUDE.md, manuais.
- Testes: `verify-cargos-salarios` 84, `verify-cargos-vagas-ui` 37,
  `verify-exportar-excel` 44 (autofiltro A1:AA4).
- Dados de produção: nenhum alterado. (Base de cálculo implementada em (3).)
- **Publicação:** junto com (3), versão `20261122.02`.

## 2026-11-22 — Novas abas: Cargos e Salários + Quadro de Vagas

Pedido do usuário: aba **Cargos e Salários** por empresa (Função, Salário, CBO,
Comissões em lista suspensa; sub-aba Comissões com explicação editável), com
CBO exclusivo por função e um salário por função; Cadastro de Funcionários
escolhendo a função na lista e herdando salário/CBO (não editáveis lá); funções
iniciais = cargos do cadastro com grafia padronizada. Depois, aba **Quadro de
Vagas** por empresa, baseada na planilha "Controle de Vagas" do RH (guias →
sub-abas).

- **Leitura da base (somente leitura, 2026-11-22):** nenhum funcionário tinha
  salário/CBO; só `role`, com grafias mistas — Chez Pitu: "Enc. De Manutenção",
  "Aux. De Almoxarifado/Reservas"…; Pengold em MAIÚSCULAS, "GARÇON",
  "ALIMENTACAO", "SUB GERENTE". Planilha: 4 guias (Vagas em aberto, Painel RH,
  R&S, ADMISSÕES).
- **Dados (`js/data.js`):** coleções por empresa `cargos`, `comissoes`,
  `vagas`, `candidatos`, `admissoes` (`RH_COLLECTIONS`): shape no bloco, merge
  por id (newer-wins), tombstones por id, Lixeira (`cargo`, `vaga`,
  `candidato`, `admissao`) com restauração; `findCargoConflict` (nome/CBO);
  `upsertEmployee` grava `roleId`. Exporta `archiveDeletion`,
  `recordTombstone`, `newId`, `currentUserEmail`.
- **Sync (`js/firebase-sync.js`):** aninhado em `ferias/{empresa}.__rh` — sem
  nó novo de topo. Remoto sem `__rh` (versão antiga) não apaga o local.
- **Regras (`js/rh-catalog.js`, novo):** funções, comissões (grafia corrigida:
  "Frigobar", "Extensão"), padronização (`canonicalRoleName`: abreviações por
  extenso, acentos, caixa de título, "Garçom", "Subgerente"), vagas,
  candidatos, admissões e Painel RH.
- **Telas:** `js/cargos.js` e `js/quadro-vagas.js` (novos), `css/rh-catalog.css`
  (novo), `index.html` (2 itens no menu), `js/app.js`. Cadastro
  (`js/funcionarios.js`): Cargo só do catálogo da empresa (sem "Cadastrar novo
  cargo" quando há catálogo), CBO/salário somente leitura e fora do payload,
  cargo legado preservado com aviso; Exportar Excel ganha colunas Y (CBO) e Z
  (Salário). Empresa com catálogo vazio mantém o comportamento anterior.
- **Dados de produção:** nenhum alterado. A padronização dos cargos é feita
  pelo usuário no botão "Padronizar e importar do cadastro" (com confirmação).
- Regras: `PROJECT_RULES.md` ("Cargos e Salários (REGRA FIXA)", "Quadro de
  Vagas", "Transporte de Cargos/Vagas"), `CLAUDE.md`, `ARCHITECTURE.md`;
  manuais (`MANUAL_USUARIO.md`, `js/manual.js`).
- Testes: novas `verify-cargos-salarios.mjs` (68), `verify-quadro-vagas.mjs`
  (35), `verify-cargos-vagas-ui.mjs` (33, Chrome real); `verify-exportar-excel`
  atualizada (autofiltro A1:Z4, colunas CBO/Salário). `npm test` 47/47.
- **Ajuste a pedido do usuário (mesmo dia):** regra do CBO flexibilizada para
  função igualitária — níveis da mesma função (Cozinheiro I / Cozinheiro II;
  I…X, 1…99, Júnior/Pleno/Sênior no fim do nome) podem dividir o CBO
  (`cargoFamilyKey` em `findCargoConflict`); funções diferentes continuam com
  CBO exclusivo. `verify-cargos-salarios.mjs` → 75.
- **Publicação:** versão `20261122.01`, commit `e130610` (feat) + carimbo;
  commit, push e deploy autorizados pelo usuário em 2026-11-22.

## 2026-11-17 (6) — REGRA FIXA: alteração de folga no cadastro não é retroativa

Pedido do usuário: alterar a folga (ex.: domingo do Hudson) deve valer só a
partir da data da alteração; nada para trás. Decisões: folga fixa e domingos
valem a partir da DATA DA ALTERAÇÃO (folga fixa antes valia no 1º dia do mês
seguinte).

- **Defeito corrigido (ALTO):** `sundayOffWeeks` não tinha histórico — mudar
  os domingos de folga recalculava todos os domingos passados (escala, VT,
  auto-vínculo de feriado).
- `js/data.js`: `sundayOffWeeksHistory` + `scheduleSundayOffWeeks` +
  `cadastroSundayWeeksForDate` (usado por `getScaleCode` e pela 5x2);
  `scheduleFixedDayChange` passa a valer a partir de hoje (troca agendada com a
  regra antiga é respeitada; `getFixedDayChangeInfo` lê a data gravada).
- `js/funcionarios.js`: textos "vale a partir de hoje — nada para trás é
  alterado" (folga fixa e domingos).
- Regra fixa em `PROJECT_RULES.md` e `CLAUDE.md`; manual atualizado.
- Testes: nova `scripts/verify-folga-sem-retroativo.mjs` (19), cadastrada no
  validate. Dados de produção: nenhum alterado (o histórico é criado na
  próxima alteração de cada funcionário; registros sem histórico seguem o
  valor atual, igual a antes).
- **Publicação:** versão `20261117.08`, commit `c561f78` + carimbo; deploy e
  push autorizados pelo usuário em 2026-11-17.

## 2026-11-17 (5) — 2ª folga também no domingo (fim de semana)

Pedido do usuário: permitir sugerir a 2ª folga no domingo, pois há quem possa
folgar todo sábado e domingo (caso Jéssica).

- `js/data.js`: 2ª folga "Domingo" lança DOM em todos os domingos (a partir do
  início da 2ª folga; passado não muda).
- `js/scale-5x2.js`: domingo entra como candidato (sem penalidade de sex/sáb,
  limite ≤ 2 por setor); preferido para folga fixa no sábado; com domingo como
  2ª folga, o domingo "adicional" deixa de ser sugerido.
- `js/funcionarios.js`: opção "Domingo (todos)" no formulário e no quadro;
  aviso "fim de semana (sáb + dom)".
- Simulação com a base: Manutenção Chez Pitu passa de 1,5 para 0,8 folga/semana
  em sex/sáb; Bar Pengold sem ganho (domingos do setor já com 2).
- Testes: `verify-segunda-folga.mjs` 43; `verify-segunda-folga-ui.mjs` 19.
- **Publicação:** versão `20261117.07`, commit `49d7c02` + carimbo; deploy e
  push autorizados pelo usuário em 2026-11-17.

## 2026-11-17 (4) — 2ª folga semanal (5x2): cadastro, sugestão por setor e alerta na escala

Pedido do usuário: 2ª folga fixa para cumprir a 5x2, com análise prévia —
máx. 2 de folga no mesmo dia, sexta/sábado no mínimo, 2º domingo do regime
feminino como folga (restam ~2 folgas/mês a lançar); decisões: limite por
setor, regime feminino para todas as mulheres (marcado pelo usuário no quadro —
sem campo de sexo no cadastro), excesso só alerta, domingo para o Charles.

- **Análise (leitura da base):** todos com 1 folga fixa + 1 domingo/mês (só
  Rosana no regime de 2 domingos). Limite por empresa impossível (36 folgas ×
  14 vagas/semana); por setor cabe. Bar Pengold (6) leva ~3 folgas/semana a
  sex/sáb; Charles sem domingo de folga (Lei 10.101/2000, art. 6º).
- **Dados (`js/data.js`):** `secondFixedDayHistory` [{day, from,
  extraSundays}] via `upsertEmployee` (`secondFixedDay`, `secondExtraSundays`),
  a partir da próxima segunda (≥ 21/12/2026). `getScaleCode` lança FOLGA na 2ª
  folga só em semana sem domingo de folga e DOM nos domingos adicionais —
  nada retroativo; `sundayOffWeeks` não é alterado.
- **Sugestão (`js/scale-5x2.js`):** `suggestSecondFolgas` (por setor, 52
  semanas, domingos quinzenais obrigatórios no regime feminino) e
  `sectorDayOverload` (alerta).
- **Tela:** Cadastro — campo no formulário, "+ 2ª" na lista, coluna X no Excel,
  quadro "Sugerir 2ª folga (5x2)" (marcar regime feminino, travar dia, aplicar
  com confirmação). Escala — faixa de alerta de setor com mais de 2 de folga.
- Testes: `verify-segunda-folga.mjs` (35), `verify-segunda-folga-ui.mjs` (18,
  Chrome real), `verify-exportar-excel.mjs` atualizado (coluna X);
  `npm test` 47/47; `npm run validate` 31/31.
- **Dados de produção:** nenhum alterado — a aplicação é feita pelo usuário no
  quadro de sugestão.
- **Publicação:** versão `20261117.06`, commit `e0cb49c` (feat) + carimbo;
  deploy no Firebase Hosting e push para `origin/main` autorizados pelo usuário
  em 2026-11-17. Aguardando aplicação pelo usuário (quadro de sugestão) e teste.

## 2026-11-17 (3) — CRÍTICO: AppData.state desatualizado após sincronização + correções de dados

- **Defeito (CRÍTICO):** `window.AppData.state` era uma propriedade fixa com o
  objeto do carregamento da página. `setRemoteState` (dado vindo do Firebase)
  REATRIBUI o estado interno, então tudo que lia/gravava via `AppData.state`
  depois de uma sincronização usava um objeto antigo e a gravação se perdia:
  `ScaleRules.addCalendarHoliday`/`updateCalendarHoliday` (cadastro de feriado
  no calendário — explica feriados existentes só no bloco da empresa),
  recálculo de alertas, `firebase-sync` ao reconectar. Encontrado ao conferir a
  Lixeira (8 entradas pelo objeto antigo; `listDeletedArchive()` = 37).
- **Correção (local, aguardando autorização de commit/deploy):** `AppData.state`
  passa a ser getter/setter do estado vigente (`js/data.js`). Teste 7e em
  `verify-feriados-empresas.mjs` reproduz o defeito (3 falhas sem a correção,
  0 com ela; suíte 49). `npm test` 47/47; `npm run validate` 29/29.
- **Dados de produção (autorizados pelo usuário, feitos em `20261117.04`):**
  (a) 29 vínculos que voltaram pelo auto-vínculo (Chez Pitu: 15 em
  01/05/2027, 14 em Finados 2027; todos Pendentes, automáticos, sem
  compensação — conferidos antes) excluídos pelo mesmo caminho do "Excluir
  vínculo": cópias na Lixeira (8 → 37) e marcas de exclusão com os nomes novos;
  vínculos Chez Pitu 510 → 481, Pengold 271 → 271. (b) Padronização aprovada
  de 20 feriados nas duas empresas (nomes sem ano/sem erro de digitação; Búzios
  = municipal; Comércio Hoteleiro = categoria/CCT; São Jorge 2027 = estadual),
  sem recálculo de escala; 34/34 feriados mantidos.
- **2ª folga fixa:** análise feita (ver resposta ao usuário); implementação
  aguardando confirmação das premissas (limite por setor, regime feminino,
  bloqueio ou alerta).

## 2026-11-17 (2) — Escala 5x2 (EC 141/2026): Editar/Salvar com validação + visual + coberturas

Pedido do usuário: adaptar a Escala de Folga à 5x2 a partir de 16/12/2026;
botão Salvar que só grava se todos cumprirem a regra (pop-up "funcionário X —
falta uma folga semanal"); botão Editar; remover as observações de cobertura de
André Justo e Catherina; grade maior e cores mais nítidas.

- **Arquitetura:** antes cada mudança na grade gravava na hora
  (`setManualScale`). Agora a grade é somente-leitura até "Editar escala"; as
  mudanças ficam no rascunho (`scaleState.draft`) e só "Salvar escala" grava
  (`AppData.applyManualScaleBatch`, que reutiliza a mesma lógica por item via
  `applyManualScaleEntry` — `setManualScale` virou casca dela, sem mudança de
  comportamento). `getScaleCode` ganhou `manualOverride` opcional (simula o
  rascunho). Copiar anterior / Limpar mês passam a operar no rascunho (CO não é
  copiado). Aviso ao trocar mês/ano/empresa/módulo ou fechar a página com
  rascunho pendente (`js/app.js`).
- **Regra 5x2:** novo `js/scale-5x2.js` (fonte única): semana seg→dom; cobrada
  a partir de 21/12/2026 (1ª semana completa após 16/12); ≥ 2 F/D; CO não
  conta; dispensa por férias/atestado/licença/suspensão ou admissão/desligamento
  na semana; semana avaliada no mês do domingo. Faixa-resumo e marca "⚠ falta
  folga (5x2)" no nome; pop-up de bloqueio no Salvar.
- **Coberturas:** Catherina (TR) e André (TM) saem de `COVERAGE_PRINCIPALS`;
  alertas TR/TM já gravados são ignorados na leitura
  (`ScaleRules.isActiveCoverageAlert`, Escala e Dashboard) — nada apagado.
  Legenda TR/TM sem "(cobertura)". Na sequência o usuário pediu retirar também
  a observação da Rosana (MR): `COVERAGE_PRINCIPALS` vazio; painel, linha
  "Cobertura" e cartões do Dashboard ocultos (`hasCoverageRules`); migração de
  chaves de vínculo mantida.
- **Visual (só tela, `@media screen`, `.scale-table-v2`):** células 28×26 →
  ~43×41px, código ~9px → ~13px, abreviações FÉR/AT/LIC/SUS na tela; cores
  sólidas (F navy, D laranja, Férias verde, CO amarelo, Atestado roxo, Falta
  vermelho), cabeçalho navy com linha pêssego, setores em pêssego, domingo e
  feriado em faixa no topo da célula. Impressão inalterada (suíte de impressão
  aprovada).
- **Feriados — defeito encontrado (ALTO):** renomear/redatar feriado não
  levava as marcas de vínculo excluído; na base real 29 vínculos excluídos em
  11/08/2026 voltaram pelo auto-vínculo (15 em "01 de Maio - Trabalho - 2027",
  14 em "Finados - 2027", Chez Pitu — nomes antigos "01 de Mario"/"Ninados").
  Correção: `carryWorkedLinkTombstones` na edição (aditivo; não copia para quem
  está vinculado hoje, para não haver exclusão silenciosa sem Lixeira). Tipo
  passa a persistir em feriado sem entrada de calendário.
- Testes: novas `scripts/verify-escala-5x2.mjs` (37) e
  `scripts/verify-escala-editar-salvar.mjs` (27, Chrome real);
  `verify-feriados-empresas.mjs` 46; `npm test` 47/47; `npm run validate` 29/29.
- **Dados de produção:** nenhum alterado nesta etapa (só leitura).
- **Decisões do usuário (2026-11-17):** commit/deploy/push autorizados; lista
  de padronização de feriados aprovada; os 29 vínculos que voltaram serão
  excluídos via "Excluir vínculo" (Lixeira); 2ª folga fixa a implementar após
  análise.

## 2026-11-17 — Feriados: cadastro na Chez Pitu não chegava à Pengold

Relato do usuário: no Controle de Feriados da Chez Pitu aparecem todos os
feriados (inclusive 29/07 Comércio Hoteleiro e os de 2027), na Pengold não.

- **Causa raiz (leitura da base real):** os três caminhos de criação de
  feriado gravavam só na empresa da aba ativa — formulário do calendário
  (`companies: [aba]`), formulário "feriado + funcionários" (`addHoliday`) e
  importação (`findOrCreateHoliday`). Chez Pitu tinha 34 feriados, Pengold 17.
- **Decisão do usuário:** as duas empresas seguem a mesma convenção coletiva;
  feriados de lei e de CCT (inclusive 2027) valem para as duas.
- **Mudança:** `js/data.js` — nova `extendHolidayToCompanies` (somente
  aditiva: cria o feriado na empresa alvo sem vínculos, acrescenta a empresa no
  calendário, respeita tombstone); importação estende feriado novo às duas
  empresas. `js/feriados.js` — campo "Vale para" (padrão Ambas; Interno = só
  a aba), tipo "Categoria (CCT)", botão "+ <outra empresa>" em Gerenciar
  feriados, formulário de vínculo estende feriado novo. Vínculos continuam
  separados por empresa.
- Regra fixa em `PROJECT_RULES.md` ("Feriado vale para as duas empresas");
  `MANUAL_USUARIO.md` e `js/manual.js` atualizados.
- Testes: nova suíte `scripts/verify-feriados-empresas.mjs` (fixtures; 30
  asserções, inclusive "bloco da Chez Pitu idêntico antes/depois"), cadastrada
  em `scripts/run-validate.mjs`; checagem antiga de `run-functional-validation`
  ("criação vinculada à aba ativa") atualizada para a regra nova autorizada;
  `npm test` 47/47; `npm run validate` 27/27.
- **Fora do escopo (decisão do usuário):** 01/01/2026 Ano Novo da Pengold
  continua ausente (tombstone anterior à regra de 30/10; prazo já vencido).
- **Publicação:** versão `20261117.01`, commits `5c8b885` (feat) + `de4fef5`
  (carimbo); deploy no Firebase Hosting em 2026-11-17.
- **Correção de dados em produção (autorizada pelo usuário, lista aprovada
  de 17 itens):** `extendHolidayToCompanies(..., ["Pengold"])` incluiu na
  Pengold, sem vínculos, 16 feriados (Carnaval 2027 … 01/01/2028). Conferido:
  bloco da Chez Pitu idêntico antes/depois; vínculos da Pengold 271 → 271;
  as duas empresas com 34 feriados.
- **29/07/2026 Comércio Hoteleiro — recusado pela trava:** tombstone na
  Pengold gravado em 2026-08-17 (exclusão anterior à regra de 30/10, sem cópia
  na Lixeira). Pendente de decisão do usuário (recriar com `overrideTombstone`).
- **Defeito encontrado na aplicação e corrigido:** a empresa recusada pela
  trava ainda era acrescentada ao calendário (ficou uma entrada de calendário
  29/07 → Pengold, sem bloco nem vínculos; o auto-vínculo respeita o tombstone,
  então não gera vínculos). `extendHolidayToCompanies` não inclui mais empresa
  bloqueada no calendário; +2 asserções (suíte com 32).
  Publicado em `20261117.02` (`af443d3` + `f64ae8c`).
- **29/07/2026 na Pengold — recriado (decisão do usuário: opção "a"):**
  `extendHolidayToCompanies(..., { overrideTombstone: true })`, sem vínculos;
  Chez Pitu intacta, vínculos Pengold 271 → 271, as duas com 34 feriados.
  Prazo de compensação desse feriado vence em 2026-11-26.
- **Proteção da recriação entre PCs:** o merge de tombstones é por união/max,
  então outro PC com o tombstone antigo apagaria o feriado de novo. A recriação
  agora grava `restoredAt` (mesmo mecanismo da Lixeira, que vence o tombstone);
  aplicado também ao registro 29/07 da Pengold em produção. +2 asserções
  (suíte com 34), inclusive merge com tombstone antigo de outro PC.
- **Publicação final:** versão `20261117.03` (`4065496` + `c4413a4`); push para
  `origin/main` autorizado e feito em 2026-11-17. Conferência só de leitura
  após recarregar: Chez Pitu 34 / Pengold 34 feriados, nenhum faltando;
  29/07 na Pengold com `restoredAt`; vínculos Pengold 271. Aguardando teste e
  aprovação do usuário.

## 2026-11-10 — Exportar Excel no Cadastro de Funcionários

Pedido do usuário: exportar os dados do cadastro para Excel, de forma linear e correta.

- **Mudança:** novo `js/xlsx-export.js` (gerador `.xlsx` próprio: zip sem
  compressão + Office Open XML; sem CDN/biblioteca) e botão **Exportar Excel** na
  Lista de funcionários (`js/funcionarios.js`: `EXPORT_COLUMNS`,
  `buildEmployeeExportSheet`, `exportEmployeesToExcel`). `index.html` carrega o
  novo script antes de `funcionarios.js`.
- **Conteúdo:** uma linha por funcionário, 23 colunas (empresa, razão social,
  CNPJ, ID interno, nome, CPF, CTPS, cargo, setor, status, admissão,
  desligamento, folga vigente/nova/a partir de, horário, domingos de folga,
  2 domingos/mês, VT, origem, observações, cadastrado/atualizado em). Base
  completa da empresa da aba ativa (ativos + inativos), sem filtros de tela.
  CPF/CTPS/CNPJ/ID como texto; datas como data real; VT como número em R$;
  cabeçalho congelado com autofiltro.
- **Dados:** somente leitura; nenhuma gravação, migração ou alteração.
- Documentação: `PROJECT_RULES.md`, `MANUAL_USUARIO.md`, `js/manual.js`.
- Testes: nova suíte `scripts/verify-exportar-excel.mjs` (fixtures, Chrome real;
  40 asserções, inclusive "dados idênticos antes/depois"), cadastrada em
  `scripts/run-validate.mjs`; arquivo gerado conferido também com leitor
  independente (openpyxl); `npm test` 47/47; `npm run validate` 26/26.
- **Publicação:** versão `20261110.01`, commits `b619188` (feat) + `72302fd`
  (carimbo); deploy no Firebase Hosting em 2026-11-10, conferido por leitura em
  produção (version.js, xlsx-export.js e botão no funcionarios.js). Push para
  `origin/main` feito em 2026-11-10 (`c2bba33`). **Testada e aprovada pelo
  usuário** em produção no mesmo dia.

## 2026-11-04 — Cargo em lista suspensa no Cadastro de Funcionários

Pedido do usuário: evitar erro de digitação no campo Cargo.

- **Mudança:** `js/funcionarios.js` — Cargo passa de campo de texto para lista
  suspensa com os cargos já cadastrados, no padrão do Setor, mais "➕ Cadastrar
  novo cargo". Cargo novo com a grafia de um existente (caixa, acento, espaços)
  assume o da lista (`resolveNewRole`).
- **Dados:** nenhuma migração; nada gravado na base. Grafias erradas já salvas
  continuam aparecendo na lista até o usuário corrigir pela edição.
- **Fora do escopo:** importação CSV/JSON continua aceitando o texto do arquivo.
- Documentação: `PROJECT_RULES.md`, `MANUAL_USUARIO.md`, `js/manual.js`.
- Testes: nova suíte `scripts/verify-cargo-lista-suspensa.mjs` (fixtures, Chrome
  real; 23 asserções), cadastrada em `scripts/run-validate.mjs`; `npm test` 47/47;
  `npm run validate` 25/25.
- **Publicação:** versão `20261104.01`, commits `0e9010b` (feat) + `a8176ba`
  (carimbo), com push para `origin/main`. Conferida por leitura em produção e
  **testada e aprovada pelo usuário** no mesmo dia.

## 2026-10-30 (8) — Vínculo automático com folga na escala some da relação

Relato do usuário: Fernando 15/11, Edna 15/11 e Claudiana 02/11 apareciam no
Controle de Feriados embora a escala marque folga; "se na escala futura marca
folga, não deve aparecer na relação de feriados".

- **Análise (leitura da base):** Fernando (DOM, 3º domingo) e Claudiana (FOLGA)
  — vínculos automáticos Pendentes sem compensação, criados quando a escala
  dizia trabalhado. Como o auto-vínculo nunca remove, ficariam para sempre (e
  virariam Vencidos). Edna (DOM) — automático, mas **Compensado com CO em
  26/09** ligado ao feriado: decisão do usuário.
- **Correção:** `js/data.js` — `isAutoLinkVoidedByScale` (automático + sem
  compensação/CO + mês com escala + escala do dia "não trabalhado") aplicada em
  `isWorkedEntryVisibleInHistory`: some do Histórico, Dashboard, modal CO e
  relatório, antes e depois da data; reaparece se a escala voltar a marcar
  trabalho. Nada apagado. `monthHasScaleData` movida para data.js (fonte única;
  `ScaleRules` delega). `js/scale-rules.js`: contador "Auto escala" ignora os
  anulados. `js/feriados-report.js`: projeção mostra "Não trabalha (código)".
- Regra fixa em `PROJECT_RULES.md`; manual atualizado.
- Testes: `verify-feriados-escala-folga.mjs` 23 asserções (casos reais
  reproduzidos); `npm test` 47/47; `npm run validate` 24/24.
- Base real (leitura): 8 vínculos saem da relação (Chez Pitu: Fernando 15/11,
  Claudiana 02/11, Tatiane 26/07, Jefferson 26/07 e 29/07; Pengold: Nayra
  15/11 e 20/11, Hudson 20/11); 24 seguem com alerta (manuais ou compensados).

## 2026-10-30 (7) — Encerramento: versão 20261030.03 aprovada

Usuário conferiu e aprovou em produção a versão `20261030.03` ("ok, tudo
conferido"), com todos os computadores atualizados. Frente encerrada. Commits:
`ca92b97`, `6933f31`, `e6951b3`, `6e804c7`, `1d64c8f`. Fica com o usuário a
conferência dos 32 alertas "Escala indica folga" pela tela.

## 2026-10-30 (6) — Carlos Andrey 29/07 removido + alerta "Escala indica folga"

- **Correção autorizada em produção:** vínculo do Carlos Andrey em 29/07
  Comércio Hoteleiro (escala FOLGA; vínculo com compensação 28/09 vindo de cache
  local) removido como o "Excluir vínculo" faz — item fora (outros 13
  preservados), tombstone novo e cópia na Lixeira. Ensaio em memória antes,
  conferência depois.
- **Melhoria (pedido do usuário):** `js/feriados.js` — `scaleOffCodeOnHoliday`
  marca a linha do Histórico quando a escala do dia do feriado diz "não
  trabalhado" (FOLGA, DOM, FÉRIAS, atestado, CO...): etiqueta vermelha
  "Escala: <código>" com orientação, faixa na linha e indicador "Escala indica
  folga (N)" que filtra só esses casos. Só avisa — não exclui vínculo (regra:
  rotina automática não apaga dado). Meses sem escala preenchida não alertam.
  `css/style.css`, manual (`js/manual.js`, `MANUAL_USUARIO.md`).
- Testes: `scripts/verify-feriados-escala-folga.mjs` (novo, 11 asserções,
  cadastrado no validate); `npm test` 47/47; `npm run validate` 24/24.
- Leitura da base real (somente leitura): 32 vínculos receberão o alerta
  (12 Chez Pitu, 20 Pengold) — para conferência do usuário; nada alterado.

## 2026-10-30 (5) — Correção: Carlos Andrey não trabalhou 26/07 (escala DOM)

Relato do usuário: na escala de julho o Carlos Andrey folgou em 26/07, mas o
Controle de Feriados o mostrava como tendo trabalhado a Padroeira de Búzios.

- **Causa:** erro da restauração (4). O vínculo tinha sido excluído DE PROPÓSITO
  em 28/09 (a escala dele em 26/07 é "DOM", folga de domingo) e a restauração o
  trouxe de volta. Lição: tombstone de "Excluir vínculo" pode ser correção do
  usuário — conferir a escala antes de restaurar vínculo sem compensação.
- **Correção autorizada (só 26/07):** patch em produção equivalente ao "Excluir
  vínculo": item removido (os outros 15 vínculos do feriado preservados),
  tombstone novo (vence o `restoredAt`) e cópia na Lixeira. Ensaio em memória
  antes (inclusive PC com cache antigo: não ressuscita) e conferência depois.
- **Em aberto (aguarda o usuário):** 29/07 Comércio Hoteleiro — escala "FOLGA",
  mas o vínculo voltou de um cache local com compensação em 28/09/2026.
- **Comportamento confirmado:** o auto-vínculo da escala só CRIA vínculo; mudar
  o dia para folga depois NÃO remove o vínculo (regra: rotina não apaga dado).

## 2026-10-30 (4) — Publicação 20261030.02 + restauração AUTORIZADA de dados

Publicado `ca92b97` (+ carimbo `6933f31`) em chez-pitu-rh.web.app e no GitHub;
site conferido servindo `?v=20261030.02` e `holidayDeleteBlocked` em data.js.

**Correção de dado em produção — autorizada pelo usuário ("restaurar 2 e 3").**
Executada DEPOIS da publicação (o código novo faz `restoredAt` vencer os
tombstones nos outros PCs). Patch de 18 caminhos em `/sistemaRH`, montado por
script a partir de snapshot lido imediatamente antes, ensaiado em memória no
código do app (vínculos carregados 654 → 672, nenhum a menos) e conferido após
a gravação:
- **Carlos Andrey** — 5 vínculos removidos por "Excluir vínculo" voltam como
  Pendente: Padroeira de Búzios 26/07, Comércio Hoteleiro 29/07, Independência
  07/09, Padroeira do Brasil 12/10, Finados 02/11 (marcas de exclusão limpas).
- **4 feriados da Chez Pitu recriados com o id original** (os CO órfãos da
  escala voltam a encontrá-los) e os vínculos COMPENSADOS comprovados pelo CO:
  Tiradentes 21/04 (Carlos Roberto, Catherina); São Jorge 23/04 (Carlos Andrey
  18/06, Catherina, Renan); Trabalhador 01/05 (Catherina, Renan); Corpus Christi
  04/06 (Catherina, Claudiana, Edna, Maria de Lourdes, Raquel, Rosana).
- Não restaurado (sem evidência): quem trabalhou esses 4 feriados e ainda não
  havia compensado; CO órfão `feriado-mph9gd8l-nlr75` (Cristiane 06/04,
  Fernando 23/08 — feriado não identificado); marcas de 2027 com nome digitado
  errado ("mario", "ninados"), limpas em agosto de propósito.
- Cópia do patch aplicado: scratchpad da sessão
  (`restore-patch-APLICADO-20261030.json`).

## 2026-10-30 (3) — REGRA FIXA: feriado cadastrado não se exclui (só o vínculo)

Pedido do usuário: "nunca um usuário poder excluir um feriado já criado, deve
apenas excluir o vínculo de um funcionário específico a um feriado".

- `js/feriados.js`: removidos os botões "Excluir" do modal "Gerenciar feriados"
  e da lista de feriados cadastrados, seus handlers e as confirmações de
  exclusão de feriado (`confirmDeleteHoliday`, `confirmDeleteHolidayPermanent`,
  `describeHolidayLinks`). Texto de ajuda orienta a usar Editar / Excluir vínculo.
- `js/data.js`: `removeHolidayEverywhere`, `removeCompanyHolidayPermanently`,
  `removeCalendarHolidayPermanently` e `removeHoliday` recusam sempre
  (`holidayDeleteBlocked`) sem tocar em nada; removidos `archiveHolidayDeletion`
  e `recordHolidayTombstone` (sem uso). Tombstones antigos continuam valendo.
  `js/scale-rules.js`: `removeCalendarHoliday` também recusa.
- Manual (`js/manual.js`, `MANUAL_USUARIO.md`), `PROJECT_RULES.md` (nova seção
  substitui "Exclusão de feriado (definitiva)") e `CLAUDE.md`.
- Testes atualizados para exigir a recusa e a preservação dos dados:
  `verify-exclusao-feriado-definitiva`, `verify-feriados-todos-anos`,
  `verify-lixeira`, `verify-sync-chaves` (tombstones antigos via helper),
  `run-functional-validation` (checagem de fonte: nenhuma tela exclui feriado),
  `test-offline-recovery`. `npm test` 47/47; `npm run validate` 23/23.

## 2026-10-30 (2) — Lixeira: nada some do sistema (feriados do Carlos Andrey)

Relato do usuário: no Controle de Feriados, o Carlos Andrey (Chez Pitu) mostra
Carnaval e depois pula para 12/11 — "não estava assim".

**Diagnóstico (leitura somente do Firebase de produção, nada gravado):**
nenhuma perda silenciosa por sincronização. Cada lacuna tem um tombstone de
exclusão definitiva gravado pela interface (botão com confirmação):
- vínculos dele removidos por "Excluir vínculo": Padroeira de Búzios 26/07,
  Comércio Hoteleiro 29/07 e Independência 07/09 (em 28/09/2026); Padroeira do
  Brasil 12/10 e Finados 02/11 (em 30/10/2026, 13h29 e 13h31);
- feriados inteiros excluídos da Chez Pitu (com todos os vínculos, de todos os
  funcionários): Tiradentes, São Jorge e Trabalhador 2026 (07/08, em 10 s) e
  Corpus Christi 2026 (17/08). Prova: a escala ainda tem COs apontando para os
  ids desses feriados (ex.: Carlos Andrey, CO 18/06 → São Jorge 23/04).
- Causa raiz: a exclusão definitiva guardava só a marca, não o conteúdo — não
  havia como desfazer; a confirmação não dizia quem/qual status saía.

**O que foi feito (código — nenhum dado de produção alterado):**
- `js/data.js`: Lixeira `state.deletedArchive` (`archiveDeletion`,
  `listDeletedArchive`, `restoreDeletedArchiveEntry`, `mergeDeletedArchives`)
  chamada por `removeWorkedEmployeeFromHoliday`, `removeHolidayEverywhere`,
  `removeCompanyHolidayPermanently`, `removeCalendarHolidayPermanently`,
  `removeEmployeeFromCompany`, `removeVacation`, `removeAbsence`. Restauração
  devolve status, compensação e o CO da escala, sem sobrescrever lançamento
  posterior; `restoredAt` vence o tombstone em `applyHolidayTombstones` /
  `applyWorkedLinkTombstones` (e `mergeWorkedEmployeeItems` o preserva).
  `normalizeWorkedEmployeeRefs` não descarta mais vínculo sem funcionário.
- `js/firebase-sync.js`: lixeira aninhada em `tombstones.__deletedArchive`.
- `js/lixeira.js` (novo) + botão "Lixeira (N)" em Controle de Feriados,
  Cadastro de Funcionários e Férias/Ausências; `css/style.css`; `index.html`.
- `js/feriados.js`: confirmação de "Excluir vínculo" nomeia funcionário,
  feriado, situação e alerta se já há compensação; "Excluir feriado" lista os
  vínculos que saem; remoção passa a empresa explícita.
- Regra fixa nova: `PROJECT_RULES.md` → "Lixeira — nada some do sistema"
  (resumo em `CLAUDE.md`).
- `scripts/verify-auto-vinculo-vencido-guard.mjs`: fixture dependente de data
  (FOLGA no dia 20 caía no próprio feriado quando hoje = dia 30) — já reprovava
  antes desta alteração.

**Testes:** `scripts/verify-lixeira.mjs` (novo, 55 asserções, cadastrado no
validate; 15 execuções seguidas sem falha); `npm test` 47/47; `npm run validate`
23/23; tela da Lixeira no Chrome headless com fixture (excluir → listar →
restaurar → status/compensação de volta).

**Pendente:** os dados já perdidos não estão na lixeira (exclusões anteriores a
ela). Recuperação depende de autorização do usuário — ver relatório da sessão.

## 2026-10-30 — Publicação 20261030.01 (1º deploy com versão automática)

Commit `d2fa97a` publicado. `npm run deploy` gerou sozinho `20261029.01 →
20261030.01` e trocou os `?v=`. Conferido no site: index.html servindo
`?v=20261030.01`; `/js/**` e `/css/**` com `Cache-Control: no-cache`; `/` com
`no-cache, no-store, must-revalidate`.

## 2026-10-29 (4) — Deploy: versão automática para os navegadores sempre carregarem a nova

Pedido do usuário: toda melhoria publicada deve ser carregada nos demais
computadores ao atualizar o navegador.

- **MÉDIO — versão dependia de edição manual** (`scripts/bump-cache.js`,
  `package.json`): se o `APP_VERSION` não fosse trocado à mão, o deploy saía com
  os mesmos `?v=` e os JS/CSS antigos continuavam em cache por até 1 h (ocorreu
  no 1º deploy da 20261029.01). Agora `npm run deploy` roda
  `bump-cache.js --auto`, que gera a próxima versão sozinho (dia novo →
  `AAAAMMDD.01`; mesmo dia → revisão seguinte) e troca todos os `?v=`.
  `npm run bump-cache` (sem `--auto`) mantém o comportamento antigo.
  `BUILD_DATE` passa a usar a data local (antes UTC: deploy após 21h saía com o
  dia seguinte).
- **Cabeçalhos** (`firebase.json`): `/js/**` e `/css/**` de
  `public, max-age=3600` para `no-cache` (revalida a cada carga; 304 quando não
  mudou). Cobre também deploys feitos sem o bump (ex.: `deploy:ci`).
  `index.html` já era `no-store`.
- Docs: `DEPLOY.md`, `CLAUDE.md` e comentário de `js/version.js` atualizados.
- Testes: `nextVersion` (6 casos, incluindo 22h30 local) OK; deploy simulado
  em cópia temporária (25/25 `?v=` trocados; 2 deploys seguidos → .02, .03);
  `npm test` 47/47; `npm run validate` aprovado. Nenhum dado alterado.

## 2026-10-29 (3) — Encerramento: versão 20261029.01 aprovada

Usuário testou e aprovou em produção a versão `20261029.01` ("ok testado e
aprovado"). Frente encerrada sem pendências. Commits: `0d9b367`, `d12b5fd`.

## 2026-10-29 (2) — Publicação 20261029.01

Commit `0d9b367` publicado em chez-pitu-rh.web.app. O 1º `npm run deploy` não
trocou o `?v=` (APP_VERSION ainda 20261021.01); APP_VERSION elevado para
`20261029.01` e republicado. Conferido no site: index.html servindo
`vale-transporte.js?v=20261029.01` com a correção. Carimbo: `d12b5fd`.

## 2026-10-29 — VT: campo "Desconto (R$)" não aceitava 16,70

Relato do usuário: no card "Vale-transporte a descontar" não era possível
digitar 16,70 no campo de valor em R$.

- **ALTO — valor corrompido na digitação** (`js/vale-transporte.js`): o evento
  `input` gravava e **reformatava** o campo a cada tecla ("16," → "16,00" com o
  cursor no fim; o "7" seguinte virava "16,007" → "16,01"...). Correção:
  `persistDeductionField(input, { format: false })` durante a digitação (valor
  continua sendo salvo a cada tecla); a formatação "0,00" ocorre só no
  blur/change. Simulação: antes resultava em "7,00"; agora salva 16.70 e exibe
  "16,70".
- Dados: nenhum valor existente alterado. `npm test` (47/47) e
  `npm run validate` (22/22) aprovados.

## 2026-10-21 (4) — Encerramento: versão 20261021.01 aprovada

Usuário testou e aprovou em produção a versão `20261021.01` ("ok testado e
aprovado"). Frente encerrada sem pendências. Commits: `f1a0383`, `4b13189`.

## 2026-10-21 (3) — Publicação 20261021.01

Commit `f1a0383` (coluna Hora Extra Noturna + correções de feriados/Contador)
publicado em chez-pitu-rh.web.app com carimbo `?v=20261021.01`. Conferido no
site: index.html, contador.js, feriados.js e app.js servindo a versão nova.

## 2026-10-21 (2) — Feriados: data de compensação cortada / Contador volta ao início

Relato do usuário: (1) ao digitar 20-10-2026 na data de compensação do
Controle de Feriados, ficou salvo 20-10-0002; (2) ao clicar em Informações do
Contador o sistema volta para a tela principal.

- **ALTO — data cortada** (`js/feriados.js`): o `<input type="date">` dispara
  `change` a cada dígito que forma data válida (1º dígito do ano = "0002"); o
  handler gravava e redesenhava a tabela ali mesmo, destruindo o campo no meio
  da digitação. Reproduzido com a versão em produção (gravou `0002-10-20`).
  Correção: grava só no blur/Enter; ano fora de 2000–2100 é recusado com aviso
  (valor anterior restaurado); `refreshView` (sincronização em tempo real) não
  redesenha a tabela enquanto um campo de compensação está em foco; guarda
  contra ligação dupla do listener (refreshView religava a mesma linha).
- **MÉDIO — Contador volta ao início** (`js/app.js`, `js/contador.js`): o boot
  pós-carga do Firebase (até 5 s) chamava `render("dashboard")` fixo, puxando o
  usuário de volta se ele já tivesse aberto outro módulo; agora re-renderiza o
  módulo ativo. E toda sincronização re-renderizava o Contador no mês atual;
  agora preserva o mês/aba escolhidos.
- Dados: nenhum lançamento existente alterado (datas já gravadas erradas, como
  0002-10-20, continuam como estão — corrigir pela tela).
- Testes: reprodução antes/depois no app real isolado (Firebase bloqueado,
  perfil temporário); `npm test` 47/47; `npm run validate` 22/22.

## 2026-10-21 — Contador: nova coluna "Hora Extra Noturna"

Pedido do usuário: coluna **Hora Extra Noturna** na sub-aba Resumo, demais
colunas abreviadas para harmonia, e campo de lançamento no pop-up seguindo o
padrão dos demais.

- `js/contador.js`: novo campo `horaExtraNoturna` (tipo horas, mesma máscara
  `HHH:MM` até 200:00, mesma validação e total em HH:MM) logo após Hora Extra.
  Cada campo ganhou rótulo curto (`short`), usado na grade de Lançamentos, no
  Resumo e no PDF: Falta · H. Extra · Hora Extra Noturna · Gratif. · Comiss. ·
  Cons. Int. · Dom. Mulher · Ad. Not. · Vales. O nome completo fica como dica
  (`title`) no cabeçalho; o pop-up continua com os rótulos completos.
- `css/style.css`: colunas do Resumo mais estreitas (min 84px); o rótulo longo
  quebra em 2 linhas (`.col-wide`).
- Dados: nenhum lançamento existente alterado. Registros antigos sem o campo
  exibem "—" e somam 0; o campo só é gravado quando o usuário salva o
  funcionário pelo pop-up.
- Testes: `verify-contador-lancamento-popup.mjs` atualizado para 10 colunas;
  `npm test` 47/47, `npm run validate` 22/22; checagem visual com fixture
  (Resumo, grade e pop-up).

## 2026-10-08 (5) — Encerramento: relatório PDF de feriados aprovado

Usuário validou em produção a versão `20261008.03` ("ok tudo aprovado").
Frente encerrada sem pendências; melhorias opcionais (CSV para o contador,
salvar vários PDFs de uma vez) registradas em `.claude/project-state.md` →
Próximas tarefas. Commits da frente: `2ad1959`, `e05f8f0`, `4e75540`,
`a4c6930`, `76319a3`, `88838cf`, `0d9d9b3`.

## 2026-10-08 (4) — PDF do relatório de feriados: layout e leitura corrigidos

Relato do usuário com o PDF real (Cristiane, `20261008.02`, 3 páginas):
- **CRÍTICO (layout):** página 1 só com o cabeçalho, conteúdo todo na 2. Causa:
  `section.employee { break-inside: avoid-page }` — o bloco do funcionário é
  maior que o espaço restante, então o Chrome o empurrava inteiro para a folha
  seguinte. Correção: bloco pode quebrar; só título, resumo e subtítulos ficam
  presos ao conteúdo seguinte (`break-after: avoid`); `thead` repete por página.
- **ALTO (leitura):** resumo dizia "0 previsto(s) a trabalhar" com 20 feriados
  futuros já lançados (14 a compensar); não havia saldo futuro. Correção:
  feriado futuro lançado conta como "a trabalhar"; quadro de resumo com
  Trabalhados até hoje · Pendentes/vencidos · Futuros já lançados (compensados,
  antecipados, a compensar) · Previstos pela escala · **Saldo a compensar**
  (passados + futuros).
- **MÉDIO:** "Já lançado — Compensado" em feriado futuro com compensação ANTES
  do feriado (folga antecipada, prática da escala) não era explicado. Agora:
  "Lançado · compensado antecipado / compensação agendada / a compensar", e a
  data de compensação leva a etiqueta **antecipada** (histórico e projeção).
- **BAIXO:** CNPJ com máscara; dia da semana abreviado na mesma linha da data;
  separador por ano na projeção; rodapé com empresa, título, emissão e
  "Página X de Y" (`@page` margin boxes); colunas e espaçamentos compactados.

Resultado no caso equivalente ao do usuário (6 trabalhados + 23 futuros de
2026 a 2028): **1 página** (antes 3, a 1ª em branco). Os dados não mudam — só
a apresentação; lógica de leitura e escopo preservados.

Homologação: `verify-feriados-pdf.mjs` com **70 asserções** (nova seção [6d] de
layout + compensação antecipada na fixture). PDF regenerado no Chrome headless
a partir de fixture que reproduz o caso; janela de opções e tela re-testadas.

## 2026-10-08 (3) — Botão "Imprimir / PDF" movido para junto dos filtros

Problema (relato do usuário com print, versão `20261008.01` em produção): "não
aparece nenhuma opção para gerar pdf". O botão existia, mas ficava na toolbar
do topo da página (ao lado de "+ Vincular funcionário a feriado"), acima dos
indicadores — quem filtra e rola até a tabela não o vê.

Correção: o botão passou para o **cabeçalho do card "Histórico de feriados"**
(à direita do título, logo acima dos filtros), em destaque (`primary`), e saiu
da toolbar (um único botão). Manual atualizado com a nova posição.

Validação: tela real do Controle de Feriados renderizada no Chrome headless
com fixture — botão único, visível, no cabeçalho do histórico e acima dos
filtros; filtro Funcionário = Cristiane → clique → janela com "Funcionário:
Cristiane" e 1 funcionário. Guarda de fonte nova em `verify-feriados-pdf.mjs`.

## 2026-10-08 (2) — Relatório de feriados: conteúdo e formato (melhoria)

Pedido: no "Imprimir / PDF", escolher **somente histórico / somente projeção /
ambos** e poder **gerar um PDF por funcionário**.

Entrega (`js/feriados-report.js`; `js/feriados.js` passa a abrir
`openPrintOptions` em vez de imprimir direto):
- Janela de opções com **Conteúdo** (Ambos / Somente feriados trabalhados /
  Somente projeção) e **Formato** (Arquivo único / Arquivo único — uma página
  por funcionário / Um PDF por funcionário). Formato só aparece com mais de um
  funcionário. Contagem de funcionários atualiza conforme o conteúdo. Última
  escolha lembrada na sessão (variável em memória — nada gravado).
- `buildReport({ content })`: com "historico" não calcula projeção; com
  "projecao" não monta histórico (o escopo continua respeitando os filtros de
  situação). Título e nome do arquivo refletem o conteúdo ("Feriados
  trabalhados", "Projeção de feriados", "Relatório de feriados"). Resumo da
  projeção por funcionário: trabalha / provável / não trabalha / já lançado.
- **Uma página por funcionário**: `break-before: page` entre os blocos.
- **Um PDF por funcionário**: lista com "Gerar PDF" por nome + "Gerar próximo"
  e marca ✓; cada clique imprime `sliceReport(report, id)` com o nome do
  funcionário no arquivo. Um diálogo de impressão por arquivo — o navegador
  não permite salvar vários PDFs sem interação, e evitamos biblioteca externa.
- Correções vistas no teste em navegador: foco devolvido à página após
  `print()` (Esc ficava preso no iframe) e regra `[hidden]` local (o
  `display:flex` inline anulava o `hidden` dos blocos da janela).

Homologação: `verify-feriados-pdf.mjs` agora com **53 asserções** (conteúdos,
quebra de página, recorte por funcionário, nomes de arquivo). Janela testada no
Chrome headless: troca de conteúdo, página por funcionário (PDF de 3
funcionários = 3 páginas), um PDF por funcionário (títulos individuais), Esc e
storage idêntico antes/depois.

## 2026-10-08 — Controle de Feriados: relatório "Imprimir / PDF" (melhoria)

Pedido: gerar PDF de acordo com os filtros da tela — ex.: filtro Cristiane →
todos os feriados já trabalhados + projeção dos próximos.

Entrega:
- Botão **Imprimir / PDF** na toolbar do Controle de Feriados (`js/feriados.js`,
  `printHolidayReport`). Usa **as mesmas linhas filtradas da tabela**
  (`applyFilters(buildVisibleLines(...))`) — inclusive a regra de inativos.
- Novo módulo `js/feriados-report.js` (carregado antes de `feriados.js`):
  - **Feriados trabalhados**: vínculos com data até hoje; prazo, dias restantes,
    compensação, status e origem;
  - **Projeção**: feriados cadastrados (`listRegisteredHolidays`) de hoje em
    diante × funcionários do escopo, lida de `getScaleCode` +
    `ScaleRules.monthHasScaleData`: *Trabalha (pela escala)*, *Provável trabalho
    (escala não lançada)*, *Não trabalha (código)* ou *Já lançado — status*.
    Vínculo de feriado futuro aparece uma vez só (na projeção). Respeita
    admissão e desligamento;
  - escopo da projeção: filtro Funcionário → só ele; senão ativos (+ inativos
    exibidos) do Setor, estreitados pela Busca por nome; com filtro de
    situação (status/prazo/compensação), só quem aparece no histórico filtrado;
  - resumo por funcionário e totais (a compensar / previstos a trabalhar).
- Impressão em `<iframe>` isolado com CSS próprio (A4 retrato, navy +
  pêssego): **não toca o `print.css` global** (Escala, Contador, VT). Nome do
  PDF sugerido: `Feriados - <funcionário> - <data>`.
- **Somente leitura**: não grava estado, não recomputa escala, não busca nem
  persiste logo (usa `companyInfo.logoDataUrl` se já existir).

Homologação: `scripts/verify-feriados-pdf.mjs` (36 asserções, fixture em
memória, incluída no `npm run validate`) — cobre filtros, projeção (folga,
férias, mês com/sem escala, já lançado), admissão, inativos, escape de HTML e
prova de que nenhum dado/armazenamento muda. Fluxo de impressão conferido no
Chrome headless (print chamado uma vez no iframe, título sugerido, título da
aba restaurado) e PDF de amostra renderizado.

Arquivos: `js/feriados-report.js` (novo), `js/feriados.js`, `index.html`,
`scripts/verify-feriados-pdf.mjs` (novo), `scripts/run-validate.mjs`,
`MANUAL_USUARIO.md`, `js/manual.js`.

## 2026-09-16 (4) — Hosting publicava `.git/` e demais pastas ocultas (CRÍTICO)

Problema (CRÍTICO, anterior a esta frente): o deploy do Firebase Hosting estava
publicando **83 arquivos internos** junto com o site — `.git/` inteiro (incluindo
`.git/config` e os *packfiles* com todo o histórico do repositório), `.claude/`,
`.netlify/` e `.cursor/`. Qualquer pessoa com o endereço do site podia baixá-los.

Causa raiz: em `firebase.json`, o padrão de ignore `"**/.*"` casa com a **entrada**
que começa com ponto, mas **não com o conteúdo dela** — `.git` é ignorado,
`.git/objects/pack/xxx.pack` não é. O `firebase-tools` lista os arquivos com
`glob.sync("**/*", { dot: true, ignore })` (`node_modules/firebase-tools/lib/listFiles.js`),
então todo arquivo dentro de uma pasta oculta escapava do filtro.

Detectado ao conferir por que o deploy anunciava "found 109 files" para um site de
26 arquivos. O deploy de 07/09/2026 já subia 95 arquivos pelo mesmo motivo.

Correção: acrescentado `"**/.*/**"` à lista de ignore de `firebase.json`.
Verificado com o **mesmo motor de glob** que o `firebase-tools` usa, sobre o
projeto real:

```
ignore ATUAL   -> 109 arquivos publicados
ignore NOVO    ->  26 arquivos publicados (index.html + js/ + css/)
removidos      ->  83
```

Só corrigir o ignore não bastava: os arquivos já enviados seguem servidos até sair
uma **nova release sem eles** — por isso a correção veio acompanhada de redeploy.

Sem bump de versão: nenhum arquivo servido ao usuário mudou (só deixaram de
subir arquivos que nunca deveriam ter subido).

**Pendência menor:** `Comando padrão cursor.txt` continua sendo publicado —
inofensivo, mas sem função no site.

## 2026-09-16 (3) — Documentação e manual do usuário alinhados à correção de sincronização

Sem mudança de comportamento do sistema: alinha a documentação (e o manual que o
usuário lê dentro do sistema) ao que foi publicado em `20260916.01`.

- `MANUAL_USUARIO.md` e `js/manual.js` — tabela com os cinco estados do selo de
  sincronização: *Sincronizado*, *Sincronizando…*, *Offline — cache local*,
  *Erro de sincronização* e o novo *⚠ relógio … atrasado/adiantado*, este último
  explicando que os dados continuam corretos (o sistema usa a hora do servidor) e
  que vale acertar a data/hora do Windows. O manual embutido se declara espelho
  do `MANUAL_USUARIO.md`, então os dois mudam juntos; usa a classe `.manual-table`
  que já existia.
- `ARCHITECTURE.md` — papel real de `js/firebase-sync.js` (envio incremental por
  caminho, nunca envia `null`, nunca lança, descarta só o eco do próprio
  dispositivo, alinha o relógio por `.info/serverTimeOffset`); `js/import-utils.js`
  entrou no mapa como dono do `escapeRtdbKey`; `js/data.js` ganhou a nota do
  `AppData.now()`.
- `BUGS_CONHECIDOS.md` — novo bug registrado ("chave inválida derruba a
  sincronização do computador"), com o sintoma para reconhecer no console
  (`update failed: ... invalid key`, selo preso em "Sincronizando…"), a regra
  correta e onde verificar; novo risco "relógio do computador fora de hora".
- `TEST_CHECKLIST.md` — nova seção "Sincronização entre computadores", com seis
  itens **somente leitura** (selo chega a Sincronizado, console limpo, aviso de
  relógio, alteração de um PC aparecendo no outro, exclusão definitiva que não
  volta); `npm run test:offline` somado aos testes técnicos.
- `.claude/session-recovery.md` — sincronização na arquitetura de referência e a
  regra do carimbo por `AppData.now()`.

**Testes:** `npm test` 47/47, `npm run validate` 21/21 suítes,
`verify-sync-chaves.mjs` 73/73, `node --check js/manual.js` e carga do módulo em
sandbox (`window.UserManual` exposto, template string íntegra).

**Por que houve bump de versão:** `js/manual.js` é código de produção servido com
`max-age=3600`; sem o bump do `?v=`, o usuário continuaria vendo o manual antigo
por até uma hora.

## 2026-09-16 (2) — Sincronização: envio incremental, aviso de relógio e escape em toda chave

Continuação direta da entrada anterior (mesma frente, ainda não publicada). Três
melhorias que saíram do diagnóstico:

**1. Envio incremental — só o que mudou.** `save()` reescrevia a árvore inteira
(19 nós de topo) a cada `saveState()`, ou seja, toda a base trafegava a cada
gravação, e um nó como `sistemaRH/funcionarios` era reescrito por completo mesmo
quando só uma empresa havia mudado — o que fazia um PC sobrepor o bloco da outra
empresa gravado por outro PC.

- `buildUpdatePaths` passou a desdobrar os nós indexados por empresa
  (`empresas`, `empresasBackup`, `empresasHistory`, `funcionarios`, `escalas`,
  `escalasMeta`, `ferias`, `feriados`, `vtDescontos`, `holidaysWorked`,
  `contadorLancamentos`) em caminhos por empresa —
  `sistemaRH/funcionarios/Chez Pitu`. Alteração numa empresa **não toca** na
  outra.
- `buildChangedUpdates` compara cada caminho com o último envio confirmado da
  sessão (`stableStringify`, chaves ordenadas, para não acusar mudança por ordem
  de chave) e envia só o que diferiu. `configuracoes` (carimbo de versão +
  `updatedBy`) acompanha toda gravação real.
- **Gravação sem mudança nenhuma não grava**: além do tráfego, evita acordar os
  outros computadores com um snapshot idêntico ao que já têm.
- O cache do "já enviado" é marcado **no disparo** (não na confirmação): uma ação
  do usuário costuma chamar `saveState()` mais de uma vez, e sem isso o mesmo
  bloco era reenviado enquanto o servidor não confirmava — flagrado pela suíte,
  que media 2 envios para uma única edição. Em caso de falha, o rollback desfaz
  só o que ainda corresponde àquele envio, e a alteração volta na gravação
  seguinte.
- Primeiro envio da sessão continua completo (o cache nasce vazio). Medido na
  suíte: 30 caminhos no primeiro envio, **3** numa edição de funcionário.
- Nada é apagado: caminho ausente não é enviado (nunca `null`).

**2. O selo avisa quando o relógio do PC está fora de hora.** O desvio em relação
ao servidor já era corrigido nos carimbos, mas só aparecia no console. Acima de
60s o selo passa a exibir `Sincronizado ⚠ relógio 2h 15min atrasado`, com
`data-clock="skew"` (borda/texto em tom de alerta, `css/style.css`), dica
explicando que a sincronização usa o horário do servidor e que vale acertar a
data/hora do Windows, e **um único** aviso em toast. O aviso sobrevive à troca de
status e some sozinho quando o usuário acerta o relógio.

**3. Escape estendido a toda chave montada com texto do usuário.**
`coveragePrincipalBindings` (chave = nome do titular de cobertura, em
`js/scale-rules.js`) era o último mapa sincronizado que montava chave a partir de
nome — hoje os nomes são constantes sem caractere proibido, mas um nome como
"Maria de F. Souza" derrubaria a sincronização do mesmo jeito. Passou a usar
`ImportUtils.escapeRtdbKey`, com migração não-destrutiva e leitura tolerante,
igual aos tombstones. A regra virou norma escrita em `PROJECT_RULES.md` →
"Chaves do Firebase", e a suíte ganhou uma **guarda contra regressão futura**:
monta um estado completo (empresa, funcionário, feriado, escala, ausência,
exclusão de feriado e de vínculo) com o texto `Jr. #1 [chefe] 50%/dia $` em todos
os campos digitáveis e exige payload limpo **antes** da rede de segurança —
provando também que o texto do usuário continua íntegro no valor (só a chave é
escapada).

**Testes:** `scripts/verify-sync-chaves.mjs` 45 → **73 asserções** (blocos 12 a
16: envio incremental, reenvio após falha, selo do relógio, escape do vínculo de
cobertura e a guarda de texto perigoso). `npm test` 47/47, `npm run validate`
21/21 suítes, `npm run test:offline` 15/15. Prova ponta a ponta com o SDK real do
Firebase 10.12.2 refeita com os caminhos por empresa, incluindo uma empresa
chamada "Empresa S.A. / Filial" → caminho
`sistemaRH/funcionarios/Empresa S%2EA%2E %2F Filial`, **aceito** pelo SDK.

## 2026-09-16 — Sincronização parava por completo em outros computadores

Problema (CRÍTICO): em outros computadores o sistema parava de sincronizar. O
selo do topo ficava preso em **"Sincronizando…"**, as alterações feitas na
máquina não chegavam ao Firebase e as alterações dos outros PCs não chegavam
nela. No console: `update failed: values argument contains an invalid key (...)`.

Causa raiz (três, encadeadas):

1. **Chave inválida no Realtime Database, montada com texto do usuário.** Os
   tombstones de exclusão definitiva usam o nome do feriado dentro da própria
   chave — `holidayTombstoneKey` = `data|nomeNormalizado` (js/data.js) e
   `workedLinkTombstoneKey` = `data|nome|employeeId`. `normalizeSearchText` só
   tira acento e caixa; **não remove `.` `#` `$` `/` `[` `]`**, que são
   exatamente os caracteres proibidos em chave do RTDB. Bastava o usuário ter
   excluído um feriado (ou um vínculo) com nome como *"Sto. Antônio"*,
   *"N. Sra. dos Navegantes"* ou *"Carnaval 16/02"* para o payload ficar
   inválido para sempre naquele PC. Confirmado contra o SDK real 10.12.2:
   `THROW SÍNCRONO: update failed: values argument contains an invalid key
   (2026-06-13|sto. antonio) in property 'sistemaRH.tombstones.__holidayTombstones.Chez Pitu'`.
2. **`employeeId: undefined` no índice `holidaysWorked`.** `buildHolidaysWorkedIndex`
   (js/firebase-sync.js) copiava `item.employeeId` sem fallback — todos os outros
   campos têm `|| ""`. Um vínculo legado gravado só por nome derruba o envio
   inteiro pelo mesmo mecanismo (`contains undefined in property ...`).
3. **O efeito era permanente.** `save()` não tinha `try/catch` em volta do
   `update()` e só devolvia `pushing = false` no `.finally()` da promessa. Como o
   erro do RTDB é **síncrono**, o `.finally()` nunca rodava e `pushing` ficava
   `true` para sempre; o listener em tempo real começa com `if (pushing) return;`
   — ou seja, o computador ficava **surdo**: nada mais entrava e nada mais saía,
   e a exceção ainda subia para a ação de UI que chamou `saveState()`.

Dois riscos estruturais encontrados na mesma investigação, com o mesmo sintoma:

4. **Corrida da janela de 900ms.** Mesmo sem erro nenhum, o `if (pushing) return;`
   descartava qualquer snapshot que chegasse durante um save local. Como o evento
   `value` só dispara quando o dado muda, a alteração feita no outro computador
   se perdia **para sempre** — e o save seguinte deste PC gravava a árvore inteira
   por cima, apagando-a. Reproduzido.
5. **Relógio do computador.** Todo o desempate *newer-wins* usava `Date.now()`
   local (`updatedAt`, `deletedAt`, `manualScaleMeta`, metas do VT). Num PC com a
   hora atrasada, o que o usuário acabara de digitar perdia do dado velho e
   **voltava sozinho**. Reproduzido: com 2h de atraso, o cargo recém-digitado foi
   revertido pelo valor de 1h antes do outro PC.

Correção:

- `js/import-utils.js` — novo `escapeRtdbKey` / `hasForbiddenRtdbKeyChars`: troca
  cada caractere proibido pelo código (`%2E`, `%2F`, `%23`, `%24`, `%5B`, `%5D`),
  inclusive o próprio `%`, o que torna o escape **injetivo** (dois nomes
  diferentes nunca colidem na mesma chave).
- `js/data.js` — as duas chaves de tombstone passam a ser escapadas.
  **Migração não-destrutiva:** `ensure*TombstoneStore` converte as chaves já
  gravadas no formato antigo, preservando o `deletedAt` maior, e a leitura é
  tolerante (`is*Tombstoned` / `clear*Tombstone` aceitam a chave nova e a
  legada). Nenhuma exclusão já registrada deixa de valer, e nada é apagado: a
  identidade (data + nome) é a mesma, só a grafia da chave muda. O PC que estava
  travado se cura sozinho no primeiro carregamento.
- `js/firebase-sync.js` — `employeeId: item.employeeId || ""` (mesmo tratamento
  dos demais campos do índice); `buildUpdates` ganhou uma **rede de segurança**
  (`sanitizeForRtdb`) que omite `undefined`/`NaN`/função e escapa chave inválida
  antes do envio, registrando tudo no console. Nó inteiro inválido **não é
  enviado** — mandar `null` apagaria o nó no servidor.
- `js/firebase-sync.js` — `save()` **nunca lança**: `try/catch` em volta do
  `update()` (a validação do SDK é síncrona), status "Erro de sincronização" com
  a mensagem real e retorno de promessa resolvida. `js/data.js` protege também o
  `saveState()`, para que uma falha de sincronização jamais interrompa a ação do
  usuário.
- `js/firebase-sync.js` — a guarda `pushing` saiu. No lugar, cada envio carimba
  `configuracoes.updatedBy = DEVICE_ID` e o listener descarta **apenas o eco do
  próprio dispositivo** (mesmo `updatedAt` + mesmo `DEVICE_ID`, com TTL de 5min).
  Alteração vinda de outro PC durante um save local passa a ser aplicada.
- `js/data.js` — novo relógio de referência: `now()` = `Date.now()` + desvio do
  servidor, alimentado por `FirebaseSync` via `.info/serverTimeOffset` (nó local
  do SDK, não depende de regra de leitura). Todos os 25 carimbos de versão de
  data.js, mais `contador.js` e `scale-rules.js`, passaram a usar `AppData.now()`.
  Sem Firebase o desvio é 0 e o comportamento é o de antes. Desvio acima de 60s
  gera aviso no console.

Testes: `scripts/verify-sync-chaves.mjs` (nova, 45 asserções, no
`npm run validate`) — escape e não-colisão de chaves; exclusão definitiva de
feriado e de vínculo com `.`, `/` e `[ ]` no nome gerando payload aceito e
continuando a valer; migração das chaves legadas preservando o `deletedAt` e a
exclusão; vínculo legado sem `employeeId`; rede de segurança do payload sem
apagar nó; `save()` que não lança e não deixa o PC surdo; alteração de outro PC
durante o save; eco do próprio envio; relógio do servidor revertendo o cenário
do item 5; e regressão do fluxo normal. `npm test` 47/47, `npm run validate`
21/21 suítes, `npm run test:offline` 15/15. Prova ponta a ponta com o **SDK real
do Firebase 10.12.2**: o payload do cenário que antes lançava agora é
**ACEITO** (nenhuma exceção).

Pendência: validação em produção pelo usuário (abrir no computador afetado e
conferir o selo "Sincronizado"). Deploy ainda não executado.

## 2026-09-07 — Escala impressa: folha inteira e layout igual nas duas empresas

Problema:
Nos PDFs enviados pelo usuário (Setembro/2026), a escala impressa não usava a
folha toda e as duas empresas saíam com layouts diferentes. Medindo os vetores
dos PDFs: Chez Pitu ocupava **256,1mm** dos 297mm de largura (fator de auto-fit
≈ 0,89) e Pengold **280,0mm** (≈ 0,98) — faixas brancas à direita, colunas de dia
com larguras diferentes (≈7,8mm contra ≈8,6mm) e corpos de fonte diferentes.

Causa raiz (duas, somadas):

1. **O auto-fit media o layout errado.** `applyPrintFitScale` (js/escala.js) roda
   ANTES de `document.body.classList.add("printing-scale")` e, de qualquer forma,
   na tela — mas toda a geometria de impressão vivia dentro de `@media print`.
   A medição enxergava o layout de tela (cabeçalho e logo maiores, campos
   `.no-print` ainda visíveis, rodapé mais espaçado) e devolvia uma altura ~8% a
   12% maior que a real. O fator saía menor que 1 sem necessidade e a folha era
   encolhida DUAS vezes: uma pelo CSS de impressão, outra pelo `transform`.
   Reproduzido em Chrome headless: 811px medidos na tela contra 755px reais.
   As regras `@media screen and (max-width: …)` da pré-visualização (que aplicam
   `margin-right: -110mm` / `margin-bottom: -72mm`) também alcançavam a folha de
   impressão e contaminavam a medição em telas de até 1366px.
2. **A redução era uniforme.** Mesmo com a medição certa, quando o quadro é
   grande e precisa encolher para caber nos 210mm de altura, o
   `transform: scale()` encolhia junto a LARGURA — que não precisava ceder, já
   que são sempre 30/31 dias mais a coluna de nomes. Quanto maior o quadro, maior
   a faixa branca (com 30 funcionários, só 80,4% da largura da folha).

Como o excedente depende de quantas linhas e setores cada empresa tem, cada uma
recebia um fator diferente — daí os dois layouts diferentes.

Correção:

- `css/escala-print.css` — a geometria da folha saiu de `@media print` para um
  bloco próprio, sem media query, ancorado em `#scalePrintContainer` (container
  criado e removido por `printScale`, então as regras só valem durante a
  impressão). Agora a medição enxerga exatamente o que vai para o papel. Em
  `@media print` ficaram apenas as regras de PÁGINA. Fora da impressão o
  container fica fora da viewport (`position: fixed; left: -20000px`), com
  largura definida — mede sem piscar na tela. As regras de pré-visualização em
  telas estreitas foram escopadas em `.scale-print-preview-scroll`.
- **Compensação horizontal** — a folha, as margens laterais e a coluna de nomes
  são desenhadas divididas pelo fator (`calc(297mm / var(--scale-print-fit))`) e
  o `transform: scale(fator)` as devolve ao tamanho impresso pretendido. A
  largura deixa de ceder junto com a altura.
- **Coluna de nomes fixa em 26mm impressos**, independente da faixa de densidade
  (antes 26/23/20mm conforme o número de funcionários). As faixas de densidade
  seguem ajustando ALTURA de linha e corpo de fonte — que é o que precisa ceder.
- Margem lateral da folha de 4mm para 2,5mm.
- `js/escala.js` — `applyPrintFitScale` virou um ponto fixo de 3 rodadas: o fator
  entra na própria largura da folha, então alargar muda o conteúdo medido.
  Ao final confere se `contentH × fator` ainda cabe nos 210mm e aperta o fator se
  não couber (nunca cortar funcionário nem gerar 2ª página).

Resultado (medido no vetor dos PDFs gerados):

| | antes | depois |
|---|---|---|
| Largura usada — Chez Pitu | 256,1mm | 297,0mm |
| Largura usada — Pengold | 280,0mm | 297,0mm |
| Coluna de dia — Chez Pitu | ≈7,8mm | 8,86mm |
| Coluna de dia — Pengold | ≈8,6mm | 8,86mm |
| Coluna de nomes | 23mm (variava) | 26mm (fixa) |

Nome 26mm e dia 8,86mm em **todos** os quadros testados (8, 17, 20, 30, 40 e 48
funcionários) e nas duas empresas. Comparando os vetores dos dois PDFs de 17
funcionários, todas as 76 bordas verticais da grade caem exatamente no mesmo x.
Só as cores do tema diferem entre as empresas, como previsto.

Regra:
A geometria da folha de impressão da escala mora FORA de `@media print`
(`#scalePrintContainer`, em `css/escala-print.css`), porque `applyPrintFitScale`
precisa medi-la. Regra dentro de `@media print` só se for de página. Toda
dimensão HORIZONTAL da folha é compensada pelo fator de auto-fit; só altura de
linha e corpo de fonte acompanham a redução.

Validação:
- `scripts/verify-print-escala.mjs` reescrito para reproduzir o fluxo real
  (mede em mídia `screen`, sem `printing-scale`; só depois marca o body e emula
  `print`) — antes ele marcava o body ANTES de medir, e por isso o bug passava.
  Asserções novas: medição em `screen` = medição em `print`; grade ocupa ≥97% dos
  297mm; e comparação direta Chez Pitu × Pengold com o mesmo quadro (17 e 30
  funcionários) exigindo coluna de nome, coluna de dia, fonte, altura de linha e
  fator idênticos. **119 asserções, 0 falhas** (antes 55).
- `npm test`: 47/47. `npm run validate`: 20 suítes, 20 aprovadas.
- Homologação com fixtures; nenhum dado de produção foi lido ou alterado.

Pendência:
Na vertical a folha continua alinhada ao topo: com poucos funcionários sobra
espaço no rodapé (Pengold com 15 funcionários usa ~176mm dos 210mm). Preencher
essa sobra exigiria esticar as linhas, o que faria a altura de linha variar entre
as empresas — o oposto do layout idêntico pedido. Mantido de propósito.

## 2026-08-29 (3) — Homologação aprovada pelo usuário (Contador)

Entrada de registro, sem alteração de código.

O usuário validou em produção as duas entregas desta data e respondeu **"tudo
aprovado"**:

- `20260829.01` — botão "+ Lançamento", pop-up carregado com os dados do mês
  selecionado, salvamento por merge (só o funcionário selecionado muda) e saída
  da coluna "Ações" da tela de lançamentos.
- `20260829.02` — grade da sub-aba Lançamentos só com funcionários que têm
  lançamento no mês, em ordem alfabética igual à da aba Resumo, com a linha
  "Somente funcionários com lançamentos no mês" ao lado do botão.

Aprovado explicitamente o critério de exibição em aberto no relatório anterior:
**lançamento com os oito campos zerados não aparece na grade**; o registro
continua gravado na base e volta a aparecer assim que qualquer campo receber
valor.

Nenhuma pendência aberta desta frente. Melhoria opcional registrada para o
futuro: botão de "limpar lançamento do mês" dentro do pop-up, já que a exclusão
não tem mais gatilho na interface (`deleteLancamento` permanece no código).

## 2026-08-29 (2) — Contador/Lançamentos: grade só com quem tem lançamento, em ordem alfabética

**Origem:** pedido do usuário, na sequência da entrega anterior do mesmo dia.
A grade da sub-aba Lançamentos vinha na ordem de gravação dos registros, sem
relação com a ordem da aba Resumo, e não deixava claro por que alguns
funcionários não apareciam.

**O que foi feito (apenas na sub-aba Lançamentos — a aba Resumo não foi tocada):**

1. **Só funcionários com lançamento no mês.** `getLancamentosParaGrade` filtra
   por `hasAnyValue`: registro cujos oito campos estão zerados (ou `"00:00"`)
   **não** é "funcionário com lançamento" e sai da grade. Isso ficou possível
   depois que a coluna Ações saiu — o usuário zera um lançamento pelo pop-up e a
   linha some sozinha, em vez de ficar uma fileira de "—". O registro continua
   gravado: some da tela, nunca da base.

2. **Ordem alfabética igual à do Resumo.** Ordenação por
   `getEmployeeName(...).localeCompare(nome, "pt-BR")` — o mesmo comparador e o
   mesmo nome oficial que `getEmployeesForCompany` usa na aba Resumo, de modo
   que as duas telas listam na mesma sequência. A ordenação é feita sobre uma
   cópia (`slice()`): o array devolvido por `getLancamentos` é o próprio dado
   gravado e reordená-lo no lugar seria alterar o registro do usuário.

3. **Linha informativa "Somente funcionários com lançamentos no mês"** ao lado
   do botão "+ Lançamento" (`span.contador-toolbar-note`). O CSS usa
   `flex: 1` + `text-align: center`, então ela ocupa o espaço que sobra entre o
   fim do botão e a borda direita da barra — que é a borda da última coluna
   (Vales) — e se centraliza nele. Em itálico e no tom `--muted`, para informar
   sem competir com o botão. Renderizada só quando a sub-aba ativa é
   Lançamentos.

**Aba Resumo:** inalterada — `renderResumoGrid` e `renderResumoPrintArea`
continuam listando **todos** os funcionários ativos (inclusive quem não tem
lançamento) com a linha de totais, e o aviso não aparece lá. Coberto por
asserção na suíte.

**Arquivos:** js/contador.js, css/style.css,
scripts/verify-contador-lancamento-popup.mjs, scripts/run-functional-validation.mjs.

**Testes:** `npm test` 47/47 ✓; `npm run validate` 20/20 suítes ✓;
`verify-contador-lancamento-popup.mjs` 46/46 → **60/60 ✓** (blocos 9 e 10 novos:
ordem alfabética, registro zerado fora da grade mas presente na base, texto e
posição/centralização do aviso medidos no Chrome com o CSS real, e a aba Resumo
provada intacta). O harness da suíte passou a carregar `css/style.css` — sem o
CSS real não se pode afirmar nada sobre layout.

**Pendências:** nenhuma nova. Segue em aberto (da entrega anterior) a decisão
sobre criar um botão de "limpar lançamento do mês" no pop-up — agora com menos
urgência, já que zerar os campos faz a linha sair da grade.

## 2026-08-29 — Contador: "+ Lançamento" abre com os dados do mês e a coluna Ações sai da tela

**Origem:** pedido do usuário. O botão "+ Novo Lançamento" abria o pop-up sempre
zerado, mesmo com o mês selecionado ao lado já tendo lançamentos (agosto/2026).
Para conferir ou corrigir um valor era preciso fechar o pop-up e usar o lápis da
coluna Ações da tabela — duas portas para a mesma operação, e a de dentro do
pop-up mentia sobre o estado do mês.

**O que foi feito:**

1. **Botão renomeado** para "+ Lançamento" (id `btnLancamento`); o texto de
   estado vazio da tabela acompanhou.

2. **Pop-up nasce com a base do mês selecionado.** `buildLancamentoMap` monta
   `employeeId -> lançamento` do período que está na barra de ferramentas;
   escolher o funcionário no `select` preenche os oito campos com o que já
   está registrado (Jefferson em agosto: Consumo Interno 212,25 e Vales 250,00).
   Quem já tem lançamento no mês aparece marcado com "•" na lista. O título do
   pop-up passou a ser "Lançamento — <Mês> <Ano>", deixando a base explícita.

3. **Salvar altera só o funcionário selecionado.** O `record` agora é um merge
   sobre o registro existente (`Object.assign`), então campos fora do
   formulário (`updatedAt`, dados legados) sobrevivem e os lançamentos dos
   demais funcionários do mês ficam intactos — `saveLancamento` já trocava
   apenas a entrada daquele `employeeId`. Depois de gravar, o formulário
   recarrega os valores salvos em vez de se limpar, e o funcionário continua
   selecionado (era o comportamento pedido: "deve carregar essas informações").

4. **Coluna "Ações" removida** da tabela de lançamentos, com os botões de editar
   e excluir. A edição passou a ser inteiramente pelo pop-up. `bindContainerEvents`
   (delegação de clique que só existia para esses dois botões) foi removida;
   `deleteLancamento` foi mantida, sem gatilho de UI, para uso programático /
   recuperação. Saiu também a regra CSS órfã `.contador-table .cell-actions`.

5. **Gravação na mesma empresa da leitura.** O submit usava
   `AppData.getActiveCompany()` enquanto a lista de funcionários e os valores
   vinham de `getPrimaryPageCompany("contador")`. Na prática as duas coincidem
   (`setActiveCompany` propaga para os `pageFilters`), mas com o pop-up agora
   lendo dados do mês a divergência deixaria de ser teórica: ler de uma empresa
   e gravar em outra. Passou a gravar em `company` — a mesma de onde leu. A
   regra "pop-up sem seletor de empresa; empresa vem do contexto da aba" não
   mudou; mudou a linha que a implementa, e a asserção 8 da validação funcional
   (que fixava o texto `var targetCompany = AppData.getActiveCompany();`) foi
   atualizada para checar a nova, mais duas asserções (8b/8c) para o botão e a
   saída da coluna Ações.

**Arquivos:** js/contador.js, css/style.css,
scripts/verify-contador-lancamento-popup.mjs (novo),
scripts/run-functional-validation.mjs, scripts/run-validate.mjs.

**Testes:** `npm test` 47/47 ✓; `npm run validate` 20/20 suítes ✓;
`scripts/verify-contador-lancamento-popup.mjs` 46/46 ✓ (Chrome real sobre
fixture em memória — nenhuma base de produção lida ou escrita).

**Pendências:** sem gatilho de exclusão na interface, um lançamento indesejado
só pode ser zerado campo a campo (a linha continua na tabela, com "—"). Se o
usuário quiser excluir de volta, a função já existe e só precisa de um botão.

## 2026-08-22 (3) — Funcionário inativo some das telas + data de desligamento obrigatória

**Origem:** Adonias Lima Santana está Inativo no Cadastro e já não aparecia na
Escala (que tem regra própria desde a entrega do `deactivatedAt`), mas seguia
visível no Controle de Feriados e na própria lista do Cadastro. Não existia
regra geral de visibilidade de inativos.

**O que foi feito:**

1. **Regra de visibilidade (nova, fixa).** Inativo não aparece no Cadastro nem
   no Controle de Feriados. O dado nunca é apagado — some só da tela.
   - Feriados: `applyInactiveVisibility` roda logo depois de `buildLines`, de
     modo que contadores do topo, filtros e tabela vejam o mesmo conjunto.
     Vínculo órfão ("Funcionário não encontrado") continua visível: é dado a
     corrigir, não alguém desligado — daí o `Boolean(employee)` na marcação.
   - Cadastro: `isEmployeeVisibleByStatus`. **Exceção deliberada:** com o filtro
     Status = Inativo o usuário pediu explicitamente os inativos, e o pedido
     vence a regra — senão a tela viria vazia e o filtro ficaria quebrado.

2. **Botão "Mostrar funcionários inativos (N)"** nas duas telas, idêntico, com
   um seletor de checkbox por funcionário: só quem for marcado reaparece. Para
   não duplicar ~150 linhas em dois arquivos, virou o módulo compartilhado
   `js/inactive-employees.js` (`window.InactiveEmployeesUI`), carregado no
   index.html depois de company-ui.js. A seleção é de exibição, vive em memória
   e não grava nada. Em Feriados a lista traz só os inativos **com vínculo de
   feriado** — marcar quem não tem vínculo não mudaria nada na tela — e a linha
   que volta ganha a tag "Inativo".

3. **Data de desligamento obrigatória ao inativar.** O botão "Inativar" da lista
   e a mudança de status pelo formulário passam por `askTerminationDate`, que só
   conclui com data informada, não futura e não anterior à admissão. O antigo
   `confirm()` sem data saiu. A data alimenta `deactivatedAt` — o mesmo campo que
   a Escala usa para exibir o funcionário até o mês da saída. Antes o sistema
   assumia "hoje"; agora registra o dia real.

**Compatibilidade:** `setEmployeeStatus(id, status, company)` sem o 4º parâmetro
mantém o comportamento antigo (data já registrada ou hoje), então importações e
chamadas legadas seguem funcionando. `upsertEmployee` passou a respeitar um
`deactivatedAt` explícito, com a mesma ordem de prioridade documentada no código.

**Arquivos:** `js/inactive-employees.js` (novo), `js/feriados.js`,
`js/funcionarios.js`, `js/data.js`, `css/style.css`, `index.html`,
`scripts/verify-inativos-visibilidade.mjs` (novo),
`scripts/verify-inativos-picker-ui.mjs` (novo), `scripts/run-validate.mjs`,
`PROJECT_RULES.md`.

**Testes:** `npm test` 47/47. `npm run validate` **19/19** suítes (17 + 2 novas).
- `verify-inativos-visibilidade` (25 asserções): data informada gravada, fallback
  legado preservado, as duas regras de visibilidade e amarras de fonte.
- `verify-inativos-picker-ui` (17 asserções) roda o componente **no Chrome real**:
  asserção de fonte não prova que um modal funciona, e o seletor é o coração do
  pedido. Cobre abrir com um checkbox por inativo, ativo fora da lista,
  marcar/desmarcar todos, Aplicar devolvendo só os marcados e Cancelar inerte.

**Dados:** nada alterado. Adonias segue na base, com histórico completo.

## 2026-08-22 (2) — Feriados: "+ Funcionário" sai da tabela (redundante com o botão global)

**Pedido:** ajustar o layout da tela principal do Controle de Feriados — o botão
**+ Funcionário**, herdado do arranjo anterior, ficou deslocado depois da saída
do "Excluir feriado". Avaliar a necessidade e, não havendo, excluir.

**Análise da necessidade (por que dava para remover):** o botão da linha abria
`showAddWorkedEmployeeModal(holidayId)` — feriado fixo, escolhendo só o
funcionário — e era renderizado **apenas na primeira linha de cada feriado**,
o que deixava a coluna Ações com 3 elementos numa linha e 2 nas seguintes.
A mesma operação (`AppData.addManualWorkedEmployee`) já tem dois outros
caminhos, ambos preservados:

1. **"+ Vincular funcionário a feriado"** — botão primário no topo da página,
   sempre visível, escolhe feriado **e** funcionário num passo só e funciona
   com a tabela vazia (situação em que o botão da linha nem aparecia).
2. **"+ Funcionário"** do modal do calendário (`data-link-employee-cal`).

O botão da linha era estritamente redundante, e o caminho global é superior.

**O que foi feito (só em `js/feriados.js`):**

1. Removido o botão `data-add-worked-employee` da coluna Ações da tabela.
2. Removido o handler correspondente em `bindTableActions`, com comentário
   apontando os dois caminhos que permanecem.
3. Removidos `seenHoliday` / `isFirstHolidayRow`, que existiam **só** para
   escolher em qual linha desenhar "+ Funcionário" e "Excluir feriado" — ambos
   agora fora da tabela.

**Layout:** toda linha passa a ter exatamente data de compensação + "Excluir
vínculo". Como `.holiday-actions` já é `flex` com `gap: 10px`, o alinhamento
ficou uniforme sem tocar no CSS.

**Preservado:** `showAddWorkedEmployeeModal` continua em uso pelo modal do
calendário. Popup, filtros, calendário e demais abas intocados. Só UI, nenhum
dado registrado alterado.

**Testes:** `npm test` 47/47. `npm run validate` 17/17 suítes, incluindo
"Vínculo manual de funcionário".

## 2026-08-22 — Feriados: "Excluir feriado" sai da tela principal (fica só no modal)

**Pedido:** na aba Controle de Feriados, tela principal, remover a ação
**Excluir feriado**, deixando apenas **Excluir vínculo**. A exclusão definitiva
permanece exatamente como já estava dentro do modal "Gerenciar feriados".

**Causa da duplicidade:** o botão `data-remove-holiday-perm` era renderizado na
primeira linha de cada feriado na tabela principal (`js/feriados.js`), além do
`data-popup-remove-holiday` que já existia no modal. Duas portas para a mesma
ação destrutiva (apaga o feriado e todos os vínculos), sendo que a da tabela
ficava ao lado do "Excluir vínculo" — risco real de clique errado.

**O que foi feito (2 pontos, só em `js/feriados.js`):**

1. Removido o botão "Excluir feriado" da coluna de ações da tabela principal.
   O "Excluir vínculo" (`data-unlink-holiday`), o "+ Funcionário" e o campo de
   data de compensação seguem intactos.
2. Removido o handler `[data-remove-holiday-perm]` de `bindTableActions`, que
   ficaria órfão, com comentário apontando que a exclusão definitiva vive em
   `bindCompanyHolidayManager` / `data-popup-remove-holiday`.

**Preservado:** `confirmDeleteHolidayPermanent` e
`AppData.removeCompanyHolidayPermanently` continuam existindo — são usados pelo
modal. Nada mudou no popup, no calendário, nos filtros ou em outras abas.
Alteração puramente de UI: nenhum dado registrado foi tocado.

**Testes:** `npm test` 47/47. `npm run validate` 17/17 suítes — incluindo
"Feriados — exclusão definitiva", "Feriados — lista completa/editar/excluir" e a
asserção de que as linhas de funcionário só têm "Excluir vínculo".

## 2026-08-10 (3) — verify-print-escala: 8,7s → 2,7s sem perder fidelidade

**Origem:** a suíte de impressão consumia 8,7s dos ~10,6s do `npm run validate`.

**Onde estava o tempo (medido antes de mexer):**

| fase | custo |
| --- | --- |
| boot do node + import do puppeteer | ~0,34s |
| launch do Chrome | ~0,56s |
| `page.goto` × 5 | **~0,9s cada (~4,5s)** |
| medições no DOM × 5 | ~0,02s cada |
| `page.pdf` × 5 | ~0,5s cada (~2,6s) |

**O que foi feito:**

1. **CSS embutido.** O HTML de cada caso linkava três arquivos por
   `file://` (`style.css`, `print.css`, `escala-print.css`). Cada navegação
   abria três requisições e o `waitUntil: "networkidle0"` ainda esperava 500ms
   de ociosidade depois da última resposta. Os três arquivos passam a ser lidos
   **uma vez** no início e embutidos em `<style>`, na mesma ordem. Nenhum dos
   três usa `url(...)` (verificado), então não há caminho relativo a resolver e
   a cascata é idêntica. `goto` caiu de ~900ms para ~80ms.
2. **`waitUntil: "load"`.** Sem requisições, `networkidle0` só cobrava o timer
   ocioso; `load` já dispara depois de aplicar as folhas de estilo.
3. **Casos em paralelo.** Com o `goto` barato, o custo dominante virou o
   `page.pdf()` do Chrome. Os 5 casos são independentes (aba própria, arquivo
   próprio), então rodam com `Promise.all`. Para o log não embaralhar, cada caso
   passou a **acumular suas linhas** e devolver `{ lines, casePass, caseFail }`;
   a impressão acontece depois, na ordem declarada. `validateCase` virou só o
   ciclo de vida da aba (`try/finally`), com o corpo em `runCase`.

**Fidelidade — o ponto que importa numa suíte de homologação:** a saída de
geometria foi comparada linha a linha com a versão anterior (fator de auto-fit,
altura do conteúdo, páginas do PDF, `footerBottom`, razão nome/dia,
preenchimento da grade): **idêntica**. Nada de `sleep`, `timeout` ou asserção
afrouxada — só trabalho removido do caminho crítico.

**Testes:** 55/55 asserções, estável em 3 execuções seguidas. `npm test` 47/47.
`npm run validate` 17/17 suítes, total **~10,6s → ~4,9s**.

## 2026-08-10 (2) — Suíte de testes: fixtures datadas que envelhecem e validate que abortava na 1ª falha

**Origem:** as duas falhas pendentes registradas na entrega anterior desta mesma
data, mais o `npm run validate` que parava na primeira suíte.

**Causa raiz das duas falhas (era UMA só):** em
`scripts/run-functional-validation.mjs` o feriado da fixture `h1` ("Feriado
Teste") tinha **data fixa** `2026-04-10`, com um vínculo sem compensação que o
teste esperava como *Pendente*. O prazo de compensação é de 120 dias corridos:
10/04/2026 + 120 = **08/08/2026**. A partir daquele dia o vínculo passou a
resolver como *Vencido* — corretamente, pela regra de negócio — e derrubou:

- `[Controle de Feriados] Status pendente detectado corretamente`
- `[Dashboard] Dashboard stats feriados: pendentes ≥ 1 (Chez Pitu)`
  (`getHolidayStats().pending` caiu para 0 pelo mesmo motivo)

Não havia bug de produto: a fixture é que envelheceu. Vizinhas na mesma lista
(`h2` Vencido e `h3` Compensado) já usavam datas relativas a hoje; só `h1` ficou
com data absoluta.

**O que foi feito:**

- `scripts/run-functional-validation.mjs` — `h1` passou a usar
  `addDays(todayISO(), -30)` (dentro do prazo, sempre *Pendente*). O vínculo
  com `compensationDate: "2026-05-14"` que morava em `h1` — e que é o que faz
  14/05/2026 aparecer como **CO** em `getScaleCode` para as asserções de VT —
  foi movido para um feriado próprio (`h1b`, data fixa, status *Compensado*,
  que não envelhece). Assim cada fixture tem um propósito declarado.
- `scripts/verify-tombstones-sync.mjs` — o script morria no meio (exceção não
  tratada) porque `removeEmployee` passou a exigir a janela de 24h e a fixture,
  anterior à regra, não tinha `createdAt`. Fixture ganhou `createdAt: Date.now()`.
  O alvo do teste é a **cascata de tombstones**; a janela de exclusão tem suíte
  própria (`verify-exclusao-24h.mjs`). Como o script não estava no `validate`,
  ficou quebrado sem ninguém ver.
- `scripts/run-validate.mjs` (**novo**) — runner do `npm run validate`. Roda
  **todas** as suítes, cada uma em seu processo, com a saída preservada; no fim
  imprime resumo com tempo por suíte e sai com código 1 se qualquer uma falhou.
  A cadeia anterior (`node a && node b && ...`) escondia o estado real: uma
  fixture vencida na primeira suíte mascarou as outras quatro por dias.
  Extras: filtro por termo (`npm run validate feriado`) e aviso quando existe
  um `scripts/verify-*.mjs` fora da lista `SUITES` (guarda contra o
  apodrecimento que aconteceu com o `verify-tombstones-sync.mjs`).
- `package.json` — `validate` agora aponta para o runner. Cobertura foi de
  **5 para 17 suítes** (todos os `verify-*.mjs` entraram na lista).

**Testes:** `npm test` 47/47; `npm run validate` **17/17 suítes aprovadas**
(funcional, offline, dedup, quota + 13 `verify-*`). Caminho de falha do runner
verificado com uma suíte propositalmente reprovada: as demais continuaram
rodando e o processo saiu com código 1.

## 2026-08-10 — Controle de Feriados: lista mostrava só um recorte; editar/excluir por identidade

**Sintoma relatado:** no popup "Gerenciar Feriados" (aba Controle de Feriados →
*+ Cadastrar feriado*), a lista "Feriados cadastrados" mostrava apenas feriados
de 2026. Os feriados cadastrados para 2027 não apareciam e, por isso, não havia
como editar nem excluir.

**Causa raiz (duas, somadas):**

1. **Lista lia uma fonte só.** `renderCalendarHolidays()` (js/feriados.js)
   montava a tabela apenas com `state.calendarHolidays` filtrado pela empresa
   ativa. Um feriado tem duas moradas no estado — o calendário global e o bloco
   da empresa (`companies[x].holidays`, onde vivem os vínculos). Feriado que
   existisse só no bloco da empresa era invisível na lista, em qualquer ano.
2. **Merge do Firebase descartava o calendário local.**
   `mergeCalendarHolidaysPreservingSeeds` (js/data.js) fazia
   `remoto.length ? remoto : local` — o remoto vencia por completo. Qualquer
   entrada de calendário criada localmente e ainda não sincronizada era perdida
   na primeira carga do remoto. O feriado da empresa sobrevivia (esse merge é
   por união), o do calendário não — exatamente o par de sintomas observado.

**O que foi feito:**

- `js/data.js`
  - `mergeCalendarHolidaysPreservingSeeds` → **união** por conteúdo
    (data + nome normalizado), unindo `companies` dos dois lados. As exclusões
    definitivas continuam vencendo porque `applyHolidayTombstones` roda depois,
    em `finalizeIncomingState`. Os seeds 2026 sobrevivem por consequência.
  - `listRegisteredHolidays(empresa)` — visão unificada (calendário + bloco da
    empresa), sem duplicar, **sem recorte de ano**, com `workedCount`,
    `inCalendar`/`inCompany` e ids das duas origens.
  - `countHolidayLinksAllCompanies(data, nome)` — vínculos por empresa, para a
    confirmação de exclusão dizer exatamente o que será apagado.
  - `updateHolidayEverywhere` / `removeHolidayEverywhere` — editar e excluir
    pela **identidade** (data + nome), atingindo as duas fontes. A exclusão leva
    todos os vínculos e grava tombstone de feriado **e** de vínculo (não volta
    por merge, seed ou auto-sync); o CO já lançado na escala é preservado e só
    perde o `linkedHolidayId`.
  - **Escopo por empresa** (`resolveHolidayScopeCompanies` /
    `expandCalendarHolidayCompanies`): editar/excluir age só na empresa da aba
    ativa. Entrada de calendário compartilhada (`["ambas"]`, caso dos seeds) é
    reduzida na exclusão e **dividida** na edição — a outra empresa nunca perde
    feriado nem vínculo por tabela. O tombstone de calendário (`__calendar__`,
    que é global) só é gravado quando a identidade sai do calendário por
    completo.
- `js/feriados.js` — lista do popup passa a usar `listRegisteredHolidays`, com
  **filtro de ano** ("Todos os anos" por padrão) e coluna "Vínculos". Ações
  passam a identificar a linha por `data + nome` (não mais pelo id do
  calendário, que pode não existir), habilitando editar/excluir também nos
  feriados que só existem no bloco da empresa. Removido o atributo
  `data-company-holiday-manager` do container do popup — apontava para um
  refresh que substituiria o formulário inteiro.
- `css/style.css` — `.feriados-manager-head` / `.feriados-manager-filter`.
- `scripts/verify-feriados-todos-anos.mjs` (novo, 29 asserções, fixtures em
  memória) e ajuste da asserção de fonte em `run-functional-validation.mjs`
  (passou a checar `listRegisteredHolidays` + `calendarHolidayTargetsCompany`
  no lugar do helper local removido).

**Testes:** `npm test` 47/47; `verify-feriados-todos-anos` 29/29;
`verify-exclusao-feriado-definitiva` 15/15; `verify-vinculo-tombstone` 16/16;
`verify-feriados-retroativos` 25/25; dedup 44/44; offline 15/15; quota 25/25.
Sem regressão. Duas falhas de `run-functional-validation.mjs` ("Status pendente
detectado corretamente" e "Dashboard stats feriados") **já existiam antes desta
alteração** (confirmado com `git stash`) e seguem pendentes — como esse script
sai com código 1, o `&&` de `npm run validate` sempre parou nele; por isso o
novo script foi posto no **início** da cadeia.

**Observação sobre dados:** a correção do merge impede novas perdas e a lista
passa a exibir tudo o que existe no estado. Feriados de 2027 que já tenham sido
descartados pelo merge antigo em **ambas** as fontes não podem ser recuperados
por código — precisam ser recadastrados.

## 2026-08-07 — REGRA FIXA: imutabilidade dos dados já registrados (melhoria/teste nunca altera dado)

**Origem:** pedido do usuário após o incidente de 2026-08-06 (3), em que a
validação ao vivo de uma correção gravou na base de produção e materializou 10
vínculos de feriado Vencidos que não existiam. A salvaguarda criada naquela
entrega cobria apenas o caso da escala; o usuário pediu que a regra fosse
**geral e explícita para todos os módulos**.

**O que foi feito (somente documentação — nenhum código alterado):**

- `PROJECT_RULES.md` — nova seção no **topo** do arquivo: *"Imutabilidade dos
  dados já registrados (REGRA FIXA — TODOS OS MÓDULOS)"*, com tabela dos dados
  protegidos por módulo (Feriados e vínculos · Escala · Vale-transporte ·
  Ausências/Férias · Contador · Cadastro) e 6 regras operacionais:
  1. teste nunca escreve na base real (usar fixtures / `scripts/verify-*.mjs`);
  2. validação ao vivo em produção é **somente leitura** — proibido acionar
     `runScaleIntegrations`, `syncAutoHolidays*`, seeds, dedup ou migrações;
  3. mudança de formato/validação vale só para lançamentos novos;
  4. rotina automática não descarta dado sem ação do usuário;
  5. merge sempre aditivo;
  6. teste que precisa de dado cria o seu próprio.
  Exceção única: exclusão/edição explícita do usuário na interface. Correção de
  dado em produção pelo agente exige **autorização caso a caso**, descrevendo
  antes o que será alterado. As duas seções já existentes ("Proteção de
  lançamentos existentes" e "Salvaguarda ao validar em produção") foram
  **mantidas** e passaram a apontar para a regra-mãe.
- `CLAUDE.md` — seção "Imutabilidade dos dados registrados (REGRA FIXA)" antes
  de "Persistência", para o agente ler já na abertura do projeto.
- `AGENT_START.md` — aviso da regra antes do fluxo obrigatório.
- `TEST_CHECKLIST.md` — bloco de alerta no topo: nenhum item do checklist
  autoriza gravar/corrigir/apagar dado real; em produção, testar somente leitura.

**Correção de defasagem documental (divergência detectada por `/recuperar-projeto`):**
`PROJECT_STATUS.md`, `CHANGELOG.md` e `.claude/project-state.md` ainda apontavam
a versão `20260703.01` (03/07), ignorando as entregas de 2026-07-22 e as três de
2026-08-06 já em produção. Todos sincronizados para **`20260806.03`**, com os
commits reais (`954f7cd`+`cfab872`, `d663d67`+`73fb812`, `aade7e6`+`e3dd4f7`).

**Deploy:** não se aplica — `*.md` está no `ignore` do `firebase.json`, portanto
documentação não é publicada no Hosting e o código em produção permanece o de
`20260806.03`.

**Testes:** `npm test` 47/47 e `npm run validate` 25/25 (regressão — confirmam
que a alteração de documentação não tocou o comportamento do sistema).

## 2026-08-06 (3) — Auto-vínculo: guarda anti-regressão (não criar vínculo "nascido Vencido")

**Sintoma (usuário):** apareceram vínculos automáticos **Vencidos** de "Sexta-Feira
Santa" e "Carnaval 2026" que não existiam antes.

**Causa raiz (confirmada e assumida):** durante a validação ao vivo da entrega
anterior, foi executado `runScaleIntegrations` (recompute da escala) contra a base
de produção. Isso disparou `syncAutoHolidaysWorkedForMonth`, que **cria** vínculo
automático para todo funcionário ativo cujo código de escala no dia conta como
"trabalhado" — e **código vazio conta como trabalhado**. Como os feriados já
estavam com o prazo de 120 dias expirado, os vínculos nasceram **Vencidos** (10
casos, todos com código vazio/FOLGA — nenhum dia realmente trabalhado).

**Ação corretiva (dados):** removidos os **10 vínculos Vencidos** (auto+vazio e 2
manuais com FOLGA) de Carnaval 2026 e Sexta-Feira Santa, via
`removeWorkedEmployeeFromHoliday` (grava tombstone de vínculo → definitivo).
Os **47 vínculos Compensados/Agendados** (legítimos) foram **preservados**.

**Mecanismo (autorizado pelo usuário) — `js/scale-rules.js`:**
- `syncAutoHolidaysWorkedForMonth` passa a **NÃO CRIAR** auto-vínculo para feriado
  cujo prazo de compensação (`getHolidayCompensationDueDate`) já passou de hoje —
  um vínculo automático "nascido Vencido" é apenas ruído e não é compensável.
  A guarda **só bloqueia CRIAÇÃO**; nunca remove vínculo já existente. Casos reais
  de trabalho em feriado vencido continuam possíveis via **cadastro manual**
  (`addManualWorkedEmployee` não passa pela guarda).
- Consequência: recomputar meses antigos não materializa mais pendências vencidas.

**Salvaguarda de processo (PROJECT_RULES.md):** validação ao vivo em produção deve
ser **somente leitura**; não executar recompute/integração de escala que grave na
base de produção como parte de teste — usar fixtures/`scripts/verify-*`.

**Testes:** `npm test` 47/47, `npm run validate` 25/25;
`verify-feriados-retroativos.mjs` atualizado 25/25 (agora afirma que feriado
vencido não auto-vincula e que feriado dentro do prazo ainda auto-vincula);
novo `verify-auto-vinculo-vencido-guard.mjs` 4/4;
`verify-exclusao-feriado-definitiva` 15/15 e `verify-vinculo-tombstone` 16/16 sem regressão.

## 2026-08-06 (2) — Vínculo de feriado: exclusão DEFINITIVA (não volta pelo auto-vínculo) + Firebase aninhado

**Sintoma (usuário):** "Sexta-Feira Santa" reaparecia para CINTHIA JOSÉ MARIA
(Pengold) após "Excluir vínculo".

**Análise / causa raiz (confirmada nos dados de produção):**
1. **Auto-vínculo da escala.** `syncAutoHolidaysWorkedForMonth` (`scale-rules.js`),
   chamado por `runScaleIntegrations` em muitas ações/renders, **recria** o
   vínculo de todo funcionário ATIVO cujo código de escala no dia conta como
   "trabalhado" (código VAZIO conta como trabalhado — ver 2026-06-15) para cada
   feriado de calendário no dia. Cinthia (ativa, código vazio em 03/04/2026) era
   re-vinculada. `removeWorkedEmployeeFromHoliday` só filtrava o array, sem
   tombstone de sub-registro (limitação já documentada em 2026-06-24).
2. **União no merge.** `mergeWorkedEmployeeItems` une `workedEmployees` entre PCs,
   ressuscitando o vínculo a partir de outro PC/Firebase.
3. **Cascata no feriado.** Como o auto-vínculo também CRIA o feriado da empresa se
   existir feriado de calendário no dia, o próprio "Semana Santa" voltava.
4. **Infra (descoberto no diagnóstico):** os `holidayTombstones` (entrada anterior)
   estavam **vazios no localStorage** — sobrescritos por aba antiga em cache — e
   as sondagens de escrita no RTDB davam `permission_denied`. Para não depender de
   regra nova do Database (o deploy NÃO publica `database.rules.json`), os
   tombstones novos passaram a trafegar **aninhados** no nó `tombstones` já permitido.

**Correção:**
- `js/data.js` — novo `state.workedLinkTombstones` (chave `data|nome|employeeId`,
  escopo empresa). `removeWorkedEmployeeFromHoliday` grava o tombstone;
  `addManualWorkedEmployee` o limpa no revínculo explícito. `applyWorkedLinkTombstones`
  no `finalizeIncomingState` (cobre load e merge); união em `mergeRemoteIntoLocal`;
  preservado no `buildLeanPersistedState`. Exporta `isWorkedLinkTombstoned`/
  `applyWorkedLinkTombstones`.
- `js/scale-rules.js` — `syncAutoHolidaysWorkedForMonth` passa a **pular**
  (não recria) quando o feriado está tombado (`isHolidayTombstoned`) ou quando o
  vínculo daquele funcionário está tombado (`isWorkedLinkTombstoned`).
- `js/firebase-sync.js` — `holidayTombstones` e `workedLinkTombstones` trafegam
  **dentro** de `tombstones` (`__holidayTombstones`/`__workedLinkTombstones`),
  extraídos de volta na leitura; sem novo nó de topo (compatível com regras
  restritivas do RTDB). Fallback ao formato antigo top-level na leitura.
- `js/version.js` — APP_VERSION 20260806.02.

**Testes:** `npm test` 47/47, `npm run validate` 25/25,
`verify-exclusao-feriado-definitiva.mjs` 15/15 e novo
`verify-vinculo-tombstone.mjs` 16/16 (tombstone de vínculo, não-ressurreição via
merge e auto-vínculo, limpeza no revínculo e round-trip aninhado do Firebase).

## 2026-08-06 — Feriados: exclusão DEFINITIVA + limpeza de duplicados

**Objetivo:** permitir excluir permanentemente um feriado cadastrado (com TODOS
os vínculos), direto pela interface, sem depender do agente — e sem que ele volte
por sincronização (Firebase/outro PC), por seed 2026 ou pelo auto-sync do
calendário. Contexto: a aba Controle de Feriados acumulava duplicados (ex.: Natal
25/12/2025, Ano Novo 2026, Semana Santa, São Jorge 2/3, "Teste Tiradentes").

**Causa da persistência dos duplicados:** a exclusão existente era **soft-delete**
(`removeHoliday` → `isDeleted=true`), que **mantém** registro e `workedEmployees`.
Além disso, feriados de calendário e do seed 2026 podiam ressuscitar via merge do
Firebase e via `syncCompanyHolidaysFromCalendarEntry`.

**Solução — tombstone de feriado por CONTEÚDO (data|nome):**
- `js/data.js`
  - Novo `state.holidayTombstones = { escopo: { "data|nomeNormalizado": deletedAt } }`
    (escopo = empresa ou `"__calendar__"`). Diferente dos tombstones por id
    (funcionários/férias/ausências): feriados duplicados têm ids distintos, então
    a identidade do usuário é **data + nome**.
  - Helpers: `recordHolidayTombstone`, `isHolidayTombstoned`, `clearHolidayTombstone(s)`,
    `mergeHolidayTombstoneStores` (união por chave, mantém o `deletedAt` maior) e
    `applyHolidayTombstones` (remove os tombados de `companies[*].holidays` e de
    `calendarHolidays`). Aplicado em `finalizeIncomingState` (cobre load e merge).
  - `removeCompanyHolidayPermanently(id, {company})`: remove TODOS os registros de
    mesmo nome+data (elimina duplicatas) com seus vínculos e grava o tombstone.
  - `removeCalendarHolidayPermanently(id)`: idem para o calendário (escopo global).
  - Bloqueios de ressurreição: `syncCompanyHolidaysFromCalendarEntry` e os dois
    seeds (`applyHolidaySeed2026`, `seedComplianceHolidays2026`) passam a **pular**
    feriados tombados. Recriação explícita pelo usuário (`addHoliday`,
    `submitCalendarHolidayForm`) **limpa** o tombstone, permitindo recadastro.
  - Persistência: `createDefaultState`, `mergeRemoteIntoLocal` (união) e
    `buildLeanPersistedState` (preserva mesmo no cache enxuto) passam a carregar
    `holidayTombstones`.
- `js/firebase-sync.js` — serializa/lê `holidayTombstones` (propaga entre PCs).
- `js/feriados.js`
  - Botão **"Excluir feriado"** (definitivo) na 1ª linha de cada feriado no
    Histórico → `removeCompanyHolidayPermanently`, com confirmação forte de ação
    permanente. Botão "Excluir" do calendário (popup) e da lista de feriados
    cadastrados passam a usar a exclusão definitiva.
  - Confirmação `confirmDeleteHolidayPermanent` deixa explícito que é irreversível
    e afeta os N vínculos do feriado.

**Preservação:** o soft-delete antigo (`removeHoliday`/`restoreHoliday`) e todos os
demais dados continuam intactos. A exclusão definitiva só ocorre por ação explícita
do usuário na UI, com confirmação (alinhado à Regra de Ouro e à "Proteção de
lançamentos existentes").

**Testes:** `npm test` 47/47 e `npm run validate` 25/25 sem regressão;
`scripts/verify-exclusao-feriado-definitiva.mjs` 15/15 (exclusão + duplicatas +
vínculos, não-ressurreição via merge/seed/auto-sync do calendário, exclusão de
calendário, recriação limpando tombstone e união de tombstones no merge).

**Pendências:** deploy/commit aguardando autorização. Para o botão aparecer em
produção é preciso publicar (`npm run deploy`, que faz o bump de cache); os 6
duplicados serão removidos pelo próprio usuário com o novo botão.

## 2026-07-22 — Contador: máscara de horas HHH:MM (permite digitar 178:45)

**Problema:** no pop-up de lançamento (aba Informações para Contador), o campo
**Ad. Noturno** (e demais campos de hora) não permitia digitar valores com 3
dígitos de hora, como `178:45` (= 178h45min). Embora `normalizeHora` já aceitasse
até `200:00`, a **máscara de digitação `maskHora`** inseria o `:` cedo demais
(`178` virava `1:78`) e, a partir daí, os dígitos que passavam de 2 casas de
minutos eram **descartados** (`mm.slice(0,2)`), travando a entrada em `1:78`.

**Correção (`js/contador.js`):**
- `maskHora` reescrita: regra única "2 últimos dígitos = minutos, restante (até 3)
  = horas". Quando o usuário digita `:` manual e continua além dos 2 minutos, os
  dígitos **transbordam** para as horas em vez de serem perdidos. Ex.: digitar
  `17845` (ou `178:45`) resulta corretamente em `178:45`.
- Placeholder/hint do campo atualizados para o padrão **HHH:MM** com exemplo de 3
  dígitos (`17845 = 178:45`); `maxlength` do input ajustado de 6 → 7.
- Sem mudança de regra de negócio: limite máximo permanece `200:00`; `normalizeHora`
  e o submit não foram alterados. A correção beneficia igualmente o campo Hora Extra
  (mesma máscara compartilhada).

**Testes:** `npm test` (47/47) e `npm run validate` (25/25) OK; simulação de
digitação progressiva confirma `17845 → 178:45`, `1030 → 10:30`, `20000 → 200:00`,
`030 → 0:30`, `178:45h → 178:45`, com rejeição mantida para `200:01` e minutos > 59.

## 2026-07-03 — Exclusão limitada a 24h + trilha de auditoria + botão Inativar/Reativar

**Objetivo:** permitir excluir um funcionário apenas nas primeiras **24h após o
cadastro**. Passada essa janela, a exclusão fica **bloqueada para sempre**
(inclusive ao editar o cadastro) — resta apenas **Inativar** (status Inativo),
preservando o histórico do funcionário.

**Camada de dados (`js/data.js`):**
- Novo carimbo imutável **`createdAt`** em `upsertEmployee`: definido no primeiro
  cadastro e **preservado** em edições e re-imports (`existing?.createdAt || ...`).
  Persiste no localStorage/Firebase (employees serializados por inteiro) e trafega
  no merge newer-wins como os demais campos.
- Nova função **`canDeleteEmployee(employee)`** (exportada): `true` somente se
  `Date.now() - createdAt <= 24h`. Registros **legados sem `createdAt`** (cadastros
  anteriores a esta regra) retornam `false` — não excluíveis, apenas inativáveis
  (comportamento seguro por padrão, alinhado à Regra de Ouro de preservação).
- **`removeEmployee`** passou a validar `canDeleteEmployee` e **lançar erro** quando
  fora da janela — bloqueio na camada de dados, para nenhum caminho (UI/import)
  contornar. `removeEmployeeFromCompany` (usado pelo purge de mocks) segue direto,
  sem a trava, pois é limpeza interna.

**UI (`js/funcionarios.js`):**
- Na lista de cadastro, o botão **Excluir** só é renderizado quando
  `AppData.canDeleteEmployee(employee)` é verdadeiro. Fora da janela, aparece o
  rótulo desabilitado **"Inativar (Editar)"** com tooltip explicando a regra.
- Handler de exclusão envolto em `try/catch`: se `removeEmployee` lançar, exibe
  `alert` com a mensagem e não recarrega — defesa em profundidade.

**Melhoria 2 — Trilha de auditoria (`js/data.js`, `js/firebase-sync.js`, `js/funcionarios.js`):**
- Nova coleção global **`auditLog`** no estado: registra **quem** (e-mail do
  usuário logado via `window.AppAuth`), **qual ação** e **quando** — ações
  `cadastro`, `inativacao`, `reativacao` e `exclusao`. Helpers `recordAudit`,
  `getAuditLog({company,limit})`, `getEmployeeAuditLog(id,company)`. Teto de 3000
  eventos (nunca apaga seletivamente; só descarta os mais antigos ao estourar).
- Desempate de ordem por contador monotônico `seq` (eventos no mesmo ms).
- Persistência completa: `createDefaultState`, `finalizeIncomingState`,
  `buildLeanPersistedState` (auditoria preservada mesmo no cache enxuto) e
  sincronização Firebase (`stateToFirebase`/`firebaseToState`). Merge entre PCs
  por `mergeAuditLogs` (união por id, sem duplicar) em `mergeRemoteIntoLocal`.
- `upsertEmployee` registra `cadastro` no 1º cadastro e `inativacao`/`reativacao`
  quando o status muda; `removeEmployee` registra `exclusao` antes de remover.
  `options.silentAudit` desliga o registro (reservado a migrações).
- UI: botão **"Auditoria"** no rodapé da lista abre um modal (`openAuditPopup`)
  com Quando / Ação / Funcionário / Usuário, filtrado pela empresa da aba ativa.

**Melhoria 3 — Botão Inativar/Reativar na lista (`js/data.js`, `js/funcionarios.js`):**
- Nova função **`setEmployeeStatus(id, status, company)`**: altera **apenas** o
  status preservando todos os demais campos, carimba/limpa `deactivatedAt` (mesma
  regra do `upsertEmployee`) e registra auditoria. Retorna o funcionário; é
  idempotente (status igual não gera evento).
- Cada linha da lista passa a ter **Inativar** (quando Ativo) ou **Reativar**
  (quando Inativo), com confirmação. Substitui o antigo rótulo "Inativar (Editar)".

**Testes:** `npm test` (47/47) e `npm run validate` (25/25) verdes. Scripts
dedicados: `scripts/verify-exclusao-24h.mjs` (13/13) e
`scripts/verify-auditoria-status.mjs` (17/17) — cobrem carimbo/janela de 24h,
auditoria de cadastro/inativação/reativação/exclusão, `setEmployeeStatus`
(preservação de campos, `deactivatedAt`, idempotência) e ordenação/filtro do log.

**Versão:** 20260703.01.

## 2026-07-02 — Inativar funcionário na escala + ajustes de layout (VT impresso e assinatura da Escala)

**Objetivo:** melhorias específicas solicitadas, sem apagar dados nem alterar
regras de negócio.

**1. Funcionário inativo na Escala de Folga (vermelho no passado, oculto no futuro).**
- O campo **Status (Ativo/Inativo)** no pop-up de cadastro (`js/funcionarios.js`)
  e o filtro de relatórios (`isEmployeeActive` em Dashboard, Contador e
  Vale-transporte) **já existiam** — não foram recriados.
- Causa: `getFilteredEmployees` (`js/escala.js`) removia TODO funcionário inativo
  da escala, inclusive em meses passados.
- Correção (`js/escala.js`): funcionário inativo **não aparece em escala futura**;
  nos meses em que ainda fazia parte da empresa continua aparecendo, marcado com
  `_isInactive` e renderizado em **vermelho + tachado** (tela e impressão) para
  indicar que não faz mais parte da empresa. Nenhum dado é apagado; a inclusão é
  só de exibição (não afeta integrações nem relatórios).
- Estilos: `.scale-row-inactive` (`css/style.css`, tela) e
  `.scale-print-row-inactive` (`css/escala-print.css`, impressão).
- **Melhoria 1 — data de saída (`deactivatedAt`):** `upsertEmployee` (`js/data.js`)
  carimba a data no dia da transição Ativo→Inativo, preserva enquanto seguir
  inativo e limpa ao reativar. A Escala passa a exibir o inativo **apenas até o
  mês do `deactivatedAt`** (nunca em meses posteriores à saída). Registros legados
  sem data usam o mês corrente como limite. O campo persiste no localStorage e no
  Firebase (employees serializados por inteiro) e trafega no merge newer-wins.
- **Melhoria 2 — somente-leitura em meses passados:** linhas de inativo em meses
  anteriores ao corrente ficam com os `<select>` `disabled` (`js/escala.js`,
  classe `.scale-row-locked` em `css/style.css`), evitando edição acidental da
  escala de quem já saiu. O mês corrente (saída) segue editável.

**2. Recibo de VT impresso: descrição/observação abaixo dos campos não aparecia.**
- Causa raiz (confirmada por PDF headless do Chrome com o CSS real): no recibo de
  altura fixa da impressão, `.vt-receipt-body` usa `justify-content: flex-end`
  (conteúdo alinhado ao rodapé) e `.vt-declaration-box` tinha `min-height: 18mm`.
  Isso estourava o espaço disponível e, por estar alinhado ao rodapé, o
  `overflow: hidden` cortava o **TOPO** — as primeiras linhas da descrição
  (inclusive a observação "menos X dia de desconto do mês anterior").
- Correção (`css/print.css`, só em `@media print`, versão `20260702.02`): alinhar
  a declaração ao topo (`.vt-receipt-body { justify-content: flex-start }`) e
  deixar a caixa com a altura do próprio conteúdo (`.vt-declaration-box { flex:
  0 0 auto; min-height: 0; max-height: none }`). Layout de tela inalterado.
  Validado com PDF gerado a partir do CSS real (2 recibos, com e sem desconto):
  descrição completa e sem corte. (A 1ª tentativa — só `max-height: none` — foi
  insuficiente; o corte real vinha do `min-height` + alinhamento ao rodapé.)

**3. Recibo de VT: rótulo da assinatura passa a ser o nome do funcionário.**
- `js/vale-transporte.js`: `"Assinatura do funcionário"` → `${esc(receipt.employee.name)}`.

**4. Escala impressa: bloco de assinatura.**
- `js/escala.js`: removida a frase `"Responsável pela empresa"`
  (`.scale-print-sign-role`), mantendo apenas o nome do responsável.
- `css/escala-print.css`: `.scale-print-sign-name` ganhou `margin-top: 5mm` para
  descer o nome dentro do mesmo retângulo (nada fora do retângulo foi alterado).

**Arquivos:** `js/escala.js`, `js/vale-transporte.js`, `js/data.js`,
`js/funcionarios.js` (sem alteração — apenas confirmado), `css/print.css`,
`css/escala-print.css`, `css/style.css`.

**Testes:** `npm test` 47/47 e `npm run validate` (funcional + offline + dedup +
quota) sem falhas; `scripts/verify-inativo-escala.mjs` 12/12 (carimbo/preservação/
limpeza de `deactivatedAt` e regra de visibilidade da Escala).

**Deploy:** commit/push/deploy autorizados pelo usuário; bump de cache aplicado
via `npm run bump-cache` no fluxo de `npm run deploy`.

## 2026-06-24 — Tombstones (`deletedAt`): exclusões passam a se propagar entre PCs

**Objetivo:** fechar a limitação registrada na entrada abaixo — exclusões não se
propagavam (um registro apagado em um PC era "ressuscitado" pelo merge a partir de
outro PC que ainda o tinha).

**Causa raiz:** os merges por id (`mergeEmployeesById`, `mergeRecordsById`,
`mergeLancamentosMaps`) e por chave (`mergeTimestampedMap`) fazem UNIÃO. Sem um
marcador de exclusão, um registro removido de um lado sempre reaparecia do outro.

**Correção — registro de exclusões (tombstones) por versão:**
- `js/data.js`
  - Novo `state.tombstones[colecao][empresa][id] = deletedAt` (ms). O registro
    real continua sendo REMOVIDO do array (comportamento atual preservado — sem
    tocar nas telas de leitura); o tombstone só impede a ressurreição no merge.
  - Helpers `ensureTombstoneStore`, `recordTombstone`, `mergeTombstoneStores`
    (união por id mantendo o `deletedAt` MAIOR) e `applyTombstonesToState`.
  - Resolução por versão: a EXCLUSÃO vence quando `deletedAt >= updatedAt` do
    registro sobrevivente; a EDIÇÃO/RECRIAÇÃO posterior vence quando
    `updatedAt > deletedAt` (e o tombstone obsoleto é então descartado).
  - `mergeRemoteIntoLocal` une os tombstones dos dois lados; `finalizeIncomingState`
    aplica (remove excluídos / poda obsoletos) — cobre merge e load.
  - Coleções por id cobertas: **funcionários, férias e ausências**. Excluir um
    funcionário tomba EM CASCATA suas férias e ausências (evita órfãos).
  - **Feriados** já usavam soft-delete (`isDeleted`); agora `removeHoliday`/
    `restoreHoliday` carimbam `updatedAt` para que a exclusão/restauração VENÇA o
    newer-wins de `mergeHolidayLists` e propague.
  - Camada de persistência "lean" passa a preservar `tombstones` (minúsculos e
    críticos para o merge).
- `js/firebase-sync.js` — serializa/lê o nó `tombstones`.

**Compatibilidade:** estados legados sem `tombstones` seguem normalmente (união
sem remoções). RTDB descarta objetos vazios → leitura tolera `tombstones`
ausente (`|| {}`).

**Limitação remanescente (boundary documentado):** remoção de SUB-registros que
seguem por união — vínculos de feriado (`workedEmployees`) e células de mapa
(escala manual / VT zerada) — ainda não tem tombstone próprio. São edições de
sub-item (parcialmente mitigadas pelos filtros de funcionário ativo) e ficam como
próxima frente, se necessário.

**Testes:** `npm test` 47/47 e `npm run validate` sem erros;
`scripts/verify-tombstones-sync.mjs` 14/14 (exclusão de funcionário/férias/ausência,
"edição depois da exclusão prevalece", união pelo `deletedAt` mais recente,
soft-delete de feriado, cascata funcional e regressão sem tombstones);
`verify-sync-newer-wins.mjs` 13/13 e `verify-contador-sync.mjs` 5/5 (sem regressão).

## 2026-06-24 — Sincronização instantânea (newer-wins) estendida a TODOS os módulos

**Objetivo:** garantir que qualquer edição feita em um PC reflita automaticamente
nos demais, em todos os módulos — não só no Contador.

**Causa raiz (a mesma do item abaixo, generalizada):** todos os merges da
sincronização (`mergeEmployeesById`, `mergeRecordsById`, `mergeRecordMapsPreferLocal`,
`mergeHolidayLists`) preferiam o LOCAL incondicionalmente. No listener em tempo
real, o PC que já tinha o registro descartava a edição recém-feita em outro PC.

**Correção — resolução de conflito por versão (`updatedAt`, newer-wins):**
- `js/data.js`
  - Helpers genéricos `pickNewerRecord` e `mergeTimestampedMap` (mapa chave→valor
    com metadados de versão paralelos `*Meta`).
  - Registros com `id` agora vencem por `updatedAt`: **funcionários**
    (`mergeEmployeesById`), **férias/ausências** (`mergeRecordsById`),
    **lançamentos** (`mergeLancamentosMaps`) e **feriados** (`mergeHolidayLists`,
    apenas nos campos-base nome/data; os vínculos `workedEmployees` continuam por
    UNIÃO+preservação, mantendo CO/compensações de PCs diferentes).
  - Mapas chave→valor com meta paralela e newer-wins por chave:
    **escala manual** (`manualScaleMeta` no bloco da empresa) e
    **Vale-transporte** (`deductionDaysMeta`/`discountValuesMeta` em `valeTransporte`).
  - Carimbo de `updatedAt`/meta somente nas ESCRITAS DO USUÁRIO (upsertEmployee,
    addVacation/updateVacation, addAbsence/updateAbsence, addHoliday/updateHoliday,
    setManualScale, setVtDeduction, saveDiscountValue). Normalização/migração de
    carga **não** recarimba — senão o local pareceria sempre "mais novo".
  - `createCompanyData`/`normalizeCompanyBlock` inicializam `manualScaleMeta`;
    `ensureValeTransporteState`/`normalizeValeTransporteBlock` preservam os metas
    de VT no finalize/persistência.
- `js/firebase-sync.js` — novo nó `escalasMeta` (serializa/lê `manualScaleMeta`);
  os metas de VT trafegam dentro de `valeTransporte` (salvo inteiro).

**Compatibilidade:** em empate ou registros legados (sem `updatedAt`/meta), o
LOCAL é mantido — comportamento idêntico ao anterior. A 1ª edição feita após o
deploy já carimba a versão e passa a propagar corretamente, mesmo sobre dados
antigos sem carimbo.

**Limitação conhecida (pendência):** EXCLUSÕES ainda não se propagam entre PCs
(não há tombstone); um registro apagado em um PC pode ser "ressuscitado" pelo
merge a partir de outro PC que ainda o tenha. Vale para todos os módulos e já
existia antes. Próxima frente: tombstones por `deletedAt`.

**Testes:** `npm test` 47/47 e `npm run validate` (183+15+44+25) sem erros;
`scripts/verify-sync-newer-wins.mjs` 13/13 (funcionários, ausências, férias,
feriados+união, contador, escala manual e VT, incluindo casos legado e
"local mais novo não é sobrescrito") e `verify-contador-sync.mjs` 5/5.

## 2026-06-24 — Sincronização em tempo real: lançamentos do Contador não refletiam em outros PCs

**Problema (CRÍTICO):** lançamento de Ad. Noturno feito em um PC não aparecia em
outro PC com o sistema aberto (nem após reload), quebrando a atualização
instantânea esperada entre computadores.

**Causa raiz:** `mergeLancamentosMaps` (em `js/data.js`), usada por
`mergeRemoteIntoLocal`, preenchia o mapa por `employeeId` primeiro com o remoto e
**depois sobrescrevia incondicionalmente com o local** ("prefere local"). No
listener em tempo real do Firebase (`applyRemoteState(..., fromRemote=true)`), o
PC que já tinha um lançamento antigo do funcionário **descartava** a edição
recém-feita no outro PC. Esse "prefere local" é correto no bootstrap, mas errado
para alterações remotas que acabaram de acontecer.

**Correção (mínima, sem regressão):** resolução de conflito por versão
(*newer-wins*), no mesmo padrão já usado em `companyInfo.updatedAt`.
- `js/contador.js` — `saveLancamento` carimba `lancamento.updatedAt = Date.now()`
  a cada gravação/edição.
- `js/data.js` — `mergeLancamentosMaps` mantém o lançamento com `updatedAt` mais
  recente. Em empate ou registros legados sem `updatedAt`, mantém o local
  (comportamento anterior preservado). O `updatedAt` trafega íntegro no
  round-trip do Firebase (`stateToFirebase`/`firebaseToState` copiam o objeto).

**Testes:** `npm test` 47/47 e `npm run validate` (183 + 15 + 44 + 25) sem erros;
nova verificação focada `scripts/verify-contador-sync.mjs` (5/5) cobre:
remoto mais novo prevalece, local mais novo não é sobrescrito e legado sem
`updatedAt` sem regressão.

**Pendência / recomendação:** o mesmo padrão "prefere local" existe em
`mergeRecordsById` (ausências/férias) e `mergeEmployeesById` (funcionários);
edições simultâneas desses registros em PCs diferentes podem ter o mesmo atraso.
Recomenda-se estender o carimbo `updatedAt` + *newer-wins* a esses merges em
frente futura. (Exclusões ainda dependem de soft-delete/tombstone para propagar.)

## 2026-06-24 — Contador: horas até 200:00, máscara, total no Resumo e regra de proteção

Frente de trabalho na aba **Informações Contador** (commits `3d65563` +
carimbo `ebf0089`; build `2026-06-24`, cache exibida `20260618.02`).

**1. Campos de horas aceitam de 00:00 até 200:00.**
- `js/contador.js` — Hora Extra e Ad. Noturno deixam de usar `<input type="time">`
  (que limitava a 23:59) e passam a digitação livre `HH:MM`. Nova `normalizeHora`
  valida/normaliza (00:00–200:00; rejeita `200:01`, minutos > 59 e texto inválido).
  Validação no submit do pop-up: valor inválido exibe aviso e não salva.

**2. Máscara automática do ":" ao digitar (`maskHora`).**
- `js/contador.js` — os 2 últimos dígitos viram minutos e o restante (até 3) vira
  horas: `1030` → `10:30`, `20000` → `200:00`, `030` → `0:30`. Se o usuário digitar
  o `:`, a posição é respeitada. Normalização final no `blur`. Inputs marcados com
  `.hora-input`; dica de uso no campo.

**3. Totalizador no rodapé do Resumo (tela e impressão/PDF).**
- `js/contador.js` — `computeTotals` + `horaToMinutes`/`minutesToHora`: `<tfoot>`
  com linha **Total** somando cada coluna (horas em `HH:MM`, sem teto na soma;
  valores em R$), sobre os funcionários exibidos.
- `css/style.css` — `.resumo-total-row`/`.resumo-total-cell` (total sticky no
  rodapé, na tela) e `.resumo-print-total` (rodapé fixo na impressão).

**4. Regra fixa: proteção de lançamentos existentes.**
- `PROJECT_RULES.md` — nenhuma melhoria/refatoração/migração pode apagar, excluir
  ou alterar lançamento já efetuado; mudanças de formato valem só para novos
  lançamentos/edições do usuário; exceção única é a ação explícita do usuário na
  UI (editar/excluir com confirmação). Valores antigos seguem válidos e somam ok.

**Testes:** `npm test` 47/47; `npm run validate` (funcional 183, offline 15,
dedup 44, quota 25) sem erros; testes unitários de `normalizeHora`, `maskHora` e
soma de horas OK. Push para `main` e deploy em produção
(`chez-pitu-rh.web.app`) autorizados e concluídos.

## 2026-06-19 — Logo das empresas via Firebase Storage (permanente)

Frente de trabalho (versão `20260618.02`, commits `da18e28` + carimbo `fb5afae`).
Mudança de origem do logo das empresas: de RTDB (`sistemaRH/empresas`) para
**Firebase Storage** (`logos/{CNPJ}/<arquivo>`), tornando-o **permanente** e
visível em todos os módulos que já leem `companyInfo.logoDataUrl`.

**1. Resolução do logo no Storage por CNPJ.**
- `js/firebase-sync.js` — novo `resolveLogoUrlByCnpj(cnpj, company)`: lista a
  pasta `logos/{CNPJ}/` (somente dígitos) e retorna a URL de download da 1ª
  imagem (`png/jpg/jpeg/webp`), independente do nome do arquivo. Trata
  `storage/unauthorized` emitindo no console a regra de leitura necessária.
  Retorna `""` quando não encontra / sem permissão / SDK ausente. Exportado na API.

**2. Importação automática e persistência no boot.**
- `js/app.js` — `importCompanyLogos()` no boot: para cada empresa sem logo, busca
  no Storage por CNPJ e **persiste** via `AppData.updateCompanyLogo` (grava no
  RTDB). Idempotente — empresas que já têm logo são ignoradas.

**3. Escala usa Storage e persiste o logo.**
- `js/escala.js` — `ensureLogoForActiveCompany` reescrito: em vez de só espelhar
  em memória, agora busca via `resolveLogoUrlByCnpj` e persiste com
  `updateCompanyLogo`. Novo `waitForImages()` aguarda a logo (URL externa do
  Storage) carregar antes do `window.print()` (timeout de segurança de 2s).

**4. Vale-transporte aguarda a logo antes de imprimir.**
- `js/vale-transporte.js` — antes de `window.print()`, espera as imagens da área
  de impressão carregarem (timeout 2s) para não imprimir sem o logo.

**5. SDK de Storage no index.html.**
- `index.html` — inclui `firebase-storage-compat.js`; `?v=` atualizado para
  `20260618.02`.

**Pré-requisito de infra:** regra de leitura publicada no Firebase Storage
(`match /logos/{cnpj}/{arquivo=**} { allow read: if request.auth != null; }`),
senão a resolução cai em `storage/unauthorized`.

**Testes:** `npm test` 47/47, `npm run validate` 25/25. Validado no preview pelo
usuário (logos das duas empresas, impressão Escala + Vale-transporte). Deploy em
produção (`chez-pitu-rh.web.app`) e push para `main` autorizados e concluídos.

## 2026-06-17 — Impressão da Escala em 1 página, logo por CNPJ, vínculo manual e infra de continuidade

Frente de trabalho com quatro entregas (versão `20260617.02`):

**1. Impressão da Escala em 1 única página A4 paisagem (auto-fit).**
- `js/escala.js` — nova `applyPrintFitScale`: mede a altura real do conteúdo no
  momento da impressão e aplica `transform: scale()` somente em `@media print`;
  o container é travado em 210mm. Garante 1 folha sem cortar funcionários, em
  qualquer tamanho de quadro (quadros pequenos ficam em escala 1.0).
- `css/escala-print.css` / `css/print.css` — `@media print` da escala passou de
  fluxo multipágina para página única (container 210mm / `overflow: hidden`).

**2. Correção da coluna "Funcionários" larga demais / grade deslocada (causa raiz).**
- A **faixa repetida** (`scale-print-repeat-band`, `<th colspan>` como 1ª linha do
  `<thead>`) quebrava o `table-layout: fixed`: em layout fixo as larguras vêm da 1ª
  linha, e uma célula com `colspan` não define largura por coluna, jogando a tabela
  para o modo conteúdo (coluna de nomes ~554px, dias ~18px). A faixa só servia para
  repetir cabeçalho em multipágina — obsoleta com 1 página. **Removida**
  (`js/escala.js`). Resultado: razão nome/dia caiu de ~30× para 2,2–3,0; grade
  preenche 100%. Coluna de nomes estreitada (38→26 / 34→23 / 30→20 mm por densidade)
  e nome em 1 linha com reticências (`text-overflow: ellipsis`).

**3. Logo da empresa por CNPJ na impressão.**
- `js/escala.js` — `ensureLogoForActiveCompany`: o logo (`companyInfo.logoDataUrl`,
  mesmo mecanismo do Cadastro/VT) some quando o cache local degrada por cota; agora
  é buscado direto no Firebase (`sistemaRH/empresas`), casando por CNPJ normalizado
  (com/sem máscara), antes da prévia/impressão, e espelhado em memória (sem
  persistir). Ausente: `console.warn`, sem placeholder gigante.

**4. Vínculo manual de feriados retroativos (revelar vínculo existente).**
- `js/data.js`, `js/feriados.js`, `js/dashboard.js` — ao bloquear duplicidade, o
  sistema passa a revelar o vínculo existente (feriado/data/status/origem/
  compensação) com diálogo "Ver vínculo existente"; vínculo manual confirmado
  aparece no Histórico e no modal CO (`historyOverride`).

**5. Infraestrutura de continuidade de sessão.**
- `.claude/project-state.md`, `.claude/session-recovery.md` e comandos
  `.claude/commands/{recuperar-projeto,atualizar-estado,retomar-contexto}.md`.

Testes: `npm test` 47/47 · `npm run validate` OK · homologação de impressão 55/55,
vínculo 31/31, feriados retroativos 24/24 (scripts `scripts/verify-*.mjs`,
homologação não versionada).

## 2026-06-16 — Migração de hospedagem: Netlify → Firebase Hosting

Decisão:
O site passou a ser publicado **diretamente no Firebase Hosting** (projeto
`chez-pitu-rh`, o mesmo já usado para Auth e Realtime Database). Não usamos mais
Netlify. Produção responde em `chez-pitu-rh.web.app` e `chez-pitu-rh.firebaseapp.com`.

Alterações:
- `js/data.js` — `detectEnvironment()` agora marca PRODUÇÃO para hosts
  `*.web.app` / `*.firebaseapp.com` (antes era `*.netlify.app`). O fallback para
  qualquer host não-local já era PRODUÇÃO, então não há regressão de comportamento.
- `package.json` — scripts `deploy*` passam a usar `firebase` (`firebase deploy
  --only hosting`, `hosting:channel:deploy preview`, `--non-interactive` no CI).
  devDependency `netlify-cli` → `firebase-tools`.
- `firebase.json` (NOVO) — hosting com `public: "."`, rewrite SPA → `/index.html`
  e os mesmos headers de segurança/cache do antigo `netlify.toml`. Deploy é
  `--only hosting`; regras do Database (`database.rules.json`) NÃO são enviadas
  por este fluxo (evita sobrescrever regras de produção sem intenção).
- `.firebaserc` (NOVO) — projeto default `chez-pitu-rh`.
- `.gitignore` — ignora `.firebase/` e `firebase-debug.log`.
- Docs atualizados: `CLAUDE.md` (Deploy), `DEPLOY.md` (reescrito p/ Firebase),
  `PROJECT_STATUS.md`, `MANUAL_USUARIO.md` (acesso → chez-pitu-rh.web.app).
- Mantidos como OBSOLETO (banner no topo, não usar): `netlify.toml`,
  `CONFIGURAR-NETLIFY-SITE-EXISTENTE.md`, `scripts/deploy.ps1`.

Pendência: push/deploy aguardando autorização. Após `npm install` (troca de
dependência) e `firebase login`, publicar com `npm run deploy`.

## 2026-06-15 — Feriados retroativos (anteriores ao Corpus Christi)

Problema:
Não era possível cadastrar/vincular feriados anteriores ao Corpus Christi
(ex.: Ano Novo, Carnaval). Ao tentar vincular um funcionário (ex.: André Justo a
"São Jorge 2/3" em 23/04), o sistema acusava "funcionário já está vinculado a
este feriado", mesmo num feriado recém-criado.

Causa raiz:
- `syncAutoHolidaysWorkedForMonth` (js/scale-rules.js) auto-vincula todo
  funcionário ativo a qualquer feriado num dia cujo código de escala conte como
  "trabalhado". Dia SEM código retorna "" em `getScaleCode`, e
  `isWorkedScaleCode("")` = true → dia vazio conta como trabalhado. Ao recomputar
  a escala de abril, André (que trabalhou 23/04) era auto-vinculado a qualquer
  feriado criado nessa data, antes do vínculo manual.
- `addManualWorkedEmployee` (js/data.js) bloqueava qualquer employeeId já
  presente em workedEmployees, inclusive os vínculos automáticos.
- Risco já documentado (Fase 3B): meses sem escala (jan/fev/mar) podiam
  auto-vincular TODOS os funcionários, pois dia vazio = trabalhado.

Correção (decisões confirmadas com o usuário):
1. addManualWorkedEmployee — UPSERT seguro (js/data.js): para vínculo existente
   Pendente/Vencido (tipicamente automático), em vez de erro, confirma e converte
   para origem "Manual" (autoCreated=false), preservando status/datas. Nada é
   apagado nem duplicado. Agendado/Compensado continuam bloqueados (preserva
   compensação). Retorna `{ ok, converted, message }`.
2. Trava de auto-vínculo por mês (js/scale-rules.js): novo `monthHasScaleData` —
   `syncAutoHolidaysWorkedForMonth` só roda em meses com escala REAL preenchida
   (manualScale com código, ou férias/ausência no mês). Meses retroativos sem
   escala (jan/fev/mar) não auto-vinculam ninguém. Abril/maio/junho (com folgas/
   códigos) seguem funcionando, inclusive feriado trabalhado de dia vazio.
3. Seed retroativo (js/data.js): HOLIDAY_SEED_2026 ganhou Ano Novo (2026-01-01) e
   Quarta-feira de Cinzas (2026-02-18); flag bumpada v2 → v3. Idempotente por
   conteúdo, escopo "ambas", workedEmployees vazio (ninguém auto-vinculado).
   Sexta-feira Santa/Tiradentes/São Jorge já existiam — não duplicados.
4. Modais de vínculo (js/feriados.js) exibem result.message (informa conversão).

Arquivos:
- js/data.js (addManualWorkedEmployee upsert; HOLIDAY_SEED_2026 +2 itens, flag v3)
- js/scale-rules.js (monthHasScaleData + guard + export)
- js/feriados.js (toast usa result.message nos dois modais)
- js/version.js + index.html (cache v=20260615.01)
- scripts/test-holiday-deduplication.mjs (isola teste Ano Novo do seed)
- scripts/verify-feriados-retroativos.mjs (NOVO — homologação, não versionar)

Testes:
- npm test → 47/47
- npm run validate → funcional 183/183, offline 15/15, dedup 44/44, quota 25/25
- verify-feriados-retroativos.mjs → 24/24 (seed, trava por mês, conversão
  automático→Manual sem duplicar, bloqueio preserva Agendado/Compensado)

Pendência: commit/push/deploy aguardando autorização (regra CLAUDE.md). Carnaval
(16-17/02) e Dia do Trabalho (01/05) NÃO entraram no seed (não selecionados) —
podem ser adicionados depois ao HOLIDAY_SEED_2026 ou cadastrados manualmente.

## 2026-06-10 — Fase 3C: Vínculo manual funcionário × feriado + Controle de versão visível

### Parte 1 — Botão global "+ Vincular funcionário a feriado"

Problema:
A vinculação manual implementada antes só existia dentro de linhas da tabela
(botão "+ Funcionário" por linha) e no popup. Quando o filtro não retornava
resultados (ex.: "Tiradentes" → "Nenhum resultado"), não havia linha e o botão
sumia. Acrescido de cache `?v=` não incrementado, a funcionalidade não chegava
à interface real.

Solução definitiva (js/feriados.js):
- Botão GLOBAL `#openLinkEmployeeHoliday` no topo do Controle de Feriados, ao
  lado de "+ Cadastrar feriado". Sempre visível, mesmo com tabela vazia/filtrada.
- `showLinkEmployeeToHolidayModal()`: modal com Feriado (cadastrados da empresa
  ativa) + Funcionário (ativos da empresa ativa) + Data trabalhada (auto pelo
  feriado, travada) + labels Pendente/Manual + Salvar vínculo.
- `addManualWorkedEmployee()` (js/data.js): grava `{ employeeId, status:
  "Pendente", origin: "Manual", compensationDate: "" }`. Bloqueia duplicidade
  por employeeId (Pendente/Agendado/Compensado → aviso, não cria).
- Vincula apenas o funcionário selecionado; nunca todos. employeeId como chave.

### Parte 2 — Controle de versão visível

- `js/version.js`: FONTE ÚNICA `APP_VERSION` (formato AAAAMMDD.RR). Único ponto
  a editar; expõe `window.APP_BUILD_INFO`.
- `AppData.getSystemVersion()` (js/data.js): `{ version, environment, buildDate,
  branch, commit }`. `detectEnvironment()`: file://localhost → LOCAL;
  *.netlify.app → PRODUÇÃO.
- Badge `#appVersionBadge` no cabeçalho (index.html), ao lado de "Sincronizado":
  exibe `v2026.06.10.02 | LOCAL|PRODUÇÃO`. Clique abre modal de auditoria
  (`setupVersionBadge`/`showVersionModal` em js/app.js).
- `scripts/bump-cache.js` reescrito: lê `APP_VERSION` e propaga para todos os
  `?v=` do index.html; carimba branch/commit/data reais do git. Cache e versão
  exibida ficam sempre idênticos.

Arquivos:
- js/feriados.js (botão global + modal + listener)
- js/data.js (addManualWorkedEmployee, getSystemVersion, detectEnvironment, exports)
- js/app.js (badge + modal de versão)
- js/version.js (NOVO — fonte única da versão)
- index.html (script version.js + badge + bump ?v=20260610.02)
- css/style.css (.feriados-toolbar-actions, .app-version-badge, .version-info-table)
- scripts/bump-cache.js (derivado de APP_VERSION + git stamp)
- scripts/verify-vinculo-manual.mjs (NOVO — homologação temporária, não versionar)

Versão de cache: 20260610.02 (exibida v2026.06.10.02).

Testes:
- npm test → 47/47
- npm run validate → 267 checks, 0 falhas
- verify-vinculo-manual.mjs → 24/24 (criação Pendente/Manual, bloqueio de
  duplicidade, visibilidade no modal CO p/ vinculados e ocultação p/ não
  vinculados, getSystemVersion)

Pendência: commit/push/deploy aguardando autorização (regra CLAUDE.md). A
validação em produção (aba anônima em rh-chezpitu.netlify.app) só é possível
após deploy.

## 2026-06-10 — Fase 3B: Feriados de abril/2026 ausentes para vinculação de CO (CORRIGIDO)

Problema:
Semana Santa (03/04/2026), Tiradentes (21/04/2026) e São Jorge (23/04/2026)
não apareciam no modal de vinculação de CO da Escala de Folga.

Causa raiz:
Esses feriados nunca foram cadastrados na base (nem em `state.calendarHolidays`
nem em `companies[*].holidays`). O modal CO só exibe feriados em que o
funcionário tem vínculo (`workedEmployees`), e o vínculo só pode existir se o
feriado existir. Não havia filtro indevido nem marcação incorreta de
compensado: os registros simplesmente não existiam.

Correção (js/data.js):
- Seed único `applyHolidaySeed2026IfNeeded()` (flag `chezPituHolidaySeed2026.v1`):
  cria os 3 feriados no calendário global (`cal-seed-2026-*`, escopo "ambas") e
  em cada empresa (`feriado-seed-2026-*`) com `workedEmployees` VAZIO — nenhum
  vínculo automático, nenhuma pendência em massa. O usuário seleciona
  manualmente no Controle de Feriados quem trabalhou; só então o feriado
  aparece no modal CO daquele funcionário.
- Idempotente por conteúdo: variantes de nome ("Sexta-feira Santa" ≈ "Semana
  Santa") em 2026 não são duplicadas; registros existentes (inclusive
  soft-deletados) nunca são alterados nem ressuscitados.
- `mergeRemoteIntoLocal`: seeds locais do calendário sobrevivem ao merge com o
  Firebase (antes, remoto não-vazio descartava o calendário local inteiro e a
  flag impediria novo seed — feriados sumiriam para sempre).
- Auditoria somente leitura `AppData.auditHolidayConsistency()`: detecta
  vínculos invisíveis para CO, status divergente, vínculos órfãos,
  "Compensado" sem data, duplicidades ativas, datas divergentes do calendário
  e feriados sem vínculo.

Arquivos:
- js/data.js (+seed, +merge de calendário, +auditoria, exports)
- index.html (bump de cache v=20260610)
- scripts/test-seed-2026.mjs (15 testes — temporário, não versionar)

Testes:
- npm test → 47/47
- npm run validate → 267 checks, 0 falhas (funcional + offline + dedup + quota)
- seed 2026 → 15/15
- auditoria (sintético) → 9/9
- fluxo CO ponta a ponta → seed não cria vínculo; após seleção manual os 3
  feriados aparecem Pendentes no modal CO

Risco conhecido (comportamento pré-existente, NÃO alterado):
`syncAutoHolidaysWorkedForMonth` cria vínculos automáticos ("Automático pela
escala") para quem tem código "trabalhado" na escala quando o mês do feriado é
recomputado (ex.: abrir a Escala em abril/2026). Código vazio conta como
trabalhado — conferir a escala de abril antes de navegar até o mês.

Status: ✅ CORRIGIDO E TESTADO. Sem commit/deploy (aguarda autorização).

## 2026-06 — QuotaExceededError no localStorage (CORRIGIDO)

Problema:
Em produção, `setItem` da chave `chezPituPeopleSystem.v1` estourava a cota
(`QuotaExceededError`) em `js/data.js` → `setRemoteState()` (e `saveState()`),
quebrando a sincronização.

Causa raiz:
Gravava-se o estado inteiro (empresas, funcionários, feriados, escalas, ausências,
históricos/backups e logos base64) sem try/catch. Maiores vilões: backups
(`companyInfoHistory`) e logos base64. Em `saveState`, o `setItem` vinha antes do
`FirebaseSync.save`; ao lançar, o Firebase nem era chamado.

Correção:
Persistência em camadas (`persistStateToLocal`) que nunca lança:
- full → slim (sem logos/backups/soft-deletados/alertas) → lean (só sessão/empresa/
  filtros/preferências/versão de cache) → desligado (mantém Firebase).
`saveState` chama o Firebase sempre. Migração segura: `loadState` tolera payloads
full/slim/lean; reload reconstrói empresas e o merge com Firebase restaura o operacional.
try/catch em todos os setItem. Diagnóstico: `AppData.measureStorageUsage()`.

Arquivos:
- js/data.js, js/funcionarios.js, package.json
- scripts/test-storage-quota.mjs (25), CORRECAO_QUOTA_LOCALSTORAGE.md

Testes:
- npm test → 47/47
- npm run validate → funcional 183/183, offline 15/15, dedup 44/44, quota 25/25

Status: ✅ CORRIGIDO E TESTADO. Sem commit/deploy (aguarda autorização).

## 2026-06 — Fase 3A-2: Feriados Duplicados (CORRIGIDO)

Problema:
Mesmo feriado (data + nome) aparecia DUAS VEZES no histórico. Exemplo:
Funcionária CAMILA (Pengold) — Corpus Christi (04/06/2026):
  - Registro 1: Agendado com compensação 12/06/2026
  - Registro 2: Pendente sem compensação

Regra violada: Um feriado trabalhado por um funcionário deve aparecer 1x (ou 0x).

Causa raiz:
Função syncAutoHolidaysWorkedForMonth() em js/scale-rules.js:
  1. Verificava se "O FUNCIONÁRIO tem algum feriado no dia" (não este feriado específico)
  2. Processava apenas o PRIMEIRO feriado do dia (ignorava múltiplos)
  3. Se existia um registro Agendado com CO, criava outro Pendente (duplicata)

Correção implementada:
1. Loop por CADA feriado no dia (suporta múltiplos feriados mesma data)
2. Verificação per-feriado: se ESTE FUNCIONÁRIO já existe NESTE FERIADO → skip
3. Deduplicação automática (findOrMergeDuplicateHolidays):
   - Consolida workedEmployees únicos por employeeId
   - Mantém registro mais completo (Agendado > Pendente)
   - Soft delete no duplicado (preserva dados)
4. Deduplicação global (deduplicateAllHolidays):
   - Processa todas as empresas
   - Script de migração idempotente

Arquivos alterados:
- js/scale-rules.js (+71/-71) — Loop múltiplos, verificação per-feriado
- js/data.js (+183) — findOrMergeDuplicateHolidays, deduplicateAllHolidays
- package.json (+3) — Novo script test:dedup

Novos arquivos:
- scripts/test-holiday-deduplication.mjs (300L) — 9 testes deduplicação
- scripts/migrate-deduplicate-holidays.mjs (160L) — Migração segura, idempotente
- CORRECAO_FERIADOS_DUPLICADOS.md (400L) — Documentação técnica

Testes:
- npm test → 47/47 (unitários — sem regressão)
- npm run validate → 183/183 (funcional) + 15/15 (offline) + 9/9 (dedup) = 207/207 ✓
- Total: 254/254 testes APROVADOS

Caso Camila validado:
✓ Corpus Christi 04/06/2026 não aparece duas vezes
✓ Mantém status Agendado (não Pendente)
✓ Preserva compensação 12/06/2026
✓ Consolidado em 1 único registro

Regras de consolidação:
- Chave de unicidade: employeeId + data feriado + nome normalizado
- Preferência: Agendado (com compensationDate) > Pendente
- Soft delete no duplicado (isDeleted=true, deletedAt=todayISO)
- Sem perda de dados

Status: ✅ CORRIGIDO E TESTADO. Pronto para produção.

---

## 2026-06 — "Natal 2025" aparecia só no modal CO (fonte divergente do Histórico)

Problema:
O feriado "Natal (25/12/2025) — Vencido" não aparecia no Controle de Feriados, mas
aparecia no dropdown do modal CO ao vincular CO na Escala.

Origem do registro:
Não era fonte legada/calendarHolidays/seed/cache. Era o mesmo data.holidays usado pelo
Controle de Feriados: um feriado "Natal" 2025-12-25 com workedEmployees do funcionário,
porém com data trabalhada ANTERIOR à admissão do funcionário.

Causa raiz:
O Controle de Feriados (feriados.js, buildLines) filtrava vínculos com
holiday.date < emp.admissionDate, escondendo o registro. A função do modal CO
(getAvailableCoHolidayOptions) não tinha essa guarda — ela existia no caminho antigo
(isWorkedHolidayPendingInFeriadosControl) e se perdeu na unificação anterior das funções
de CO. Resultado: o feriado aparecia só no dropdown da Escala.

Correção:
Predicado único de visibilidade do Histórico em js/data.js —
isWorkedEntryVisibleInHistory(holiday, item, data): false se soft-deleted, sem employeeId,
ou holiday.date < admissionDate. Usado nos dois lugares.

Regras:
- Dropdown CO = subconjunto estrito do Histórico oficial válido.
- Se o Controle de Feriados não exibe, o modal CO também não exibe.
- Mesma base (data.holidays da empresa ativa) + mesma função de validade nos dois pontos.
- Nada recriado/apagado: o registro permanece em data.holidays, apenas deixa de ser oferecido.

Arquivos:
- js/data.js (isWorkedEntryVisibleInHistory + uso em getAvailableCoHolidayOptions + export)
- js/feriados.js (buildLines usa AppData.isWorkedEntryVisibleInHistory)
- scripts/test-holiday-deduplication.mjs (testNatal2025NotVisibleBeforeAdmission + subconjunto)

Testes:
- npm test → 47/47
- npm run validate → funcional 183/183, offline 15/15, dedup/CO 44/44

## 2026-06 — Dropdown do modal CO (Escala) mostrava feriados indisponíveis

Problema:
Ao abrir o modal CO pela Escala de Folga, o dropdown listava feriados já
compensados, agendados, com data de compensação prevista ou já com CO lançado
na escala (inclusive futuro). O Controle de Feriados (histórico) já estava correto.

Causa raiz:
Havia dois caminhos divergentes alimentando opções de CO — getAvailableHolidaysForCo
(usado pelo dropdown) e getPendingCoHolidaysForEmployee (auto-vínculo). A checagem era
por registro isolado, não por chave lógica. Quando o mesmo feriado existia em registros
distintos (ex.: um Agendado com CO + um Pendente da escala, ids diferentes), o índice de
CO mapeava só o id do Agendado; o registro Pendente, com outro id, escapava do filtro e
aparecia no dropdown.

Correção:
Fonte única getAvailableCoHolidayOptions(employeeId, coDate, { company, data }) que agrupa
por chave lógica (employeeId + empresa + nome normalizado + data trabalhada) e decide UMA
opção por chave.

Regras (dropdown CO):
- feriado vinculado a ESTE CO (em edição) permanece selecionável;
- se qualquer registro da chave estiver Agendado/Compensado, tiver compensationDate ou já
  tiver CO na escala (qualquer data) → a chave inteira some (remove o Pendente duplicado);
- caso contrário, oferece um único representante Pendente/Vencido;
- exclui soft-deleted, duplicados, outro employeeId e outra empresa (escopo da aba ativa).
- getAvailableHolidaysForCo e getPendingCoHolidaysForEmployee viram aliases da fonte única.

Arquivos:
- js/data.js (getAvailableCoHolidayOptions + aliases + export)
- js/escala.js (modal CO usa getAvailableCoHolidayOptions)
- scripts/test-holiday-deduplication.mjs (cenários do dropdown CO)

Escopo:
O erro estava apenas na montagem das opções do modal CO da Escala. O histórico do
Controle de Feriados não foi alterado.

Testes:
- npm test → 47/47
- npm run validate → funcional 183/183, offline 15/15, dedup/CO 39/39

## 2026-06 — Feriados duplicados (cadastro, filtro e histórico)

Problema:
No filtro "Feriado" do Controle de Feriados apareciam feriados repetidos (ex.: Ano Novo
2026, Corpus Christi). Existiam registros duplicados com mesma data + nome e ids diferentes.

Causa raiz:
Já existia função de deduplicação (findOrMergeDuplicateHolidays), porém nunca era chamada
em tempo de execução — só em scripts. A normalização de carga (mergeHolidayLists) deduplica
apenas por id; o calendário global (state.calendarHolidays) não tinha dedup por nome + data;
e o dropdown listava todos os data.holidays (incluindo soft-deletados e duplicados).

Correção:
- Dedup por bloco de empresa (mergeDuplicateHolidaysInBlock) agora roda automaticamente e de
  forma idempotente a cada carga, dentro de normalizeCompanyHolidays.
- Novo dedupeCalendarHolidays() (chave nome + data, unindo empresas) chamado em
  finalizeIncomingState.
- Dropdown "Feriado" passa a ignorar isDeleted e deduplicar por nome + data.
- Modal CO ignora feriados soft-deletados.

Regras (dedup):
- Chave de unicidade: data + nome normalizado (por empresa/aplicação).
- Registro canônico = o mais completo; vínculo Compensado/Agendado nunca vira Pendente.
- Remoção por soft delete (isDeleted/deletedAt); nunca destrutiva.
- Vínculos CO (manualScale.linkedHolidayId e item.linkedHolidayId) são religados do id removido
  para o id canônico, preservando o vínculo.
- Empresas/funcionários diferentes podem ter o mesmo feriado sem conflito.

Arquivos:
- js/data.js, js/feriados.js
- scripts/test-holiday-deduplication.mjs, scripts/migrate-deduplicate-holidays.mjs

Migração:
node scripts/migrate-deduplicate-holidays.mjs — idempotente; dados em produção são limpos no
próximo carregamento de cada navegador (normalizeCompanyHolidays + dedupeCalendarHolidays).

## 2026-06 — Fase 3A Segurança Operacional

Objetivo:
Implementar primeira camada de segurança operacional sem alterar layout ou funcionalidades.

Implementado:
- Teste Offline → Online (5 cenários testados)
- Proteção contra múltiplas abas abertas
- Soft Delete para feriados (recuperação possível)
- Confirmação obrigatória para ações críticas
- Validação contínua de Padroeira de Búzios

Decisões:
1. Soft Delete não apaga dados — apenas marca isDeleted=true
2. Confirmações usam window.confirm() nativo (sem alterar layout)
3. Validação Padroeira roda a cada 10s (imperceptível)
4. Detecção múltiplas abas não bloqueia (apenas avisa)

Regras:
- removeHoliday() marca como deletado, não remove array
- restoreHoliday() permite restauração
- getActiveHolidays() filtra deletados na UI
- validatePadroeiraBuziosIntegrity() falha se encontrar 21/05
- correctPadroeiraBuziosAutomatically() corrige para 26/07

Impacto:
- Zero perda de dados (soft delete + recuperação)
- Zero impacto visual (confirmações nativas)
- Zero overhead performance (< 1%)
- 245/245 testes passando

Status:
Pronto para produção.

## 2026-05 — Refatoração de empresas

Problema:
O sistema usava conceito de empresa ativa global.

Impacto:
- funcionários apareciam em empresa errada
- filtros divergiam
- VT, Feriados e Escala podiam misturar Chez Pitu e Pengold

Decisão:
Remover dependência de empresa ativa global.

Regra:
Cada página deve possuir filtro próprio de empresa quando necessário.

## 2026-05 — employeeId como vínculo principal

Problema:
Alguns vínculos eram feitos por nome do funcionário.

Impacto:
- risco de duplicidade
- risco de vínculo incorreto
- CO podia listar feriados de outro funcionário

Decisão:
employeeId é o vínculo principal.

Nome só pode ser fallback para migração segura.

## 2026-05 — CO e Vale-transporte

Problema:
Código CO não abatida dias no cálculo de Vale-transporte.

Correção:
CO passa a ser considerado dia não trabalhado.

Regra:
CO deve abater VT.

## 2026-05 — Modal CO

Problema:
Ao lançar CO na escala, o modal mostrava feriados pendentes globais, inclusive de outros funcionários.

Correção:
Modal CO deve listar somente feriados pendentes do funcionário clicado.

Filtros obrigatórios:
- employeeId
- empresa
- status pendente ou vencido
- não compensado
- não vinculado

## 2026-05 — Padroeira de Búzios

Problema:
Feriado Padroeira de Búzios voltou a aparecer como 21/05.

Correção:
Data correta fixada como 26/07.

Regra:
Nunca usar 21/05 para Padroeira de Búzios.

Sempre verificar seeds, defaults, Firebase, localStorage e migrações.

## 2026-05 — Ausências e VT

Problema:
Lançamento manual na escala podia anular ausência cadastrada no cálculo de VT.

Correção:
Ausência cadastrada deve prevalecer para cálculo de VT.

Regra:
Se houver conflito, registrar alerta, mas não ignorar ausência.

## 2026-05 — Contador Resumo

Problema:
Havia duplicidade de seletor de empresa na sub aba Resumo.

Correção:
Manter apenas um seletor de empresa alinhado com mês, ano e botão Imprimir/PDF.

## 2026-06 — Seed de feriados 2026

Problema:
A primeira versão do seed de feriados 2026 (Semana Santa 03/04, Tiradentes 21/04, São Jorge 23/04) foi revertida (commit ee762de): quando o remoto vencia o merge de calendarHolidays, o seed local era descartado e a flag chezPituHolidaySeed2026.v1 impedia nova tentativa — o seed se perdia na primeira sincronização com o Firebase.

Correção:
Nova implementação em js/data.js:
- seedComplianceHolidays2026 só ADICIONA feriados inexistentes (calendário com escopo "ambas" + Controle de Feriados das 2 empresas), com matching por aliases de nome (ex.: "Sexta-feira Santa" = "Semana Santa") para não duplicar lançamentos existentes.
- preserveSeededCalendarHolidays reanexa os seeds locais (ids "cal-seed-2026-*") quando o remoto vence o merge de calendarHolidays.

Regra:
Seeds de feriados nunca alteram nem removem lançamentos existentes (workedEmployees preservados).

Validação:
- scripts/test-seed-2026.mjs (temporário, não versionar): 15/15 OK.
- npm test: 15/15 OK. npm run validate: sem erros.

Observação de comportamento existente: normalizeWorkedEmployeeRefs descarta workedEmployees cujo employeeId não corresponde a funcionário cadastrado na empresa.

## 2026-05 — Deploy

> ⚠️ Atualizado em 2026-06-16: a hospedagem migrou para **Firebase Hosting**.
> Ver entrada "Migração de hospedagem" no topo deste arquivo e `DEPLOY.md`.
> O registro abaixo reflete o estado da época (Netlify).

Projeto conectado:
- GitHub: lucianocordeirolfc-boop/rh-chezpitu
- Netlify: rh-chezpitu.netlify.app

Fluxo recomendado:
1. testar
2. commit
3. push main
4. validar deploy Netlify
# PROJECT_RULES.md — Regras de Negócio RH Chez Pitu

## Imutabilidade dos dados já registrados (REGRA FIXA — TODOS OS MÓDULOS)

**Nenhuma melhoria, correção, refatoração, migração, homologação ou TESTE pode
alterar, apagar, sobrescrever ou "corrigir" um dado já registrado pelo usuário.**

Vale para **todos** os módulos, sem exceção:

| Módulo | Dados protegidos |
|---|---|
| Controle de Feriados | feriados lançados, vínculos funcionário × feriado, status (Pendente/Agendado/Compensado/Vencido), compensações, tombstones |
| Escala de Folga | códigos lançados por dia (CO, TR, TM, MR, FOLGA, vazio), meses fechados, meses passados |
| Vale-transporte | recibos gerados, valores, descontos, abatimentos já apurados |
| Ausências / Férias | períodos lançados, atestados, licenças, afastamentos |
| Informações Contador | lançamentos de horas (Hora Extra, Ad. Noturno), resumos e PDFs já emitidos |
| Cadastro de Funcionários | funcionários, `employeeId`, `createdAt`, `deactivatedAt`, `auditLog` |

Regras operacionais derivadas:

1. **Teste nunca escreve na base real.** Homologação de melhoria/correção usa
   **fixtures** e `scripts/verify-*.mjs` (sandbox em memória), nunca o
   `localStorage` de produção nem o Firebase de produção.
2. **Validação ao vivo em produção é SOMENTE LEITURA.** Abrir tela, conferir,
   fechar. Proibido acionar, como parte do teste, rotinas que gravam — em
   especial `runScaleIntegrations` / recompute de escala, `syncAutoHolidays*`,
   seeds e migrações (foi exatamente isso que materializou 10 vínculos Vencidos
   em 2026-08-06; ver `PROJECT_HISTORY.md`).
3. **Mudança de formato/validação vale só para o futuro.** Novos formatos (ex.:
   máscara `HHH:MM` do Contador) aplicam-se a novos lançamentos e a edições
   feitas pelo próprio usuário; valores antigos continuam legíveis e válidos.
4. **Rotina automática não descarta dado.** Nenhum job, sync, seed, dedup ou
   migração pode remover registro sem ação direta do usuário na interface.
5. **Merge sempre aditivo.** Firebase × localStorage fazem união segura; nunca
   sobrescrever o remoto com base filtrada ou parcial.
6. **Se um teste precisar de dado, ele cria o seu próprio** — nunca reaproveita
   nem muta registro existente.

**Exceção única:** exclusão/edição explícita feita pelo próprio usuário na
interface (botões de editar/excluir), com confirmação. Correção de dado em
produção pelo agente exige **autorização explícita do usuário caso a caso**, com
o que será alterado descrito antes da execução.

Em caso de dúvida: **não gravar** e perguntar.

## Alteração de folga no cadastro não é retroativa (REGRA FIXA)

Vigente desde 2026-11-17, a pedido do usuário ("ao alterar a folga de um
funcionário em cadastro, como o domingo do Hudson, deve refletir apenas a
partir da data da alteração, nada para trás deve ser alterado").

- **Folga fixa**, **domingos de folga** e **2ª folga (5x2)** guardam
  histórico com data de início. Mudar no cadastro vale **a partir da data da
  alteração** (2ª folga: a partir da próxima segunda, nunca antes de
  21/12/2026). O dia anterior para trás continua exatamente como estava.
- Folga fixa: `scheduleFixedDayChange` (`fixedDayHistory`, desde 2026-11-17
  a partir de hoje — antes era o 1º dia do mês seguinte; trocas já agendadas
  com a regra antiga continuam valendo na data gravada).
- Domingos: `scheduleSundayOffWeeks` / `cadastroSundayWeeksForDate`
  (`sundayOffWeeksHistory`). Registro sem histórico usa `sundayOffWeeks`.
- 2ª folga: `secondFixedDayHistory` (ver "2ª folga semanal (5x2)").
- `getScaleCode` sempre resolve pela data do dia — escala, VT, auto-vínculo
  de feriado e regra 5x2 enxergam o passado como era.
- Nova troca no mesmo dia substitui a anterior (não acumula).
- Proibido criar campo de folga sem histórico ou ler o valor "atual" do
  cadastro para calcular um dia passado.

Cobertura: `scripts/verify-folga-sem-retroativo.mjs`.

### Horário de trabalho não é retroativo — desde 2026-12-28

Pedido do usuário ("alterar todos os horários em 1h, essas alterações não podem
refletir o passado").

- `shiftHistory` = `[{shift, from}]` (`from` "" = desde sempre); `defaultShift`
  é o último horário, inclusive o já agendado. Sem histórico, vale
  `defaultShift` em qualquer data.
- Formulário do funcionário e importação: valem a partir de hoje. **Alterar
  horários** (lote, `applyShiftChanges`): da data escolhida; data passada é
  recusada também na camada de dados.
- Troca nova com data igual ou anterior à de uma já agendada substitui a
  agendada.
- Escala (tela e impressão) usa `getShiftsForMonth`; Cadastro e Excel usam
  `resolveShiftForDate`. Proibido exibir `defaultShift` direto para um mês/dia.

Cobertura: `scripts/verify-horarios-sem-retroativo.mjs`.

### 2ª folga fixa (2 folgas fixas por semana) — desde 2026-11-29

Pedido do usuário (caso Jéssica, Chez Pitu: folga todo sábado e domingo,
independente da 5x2).

- Campo `fixedDay2` + `fixedDay2History` no cadastro, mesmo formato e mesma
  regra da folga fixa (`scheduleFixedDayChange` via `fixedDay2View`): vale a
  partir da data da alteração, nada para trás muda.
- `getScaleCode`: com `fixedDay2` vigente, o dia vira FOLGA (domingo = DOM) e a
  2ª folga da 5x2 e os domingos adicionais dela **não se aplicam** (o registro
  da 5x2 não é apagado; volta a valer se a 2ª folga fixa for retirada).
  Domingos do cadastro (`sundayOffWeeks`), manual, férias e ausências seguem
  como antes.
- Não pode repetir a folga fixa (`upsertEmployee` recusa).
- Sugestão 5x2: quem tem 2ª folga fixa entra só como carga travada do setor e
  nunca é gravado pelo "Aplicar ao cadastro".
- Exportar Excel do cadastro: coluna AE "2ª folga fixa" (no fim, sem mover as
  demais); coluna X mostra "Não se aplica (2 folgas fixas)".

Cobertura: `scripts/verify-segunda-folga-fixa.mjs`, `scripts/verify-exportar-excel.mjs`.

## Operador e data da compensação de feriado (REGRA DE SEGURANÇA desde 2026-11-30)

Pedido do usuário: "todos os feriados compensados, seja via escala ou direto na
aba Controle de Feriados, devem mostrar o operador e a data em que foi lançada
a compensação [...] objetivo melhorar o controle". Esclarecimento: "a regra é
para quando efetivamente for informada uma data onde o feriado foi ou será
compensado" — criar vínculo NÃO registra operador.

- **Campos no vínculo** (`workedEmployees[i]`): `compensationAt`,
  `compensationBy` (e-mail logado; "sistema" sem login), `compensationVia`
  ("Escala (CO)", "Controle de Feriados", "Importação") e
  `compensationAction` ("lançada", "alterada", "removida").
- Carimbados SÓ quando um operador muda a data de compensação
  (`AppData.stampWorkedCompensation(item, dataAnterior, via)`): CO lançado,
  trocado ou retirado na Escala (`applyCoLinkToWorkedItem`,
  `unlinkScaleCoFromHoliday`, chamados por `setManualScale`); data na linha e
  modal de cadastro/vínculo do Controle de Feriados; importação.
- **Não carimbam:** criar vínculo (manual ou automático) e a reconciliação
  automática do CO (`reconcileCoCompensationLinks`).
- **Tela:** coluna de compensação do Controle de Feriados mostra
  "Lançada/Alterada/Removida por X em dd/mm/aaaa hh:mm · via". Compensação
  antiga sem registro: "Operador não registrado (lançamento anterior a
  30/11/2026)".
- **Merge entre PCs:** vale o carimbo mais recente, com os 4 campos do mesmo
  autor (nunca mistura).
- **Nunca** inventar autor para compensação anterior à regra.
- Código novo que mude data de compensação por ação do operador TEM de chamar
  `stampWorkedCompensation` e ganhar teste em `scripts/verify-feriados-operador.mjs`.

## Feriado já compensado é imutável (REGRA IMUTÁVEL desde 2026-11-30)

Pedido do usuário (caso Raquel — compensações registradas que não aparecem
mais): "criar uma regra para nunca apagar um feriado já compensado, regra
imutável".

**Compensado** = `AppData.isWorkedLinkCompensated(item, holidayDate)`: data de
compensação (`compensationDate`/`scheduledCoDate`/`scaleCoDate`) até hoje, ou
status gravado "Compensado" sem data. **Agendado** (data futura) e
**Pendente/Vencido** continuam editáveis.

Um vínculo compensado:
- **não se exclui** — "Excluir vínculo" recusa (`removeWorkedEmployeeFromHoliday`
  devolve `false`; a tela mostra 🔒 Compensado no lugar do botão e do campo);
- **não tem a data apagada nem trocada** (`setCompensationDate` na tela);
- **não perde o CO da escala** — trocar/limpar um CO passado que compensou
  feriado, ou trocá-lo de feriado, é bloqueado com aviso
  (`applyManualScaleEntry`); `unlinkScaleCoFromHoliday` ignora compensados;
- **não é religado a outra data** (`linkScaleCoToHoliday`) nem sobrescrito pela
  reconciliação da carga (`reconcileCoCompensationLinks`);
- **não sai por tombstone** de vínculo (`applyWorkedLinkTombstones` mantém o
  vínculo e descarta o tombstone);
- **não é rebaixado pelo merge** com cópia de outro PC sem a compensação
  (`mergeWorkedEmployeeItems`);
- **impede excluir o funcionário** (janela de 24h) — só inativar.

Correção de dado em produção num vínculo compensado só com autorização
explícita do usuário, com backup, fora do fluxo normal da tela.
Cobertura: `scripts/verify-feriado-compensado-imutavel.mjs`.

## Backup da base (desde 2026-11-30)

- **Manual:** botão **Backup** no cabeçalho (`js/backup.js`) baixa
  `backup-rh-chezpitu-AAAA-MM-DD-HHhMM.json` com `/sistemaRH` inteiro, lido do
  Firebase (`origem: "firebase"`); offline usa a cópia local do navegador
  (`origem: "local"`, aviso amarelo). Somente leitura. Cobertura:
  `scripts/verify-backup.mjs`.
- **Automático (Firebase, plano Blaze):** Console → Databases & Storage →
  Realtime Database → aba **Backups** (diário, JSON gzip, bucket do Cloud
  Storage). **Não ativado** — decisão do usuário em 2026-11-30: usar só o
  botão Backup. Não ativar sem pedido do usuário.
- **Restauração NUNCA por "Import JSON" nem PUT na raiz** (o caminho oficial do
  Firebase): isso SOBRESCREVE a base inteira e apagaria tudo o que foi lançado
  depois do backup. Restaurar só o que se perdeu, comparando o backup com a base
  atual, por caminhos específicos, com autorização e backup antes (como na
  correção do Fernando, PROJECT_HISTORY.md 2026-11-30 (3)).

## Lixeira — nada some do sistema (REGRA FIXA)

Vigente desde 2026-10-30. Origem: vínculos de feriado do Carlos Andrey (e
feriados inteiros da Chez Pitu com vínculos compensados) sumiram por exclusões
definitivas que guardavam só a marca da exclusão (tombstone), não o conteúdo —
não havia como recuperar.

1. **Toda exclusão definitiva arquiva antes.** Excluir vínculo, excluir
   funcionário, férias ou ausência grava
   ANTES, em `state.deletedArchive`, a cópia completa do que sai (status,
   compensação, CO da escala ligado, vínculos do funcionário), com quem e quando.
   Função: `archiveDeletion` (js/data.js). **Nova função que remova dado tem de
   chamá-la** — e ganhar asserção em `scripts/verify-lixeira.mjs`.
2. **A lixeira nunca é podada.** Nenhuma rotina, sync, seed, dedup ou migração
   apaga entrada dela. Restaurar só marca `restoredAt`/`restoredBy`.
3. **Restaurar é ação do usuário** (botão "Lixeira (N)" em Controle de Feriados,
   Cadastro de Funcionários e Férias/Ausências), com confirmação, e **nunca
   sobrescreve** dado lançado depois da exclusão: só devolve o que falta; célula
   da escala alterada depois não é tocada.
4. **Restauração vence o tombstone.** Item restaurado leva `restoredAt` posterior
   à exclusão; `applyHolidayTombstones` / `applyWorkedLinkTombstones` mantêm o
   registro e descartam o tombstone obsoleto — outro PC não o apaga de novo.
   Sem `restoredAt`, a exclusão continua vencendo (não ressuscita).
5. **Transporte:** aninhada em `tombstones.__deletedArchive` no Firebase (mesmo
   motivo dos demais tombstones — sem nó novo de topo). Merge = união por id.
6. **Rotina automática não descarta vínculo.** `normalizeWorkedEmployeeRefs`
   preserva o vínculo cujo funcionário não é encontrado no cadastro (antes ele
   sumia em silêncio).
7. **Confirmação diz o que sai.** "Excluir vínculo" nomeia funcionário, feriado,
   situação e alerta quando já há compensação.
8. **Feriado cadastrado não se exclui** — ver "Feriado cadastrado não se exclui
   (REGRA FIXA)". A entrada `feriado` da Lixeira existe só para recuperar
   exclusões feitas antes dessa regra.

## Padrão visual / Cores (REGRA FIXA)

O sistema segue o **padrão de cores oficial do Grupo Chez Pitu**: **navy + pêssego**.
Fonte de verdade do padrão: `C:\Users\conta\projetos\chezpitu-firebase\hosting\rh`.
Nunca reverter para a paleta antiga (verde-mar + dourado).

Tokens oficiais (em `css/style.css`, bloco `:root` da Fase 2):
- `--sea-900: #0e2148`
- `--sea-800: #133169`  (navy principal da marca)
- `--sea-700: #1d3f73`
- `--sea-500: #2a5d8f`
- `--sea-200: #c9d6ea`
- `--sea-100: #eef2f8`
- `--gold: #FFBC7D`     (pêssego — cor de destaque da marca)
- `--soft-blue: #4FA8FF`
- `--shadow: 0 16px 40px rgba(19, 49, 105, 0.12)`

Chrome institucional (sempre escuro navy + destaque pêssego): `.topbar`, `.company-tab`,
`.module-ribbon`, `.ribbon-item` usam navy `#102346`/`#15294F` com realce `#FFBC7D`.
Conteúdo dos módulos e folhas de impressão permanecem claros.

**Escala de Folga — folha impressa = grade da tela (desde 2026-11-30, pedido do
usuário):** a folha impressa usa as mesmas cores e o mesmo formato de célula da
grade da tela (cabeçalho navy com borda pêssego, domingo `#9b1c1c`, feriado
`#b45309`, setor pêssego, cor de cada código; domingo/feriado como faixa no
topo da célula, sem apagar a cor do código), igual nas duas empresas. Fonte:
`css/style.css` → "ESCALA DE FOLGA — visual v2" e `css/escala-print.css` →
"VISUAL DA WEB NA FOLHA". **Mudou a cor de um código na tela, mude também na
folha** (e em `scripts/verify-print-escala-cores.mjs`). O bloco da folha mexe
só em cores — medidas ficam com a geometria do auto-fit de 1 página.

Proibido:
- Substituir esses tokens por outras cores sem autorização.
- Deixar `css/style.css` divergir do padrão de `chezpitu-firebase/hosting/rh`
  (após qualquer deploy, conferir se as cores continuam navy + pêssego).

## Empresas

Empresas do sistema:
- Chez Pitu
- Pengold

A empresa do funcionário deve vir do Cadastro de Funcionários.

Funcionário não pode aparecer em empresa diferente da cadastrada.

## Cadastro de Funcionários

Cada funcionário deve ter:
- employeeId
- nome
- empresa
- setor
- cargo
- horário
- status ativo/inativo

employeeId é o vínculo principal do sistema.

### CPF que já possui cadastro — desde 2026-12-29

1. CPF já cadastrado (ativo ou **inativo**, nas duas empresas) gera aviso e só
   é gravado com a **nova admissão confirmada** pelo usuário. Vale para cadastro
   novo e para edição que troque o CPF.
2. Nova admissão cria **registro novo** (outro `employeeId`). O cadastro antigo
   nunca é sobrescrito nem reativado por esse caminho. Fica gravado
   `newAdmission` (quem, quando, `previousIds`) e, na Auditoria, "Cadastrou
   nova admissão (CPF já existente)".
3. A trava está na camada de dados (`upsertEmployee`, opção `newAdmission`).
4. A sincronização une por id e pode trazer CPF repetido de outro computador:
   o Cadastro **avisa** (`findUnconfirmedDuplicateCpfs`: 2+ ativos sem
   confirmação), sem alterar nada.
5. Importação CSV/JSON segue atualizando o cadastro do CPF; havendo mais de um,
   o ativo e, entre iguais, o de admissão mais recente.

Cobertura: `scripts/verify-cpf-repetido.mjs`.

### Cargo em lista suspensa

> Desde 2026-11-22, com a empresa já tendo funções em **Cargos e Salários**, a
> lista vem SÓ do catálogo da empresa — ver "Cargos e Salários (REGRA FIXA)".
> O comportamento abaixo vale apenas para empresa com catálogo vazio.

No pop-up de funcionário, Cargo é lista suspensa montada a partir dos cargos já
cadastrados (todas as empresas, inclusive inativos), mais "➕ Cadastrar novo
cargo". Cargo novo digitado com a grafia de um existente (caixa, acento, espaços)
assume o da lista (`resolveNewRole`, js/funcionarios.js). Não existe cadastro
separado de cargos e nada é migrado: cargo já salvo continua como está, e só muda
por edição do usuário. Importação CSV/JSON mantém o texto do arquivo. Cobertura:
`scripts/verify-cargo-lista-suspensa.mjs`.

### Cargos e Salários (REGRA FIXA)

Vigente desde 2026-11-22, a pedido do usuário. Aba própria, separada por
empresa (aba superior). Regras em `js/rh-catalog.js` (fonte única; a checagem
de conflito é `AppData.findCargoConflict`, usada também pela Lixeira).

1. **Uma função = um salário.** Nome da função único por empresa (caixa,
   acento e espaços não contam). Não existe a mesma função com dois salários.
2. **CBO: aviso com confirmação (não bloqueia).** Desde 2026-11-22 (2º
   ajuste a pedido do usuário), CBO já usado por função DIFERENTE é permitido
   depois de aviso + confirmação: `saveCargo` lança `code: "CBO_SHARED"` (nada
   gravado) até receber `confirmCboShared`; grava `cargo.cboShared` {with, by,
   at}. Pergunta de novo só se o CBO mudar. `AppData.findCboShared` lista as
   funções de outra família com o mesmo CBO; tabela mostra "⚠ também em …".
   Níveis da mesma função (I…X, 1…99, Júnior/Jr, Pleno, Sênior/Sr no fim do
   nome — `AppData.cargoFamilyKey`, ex.: Cozinheiro I / II) não geram aviso.
   A Lixeira só recusa restaurar por NOME repetido. CBO e salário podem ficar
   "a definir".
3. **Salário, gratificação, CBO e insalubridade nunca são gravados nem
   editados pelo Cadastro de Funcionários.** **Gratificação** (2026-11-22):
   `cargo.gratificacao` em R$ (formato do salário), histórico em
   `gratificacaoHistory`; Excel coluna AD; relatórios PDF e
   `RhCatalog.remuneracaoCargo` (salário + gratificação + insalubridade). O funcionário guarda `roleId` (vínculo) + `role` (nome);
   salário/CBO são lidos da função (`RhCatalog.resolveEmployeeCargo`; legado
   sem `roleId` resolve pelo nome normalizado). No pop-up aparecem somente
   leitura, sem `name` (não vão no payload); `upsertEmployee` ignora
   `salary`/`cbo`.
4. **Cargo legado fora do catálogo não se perde:** fica selecionado com aviso;
   salvar outros campos o preserva.
5. **Padronização de grafia** ("Padronizar e importar do cadastro"): plano só
   leitura (`buildRoleStandardizationPlan`), nomes editáveis, aplicação só após
   confirmação que lista cada grafia alterada (`applyRoleStandardization`).
   A grafia anterior vai para `employee.roleHistory` — nada é apagado. Renomear
   função também atualiza os vinculados com `roleHistory`.
6. **Salário tem histórico** (`cargo.salaryHistory`).
7. **Excluir função** só sem funcionário vinculado (ativo ou inativo) e sem vaga
   em andamento; arquiva na Lixeira (`cargo`) + tombstone. Restaurar recusa se
   o nome já tiver sido usado por outra função. **Desde 2026-11-22 (pedido do
   usuário) a tela de Cargos não tem botão Lixeira:** a função excluída sai da
   lista na hora e a confirmação não menciona Lixeira. O arquivamento interno
   (`deletedArchive`) continua obrigatório — restauração, se precisar, só por
   suporte técnico.
8. **Insalubridade** (2026-11-22, pedido do usuário): percentual na função
   (`cargo.insalubridade`, 0,01–100; ausente = sem insalubridade), com graus da
   CLT art. 192 sugeridos (10% mínimo, 20% médio, 40% máximo) ou percentual
   próprio (CCT/laudo). Histórico em `cargo.insalubridadeHistory`. Como
   salário/CBO: herdada pelo funcionário, somente leitura no Cadastro, nunca
   gravada no funcionário; coluna AA no Exportar Excel. **Salário base para
   cálculo** (`cargo.insalubridadeBase`, R$, só existe com insalubridade):
   valor = base × % arredondado ao centavo (`RhCatalog.insalubridadeValor`);
   sem base = "a definir". Base e % entram no histórico; Excel colunas AB
   (base) e AC (valor).
9. **Comissões:** 6 padrão por empresa (Taxa de Serviço Bar, Taxa de Serviço
   Frigobar, Comissão Ocupação, Walk-in, Extensão de Diária, PL Anual — grafia
   corrigida de "Fribogar"/"Extenção") + criadas pelo usuário; explicação
   editável. Só o que o usuário edita é gravado (`comissoes`).

Cobertura: `scripts/verify-cargos-salarios.mjs`, `scripts/verify-cargos-vagas-ui.mjs`.

### Relatórios PDF (Cargos e Salários / Quadro de Vagas)

`js/rh-reports.js`, mesmo padrão do relatório de feriados: HTML montado sem
DOM e impresso em `<iframe>` isolado ("Salvar como PDF"); SOMENTE LEITURA.
Botão "Relatório PDF" em cada aba, com escolha de seções. Cargos e Salários
(retrato): Funções e salários (com folha estimada salário + gratificação +
insalubridade dos ativos), Comissões, Funcionários por função (inativos opcionais). Quadro de
Vagas (paisagem): Painel RH, Vagas (concluídas/canceladas opcionais),
Recrutamento e Seleção, Admissões. Todo texto do usuário é escapado.
Cobertura: `scripts/verify-rh-reports.mjs`, `scripts/verify-cargos-vagas-ui.mjs`
(gera o PDF no Chrome).

### Quadro de Vagas

Desde 2027-01-02 é **sub-aba da aba Processo Seletivo** (`js/processo-seletivo.js`);
regras e dados não mudaram. Cobertura: `scripts/verify-processo-seletivo.mjs`.

Vigente desde 2026-11-22. Aba própria por empresa, baseada na planilha
"Controle de Vagas" do RH; guias viraram sub-abas: Vagas em aberto (função de
Cargos e Salários; desde 2026-11-22 também **escolaridade** (lista
`RhCatalog.ESCOLARIDADES`) e o **perfil da vaga** — atribuições do cargo,
requisitos obrigatórios, desejáveis e diferenciais (`VAGA_PERFIL_FIELDS`);
vaga nova da mesma função sugere o perfil da última (`lastVagaPerfil`, só
preenche campo vazio, nada grava antes de Salvar); exibida em **cartões**, com
ações no topo e textos em bloco; candidato com situação "Agendado" vira
**etiqueta de entrevista** no topo do cartão — `RhCatalog.interviewsForVaga`,
só leitura, "hoje" pela data LOCAL — com horário opcional do candidato
(`time`), +N e dica com todas; clique abre R&S), Painel RH (calculado, nunca grava), Recrutamento e Seleção
(candidatos) e Admissões ("Iniciou" = admitido da vaga).

**Admissões — etapas do processo (2026-11-22):** cada admissão registra a data
de cada etapa (`steps`: Documentos recebidos, ASO agendado, ASO liberado,
Documentação enviada à contabilidade, Início — `RhCatalog.ADMISSION_STEPS`).
A situação é DERIVADA das etapas (cancelada e cadastrada têm prioridade;
registro antigo sem etapas mantém a situação). "Nova admissão" NÃO cria
funcionário: só com todas as etapas cumpridas aparece "Cadastrar funcionário",
que abre o cadastro completo de Cadastro de Funcionários pré-preenchido (nome,
função, setor da vaga, admissão = início); ao Salvar, a admissão é vinculada
(`employeeId`, situação "Iniciou"). Fechar sem salvar não grava nada.
A **vaga é amarrada à função**: no formulário só aparecem as vagas da função
escolhida (trocar a função limpa vaga de outra; vaga escolhida antes preenche a
função) e `saveAdmissao` recusa vaga de outra função. Exclusões (vaga,
candidato, admissão) vão para a Lixeira + tombstone. Dados pessoais de
candidato: só o necessário (LGPD). Cobertura: `scripts/verify-quadro-vagas.mjs`,
`scripts/verify-cargos-vagas-ui.mjs`.

### Verificação Documental (REGRA FIXA) — desde 2027-01-02

Sub-aba de Processo Seletivo (`js/doc-verification.js`), conforme a especificação
do usuário. É só um diretório de links para portais públicos oficiais.

- **Nunca** gravar certidão, dado criminal, pesquisa processual, pontuação de
  risco ou resultado de portal; nunca pôr dado pessoal no link.
- Endereço: só `https://` em `.gov.br` / `.jus.br`, sem parâmetros. Endereço
  inválido vindo da base é ignorado (vale o padrão do código).
- Acesso só dos logins autorizados pelo usuário (`VIEWERS` / `ADMINS`, hash
  SHA-256 do e-mail). Mudar a lista só com autorização. É controle de TELA: no
  banco, todo login com módulo RH lê e grava em `sistemaRH`.
- Gravam-se só as edições dos atalhos (`state.docLinks`), com quem/quando e
  registro em `auditLog`. Trafegam em `scaleCodeConfig.__docLinks`.
- Cobertura: `scripts/verify-verificacao-documental.mjs`.

### Transporte de Cargos/Vagas no Firebase

Coleções por empresa `cargos`, `comissoes`, `vagas`, `candidatos`,
`admissoes` (merge por id, newer-wins; tombstones por id). No RTDB trafegam
**aninhadas** em `ferias/{empresa}.__rh` — sem nó novo de topo (mesmo motivo
de "Transporte dos tombstones"). Remoto sem `__rh` (versão antiga) não apaga
o local: o merge é união.

### Exportar Excel

Botão "Exportar Excel" na Lista de funcionários gera `.xlsx` (gerador próprio
`js/xlsx-export.js`, sem dependência externa) com a base **completa** da empresa
da aba ativa — ativos e inativos, ignorando filtros de tela. Uma linha por
funcionário, uma coluna por campo (`EXPORT_COLUMNS`/`buildEmployeeExportSheet`
em js/funcionarios.js). CPF, CTPS, CNPJ e ID saem como texto; datas como data
real; VT como número em R$. Somente leitura: nunca grava nada. Campo novo no
cadastro deve ganhar coluna aqui. Cobertura: `scripts/verify-exportar-excel.mjs`.

### Funcionário inativo (REGRA FIXA)

Funcionário com status **Inativo** não aparece nas telas operacionais:
Cadastro de Funcionários, Escala de Folga e Controle de Feriados.

O dado nunca é apagado — some apenas da tela. Para consultar ou reativar, cada
tela tem o botão **"Mostrar funcionários inativos (N)"**, que abre um seletor
onde se marca individualmente quem deve reaparecer. A seleção é de exibição,
vale só para aquela sessão e não altera nenhum registro.

No Cadastro, o filtro **Status = Inativo** também traz os inativos: é um pedido
explícito do usuário e vence a regra de ocultar.

**Inativar exige a data de desligamento.** Tanto o botão "Inativar" da lista
quanto a mudança de status pelo formulário abrem uma caixa de diálogo que só
conclui com uma data informada — não futura e não anterior à admissão. A data é
gravada em `deactivatedAt` e é o que a Escala usa para exibir o funcionário até
o mês da saída (nunca em meses posteriores). Chamadas sem data (importações e
código legado) mantêm o fallback antigo: data já registrada ou hoje.

## Escala de Folga

A escala deve respeitar:
- empresa
- mês
- ano
- setor
- funcionário

A escala não pode misturar funcionários de empresas diferentes.

Trocar empresa não pode apagar dados.

Trocar mês não pode apagar dados.

### Termo Aditivo à CCT 2026/2027 — flexibilização das folgas (REGRA FIXA desde 2026-12-01)

Pedido do usuário: "faça as mudanças na regra da escala de folga atual, use os
critérios estabelecidos no acordo da convenção coletiva sindical,
especificamente as cláusulas 6 e 7 que trata da flexibilização das folgas
durante o mês e permite trabalhar 6 dias consecutivos. As regras de segurança
anterior (apenas sobre a escala 5x2) devem seguir esse novo padrão."
Documento: Termo Aditivo à CCT 2026/2027, nº MR010594/2026, vinculado à CCT
RJ 001750/2026 (SINDHOMEGA Niterói × Sindicato de Hotéis… de Armação dos
Búzios), assinado em 30/11/2026.

Fonte única: `js/scale-5x2.js` (`FLEX_START`/`FLEX_END`, `validateFlexMonth`,
`evaluateFlexMonth`, `maxConsecutiveFor`). Continua **só alerta** — nada
bloqueia o Salvar.

- **Vigência:** 01/12/2026 a 31/03/2027 (cl. 3ª). Prorrogação/nova CCT: mudar
  `FLEX_END` (e `HIGH_SEASON_END`) — não há outra fonte.
- **Cl. 6ª, I — total do mês no lugar de "2 por semana":** nos meses da
  vigência a 5x2 semanal NÃO é cobrada; vale o total do mês-calendário:
  **9 folgas** (meses de 30/31 dias) e **8** (fevereiro), distribuídas
  livremente. Contam F e D; CO **não** conta. Cobrado a partir de
  **jan/2027** — dez/2026 é transição (o regime de 2 folgas só começa em
  16/12/2026), fica só com o limite de dias seguidos.
- **Dispensa proporcional:** dias de FÉRIAS/ATESTADO/LICENÇA/SUSPENSÃO e dias
  fora do vínculo (admissão/desligamento) reduzem o mínimo:
  `floor(mínimo × dias elegíveis / dias do mês)`; mês sem dia elegível é
  dispensado. (Na regra semanal a semana inteira era dispensada.)
- **Cl. 6ª, II — máximo de 6 dias seguidos** (folga até o 7º dia), por data:
  6 dentro da vigência, 5 fora dela (regra anterior "folga no 6º dia").
- **Cl. 6ª, III — sem transferência:** cada mês conta só as próprias folgas.
- **Cl. 7ª — folga trabalhada:** código **FT** ("Folga trabalhada (paga —
  cl. 7ª)"). Na versão 20261201.01 chamava-se **FP**; renomeado a pedido do
  usuário em 2026-12-01 (produção conferida sem nenhum FP lançado). "FP"
  continua aceito como sinônimo (conta como FT, aparece como FT na grade), mas
  não está na lista de códigos. Dia **trabalhado** (recebe VT, conta como
  trabalhado em feriado e relatórios, não interrompe a sequência de dias
  seguidos) que **conta no total de folgas do mês** só na Alta Temporada
  (16/12/2026 a 31/03/2027) e no máximo **1 por semana** (seg→dom, olhando o
  mês vizinho). Fora disso, a FT não conta no total (aparece em
  `ignoredPaidFolgas`), mas continua sendo folga trabalhada a pagar. O
  pagamento em dobro (Súmula 146/TST) vai para o Contador (ver "Folga
  trabalhada no Contador").
- **Contador na linha (desde 2026-12-01, pedido do usuário):** nos meses do
  termo cada funcionário mostra "Folgas: X de 9" abaixo do nome (F/D + FT
  que contam; "(2 FT)" quando houver; "*" = mínimo proporcional). Verde =
  cumprido, vermelho = falta, azul = dez/2026 (transição, não cobrado),
  "dispensado" = mês sem dia elegível. Dica (title) detalha. Mesma fonte do
  aviso (`evaluateFlexMonth`), lê o rascunho; substitui a marca "falta folga
  no mês". Fora do termo não aparece (volta a marca semanal). Só exibição; não
  vai para a impressão. Cobertura: `scripts/verify-escala-folgas-mes.mjs`.
- **Fora da vigência** (abr/2027 em diante, salvo prorrogação) voltam a 5x2
  semanal e o limite de 5 dias; semanas que começam dentro da vigência ficam
  no total mensal (sem cobrança dupla).
- **Não muda:** geração automática pelo cadastro (2ª folga semanal, folga no
  6º dia de `secondFolgaNeededForSixthDay` continua com 5 — mais folga do que
  o mínimo do termo), sugestão da 2ª folga, domingos (1 a cada 3 semanas —
  cl. 5ª §3º/CCT cl. 43ª — seguem nas regras de domingos), dados gravados.
- **Não controlado pelo sistema:** Termo de Concordância assinado de cada
  trabalhador (cl. 6ª, IV; 7ª, §3º), adesão/ACT com os sindicatos (cl. 15ª) e
  jornada de 42h (cl. 5ª — a escala não registra horas).

Cobertura: `scripts/verify-termo-aditivo-folgas.mjs` (regra semanal e limite de
5 seguem em `verify-escala-5x2.mjs` / `verify-folga-sexto-dia.mjs`, em
2037/2038 — mesmo calendário, fora do termo).

### Editar / Salvar e regra 5x2 (REGRA FIXA)

> Desde 2026-12-01, de dez/2026 a mar/2027 a 5x2 semanal dá lugar ao total
> mensal do Termo Aditivo (seção acima). O fluxo Editar/Salvar não muda.

Vigente desde 2026-11-17, a pedido do usuário (EC 141/2026, art. 7º, XV).

- A grade abre **somente-leitura**. "Editar escala" libera; as alterações ficam
  num **rascunho em memória** (`scaleState.draft`) e só são gravadas no
  **"Salvar escala"** (`AppData.applyManualScaleBatch` — mesma regra de
  `setManualScale` por item, inclusive vínculo de CO; recalcula e salva uma
  vez). A grade **não chama `setManualScale` diretamente**.
- **Nenhuma regra bloqueia o Salvar (desde 2026-11-29, pedido do usuário:
  "retire todas as regras de bloqueio para salvar a escala, manter apenas os
  alertas").** A 5x2 é avaliada para todos os funcionários da empresa (sem
  filtros de tela) e vira só aviso: faixa "Escala 5x2 … Só aviso — não impede
  salvar", marca "falta folga" na grade e "N funcionário(s) sem as 2 folgas
  semanais da 5x2 (só aviso)" na mensagem de salvo. (Até a 20261129.04 havia
  pop-up de bloqueio e nada era gravado.)
- Regra (`js/scale-5x2.js`, fonte única): semana domingo→sábado (desde 2026-12-30; antes segunda→domingo); cobrada a
  partir da 1ª semana completa após 16/12/2026 (21/12/2026); ≥ 2 dias F/DOM por
  semana; CO não conta; dispensa com FÉRIAS/ATESTADO/LICENÇA/SUSPENSÃO na
  semana ou admissão/desligamento dentro dela; semana avaliada no mês do
  sábado (lê o mês anterior).
- Copiar anterior / Limpar mês operam no rascunho (CO não é copiado).
- Férias/ausência abertas pela escala continuam gravando na hora (cadastros
  próprios).
- Sair com rascunho pendente (mês, ano, empresa, módulo, fechar a página)
  pergunta antes de descartar.
- Ainda NÃO validado: limite de 42h semanais (a escala não registra horas).

Cobertura: `scripts/verify-escala-5x2.mjs`, `scripts/verify-escala-editar-salvar.mjs`.

### "Automático" propaga entre computadores (REGRA FIXA desde 2026-12-01)

Caso André Justo (FOLGA de 22/12/2026 que voltava ao abrir). Voltar um dia ao
"Automático" (ou "Limpar mês") é exclusão do usuário: a chave sai de
`manualScale`, mas o carimbo FICA em `manualScaleMeta` (meta sem valor = marca
de exclusão). No merge (`mergeTimestampedMap` com `{ deletions: true }`, só na
escala manual) a exclusão mais recente vence o lançamento antigo do outro lado;
lançamento posterior vence a marca; empate mantém o local. Proibido apagar o
carimbo ao remover lançamento manual por ação do usuário — o merge (união)
ressuscitaria o valor do Firebase. Rotinas automáticas não deixam marca.

Cobertura: `scripts/verify-escala-automatico-sync.mjs`.

### Folga no 6º dia — máx. 5 dias seguidos (ALERTA, desde 2026-11-29)

> Desde 2026-12-01, na vigência do Termo Aditivo (01/12/2026 a 31/03/2027) o
> limite é **6 dias seguidos** (folga até o 7º dia — cl. 6ª, II). Fora dela
> continua 5.

Pedido do usuário: "trabalhar 5 dias e folgar no sexto", com uma das 2 folgas
semanais caindo sempre no 6º dia. Decisão: **mantém as 2 folgas por semana
(5x2 — só alerta desde 2026-11-29)** e acrescenta o limite de 5 dias seguidos **só como alerta**.

- `Scale5x2.consecutiveWorkAlerts` (js/scale-5x2.js): sequência com mais de 5
  dias seguidos sem FOLGA/DOM → faixa "Atenção — folga no 6º dia" na escala e
  aviso na mensagem de "Escala salva". **Não impede salvar.**
- CO e FALTA não são folga semanal (contam como dia sem folga); FÉRIAS,
  ATESTADO, LICENÇA, SUSPENSÃO e dias fora do vínculo zeram a contagem.
- Lê o mês anterior (sequência na virada do mês); cobrada a partir de
  21/12/2026; o alerta aparece no mês em que caem os dias excedentes.
- Motivo: a 5x2 por semana calendário sozinha aceita até 10 dias seguidos
  (folgas no início de uma semana e no fim da seguinte) — OJ 410 SDI-1/TST.
- A geração automática pelo cadastro NÃO foi alterada: nas semanas com
  domingo de folga a 2ª folga 5x2 não é lançada, o que pode gerar 6 dias
  seguidos na virada de semana → ajuste manual na grade (o alerta aponta).

Cobertura: `scripts/verify-folga-sexto-dia.mjs`.

### 2ª folga semanal (5x2) (REGRA FIXA)

Vigente desde 2026-11-17, a pedido do usuário.

- Cadastro: campo **"2ª folga semanal (5x2)"** (seg a dom). A escala lança
  FOLGA nesse dia (**desde 04/01/2027 vale "Domingo de folga tira a folga mais
  próxima"**, seção própria; o que segue é a regra até 03/01/2027) **só nas semanas (seg→dom) sem domingo de folga** — nas
  semanas com domingo de folga, o domingo já é a 2ª folga. **Exceção (desde
  2026-11-29, pedido do usuário):** na semana com domingo de folga a 2ª folga
  também entra quando, sem ela, o funcionário passaria de **5 dias seguidos
  sem folga** (`secondFolgaNeededForSixthDay` em js/data.js: olha 5 dias para
  trás e 5 para frente; só F/D quebram a sequência; férias/atestado/licença/
  suspensão zeram). Caso Rosana: 28/12/2026 (semana fecha no domingo de folga
  03/01/2027, mas 24–29/12 dariam 6 dias). Lançamento manual no dia prevalece.
  **2ª folga
  "Domingo" = todos os domingos (DOM)**; com folga fixa no sábado forma o fim
  de semana (caso Jéssica) e é a preferida pela sugestão; para os demais o
  domingo é candidato comum (sem a penalidade de sexta/sábado), sempre ≤ 2 por
  setor.
- **Nunca retroativo:** guardado em `secondFixedDayHistory` [{day, from,
  extraSundays}], vale a partir da próxima segunda-feira (nunca antes de
  21/12/2026). `extraSundays` = domingos de folga ADICIONAIS (2º domingo do
  regime feminino, ou o domingo de quem não tinha nenhum), também só para
  frente. O campo `sundayOffWeeks` (sem histórico) NÃO é alterado pela
  sugestão — alterá-lo mudaria meses passados.
- **Sugestão** (botão "Sugerir 2ª folga (5x2)" na Lista de funcionários,
  `Scale5x2.suggestSecondFolgas`): por **setor**, ≤ 2 de folga no mesmo dia
  (por empresa é impossível: 2 folgas × 18 pessoas > 2 × 7 dias); sexta/sábado
  só quando seg–qui não comportam; nunca no dia da folga fixa; regime feminino
  = domingos **quinzenais** 1º+3º ou 2º+4º (CLT art. 386); quem não tem
  domingo de folga recebe 1 (Lei 10.101/2000, art. 6º). O usuário marca o
  regime feminino no próprio quadro (o cadastro não tem campo de sexo) e pode
  travar a 2ª folga de alguém; nada é gravado até "Aplicar ao cadastro".
- **Escala:** alerta (não bloqueia) quando mais de 2 do mesmo setor estão de
  folga (F, D ou CO) no mesmo dia (`Scale5x2.sectorDayOverload`).
- Limites matemáticos: setor de 6 com folgas fixas ocupando seg–qui leva parte
  das 2ª folgas para sex/sáb; 5 mulheres no regime feminino no mesmo setor
  levam algum domingo a 3 de folga (10 domingos para 4 vagas × 2).

Cobertura: `scripts/verify-segunda-folga.mjs`, `scripts/verify-segunda-folga-ui.mjs`.

## Impressão da Escala — geometria da folha (REGRA FIXA)

Vigente desde 2026-09-07 (`20260907.01`). Ver `PROJECT_HISTORY.md` →
"Escala impressa: folha inteira e layout igual nas duas empresas".

**1. A geometria da folha mora FORA de `@media print`.**
As medidas, fontes e colunas da folha ficam no bloco `#scalePrintContainer` de
`css/escala-print.css`, sem media query. Dentro de `@media print` só entra regra
de **página** (esconder o resto do app, travar o body e o container em
297×210mm).

Motivo: `applyPrintFitScale` (`js/escala.js`) mede `scrollHeight` com o
container já no DOM, mas ainda em mídia `screen`. Se a geometria estiver dentro
de `@media print`, a medição enxerga o layout de tela — cabeçalho e logo
maiores, campos `.no-print` ainda visíveis, rodapé mais espaçado — e devolve uma
altura maior que a real (foram 811px contra 755px). O fator sai menor que 1 sem
necessidade e a folha encolhe **duas vezes**: uma pelo CSS de impressão, outra
pelo `transform: scale()`.

**2. Toda dimensão HORIZONTAL é compensada pelo fator de auto-fit.**
Largura da folha, margens laterais e coluna de nomes são escritas como
`calc(<medida> / var(--scale-print-fit, 1))`; o `transform: scale(fator)` as
devolve ao tamanho impresso pretendido. A altura do quadro varia (número de
funcionários e de setores); a largura, não — são sempre 30/31 dias mais a coluna
de nomes. Só **altura de linha e corpo de fonte** acompanham a redução.

Sem isso, encolher para caber nos 210mm encolhe junto a largura e sobra faixa
branca à direita — e, como a sobra depende do tamanho do quadro, cada empresa
sai com colunas de larguras diferentes.

**3. As duas empresas têm a MESMA geometria impressa.**
Chez Pitu e Pengold só podem diferir em **cor** (cabeçalho da tabela, faixa de
setor, título, nome legal). Coluna de nomes (40mm desde 2026-12-01; nome
completo, até 2 linhas, nunca cortado; "Folgas: X de N" abaixo no termo
aditivo), coluna de dia, corpo de
fonte, altura de linha e fator de auto-fit têm de ser idênticos para o mesmo
quadro. Coberto por asserção em `scripts/verify-print-escala.mjs`.

**4. As regras de pré-visualização não podem alcançar a folha.**
Os blocos `@media screen and (max-width: …)` que reduzem a prévia devem ser
escopados em `.scale-print-preview-scroll`. Sem escopo, os `margin-right` /
`margin-bottom` negativos da prévia contaminam a medição em telas estreitas.

**5. O harness mede antes de marcar o body.**
`scripts/verify-print-escala.mjs` tem de reproduzir a ordem real de
`printScale`: medir em mídia `screen`, sem `body.printing-scale`, e só então
marcar o body e emular `print`. Marcar antes de medir esconde exatamente a
classe de bug descrita no item 1. A suíte exige medição `screen` = medição
`print`.

## Códigos da Escala

Códigos importantes:
- F = Folga
- D = Domingo
- FÉRIAS = Férias
- CO = Folga compensatória
- FT = Folga trabalhada (paga — Termo Aditivo CCT cl. 7ª; "FP" = nome antigo; dia trabalhado que
  conta no total mensal de folgas na Alta Temporada, máx. 1 por semana)
- TR = Tarde Recepção (turno comum)
- TM = Tarde Manutenção (turno comum)
- MR = Manhã Recepção (cobertura do posto da Rosana)
- NM / NR = Noite Manutenção / Noite Recepção (coberturas dos postos de
  Fernando e Carlos Andrey)

## Domingo de folga tira a folga mais próxima — REGRA FIXA desde 2026-12-30

Pedido do usuário: "sempre que tiver folga aos domingos, deve perder uma folga
da semana, sempre a mais próxima".

- **Semana domingo→sábado** (correção de 2026-12-30 (3), autorizada: a
  `20261230.01` contava segunda→domingo e tirava a folga de ANTES). Com domingo
  de folga pelo cadastro, das 2 folgas da semana (folga fixa + 2ª folga 5x2, ou
  folga fixa + 2ª folga fixa) **não é lançada a primeira depois do domingo**,
  seja a fixa ou a 2ª. Ex.: Edna (quarta + quinta), domingo 03/01 → sai a
  quarta 06/01. "1 FT por semana" (cl. 7ª) segue seg→dom. Fonte única:
  `losesFolgaToSunday` (js/data.js), usada por `getScaleCode`.
- Substitui, daqui para frente, a regra "sai sempre a 2ª folga" e a exceção do
  6º dia (`secondFolgaNeededForSixthDay`), que deixava 3 folgas na semana.
  Ficando a folga mais distante, o padrão do cadastro não passa de 5 dias
  seguidos; lançamentos manuais ainda podem passar (o alerta aponta).
- **Não se aplica a quem tem "Domingos alternados" marcado** (pedido do usuário,
  2026-12-30; regime vigente no domingo): ficam as 2 folgas da semana + o
  domingo, 3 na semana. A sugestão da 2ª folga considera o mesmo.
- **Não perde nada:** quem só tem 1 folga na semana além do domingo (ficaria
  abaixo de 2) e quem já tem o domingo como uma das 2 (folga fixa, 2ª folga ou
  2ª folga fixa no domingo).
- **Não retroativo:** a partir do domingo 03/01/2027, dias de 04/01 em diante
  (`SUNDAY_DROPS_NEAREST_START`); antes, a regra anterior. As folgas usam
  o cadastro vigente no dia e o domingo, o vigente no domingo: troca no meio da semana não muda dia passado.
- Só o padrão automático muda: lançamento manual, CO, férias e ausências
  prevalecem, e nada é gravado. Domingo de folga lançado à mão não tira folga
  sozinho (alteraria dias da semana já trabalhados).
- Termo Aditivo (jan–mar/2027): 2 folgas por semana podem somar 8 no mês,
  abaixo das 9 — o contador e o aviso da Escala mostram quem precisa de mais 1.
- A sugestão da 2ª folga usa a mesma regra (`droppedBySunday`).

Cobertura: `scripts/verify-domingo-tira-folga-proxima.mjs`.

## Domingos alternados (regime quinzenal) — REGRA FIXA desde 2026-11-29

Pedido do usuário: "quando o mês tem 5 domingos serão 3 domingos alternados".

- Campo do cadastro renomeado de "2 domingos/mês — regime feminino" para
  **"Domingos alternados"** (`doubleSundayOff`). Marcado, o seletor só aceita o
  par intercalado: 1º+3º ou 2º+4º.
- Mês com 4 domingos: folga no par do cadastro. **Mês com 5 domingos: folga no
  1º, 3º e 5º**, qualquer que seja o par (`isFiveSundayAlternating`, em
  `getScaleCode` e `weekHasCadastroSundayOff`). Assim nunca há 2 domingos
  trabalhados seguidos, nem na virada do mês. Substitui o par do cadastro e os
  domingos adicionais da 5x2; folga fixa no domingo, 2ª folga fixa/2ª folga
  5x2 "Domingo" continuam valendo todo domingo.
- **Não retroativo:** só meses a partir de dez/2026
  (`ALTERNATING_FIVE_SUNDAY_START`); o regime passou a ser guardado no
  histórico de domingos (`sundayOffWeeksHistory[].alternating`), então ligar ou
  desligar vale a partir da data da alteração. Entradas antigas sem o campo
  usam a flag do cadastro.
- Semana do domingo trabalhado (2º/4º em mês de 5) recebe a 2ª folga da 5x2.
- Sugestão 5x2: em mês de 5 domingos todo o regime alternado converge para
  1º/3º/5º — o domingo pode passar de 2 de folga no setor (só aviso).
- **2 domingos no mês só com "Domingos alternados" marcado (desde
  2026-11-30, caso Claudiana).** Os domingos adicionais da 5x2
  (`secondFixedDayHistory[].extraSundays`) só valem com o regime alternado
  vigente na data (`cadastroAlternatingForDate`). Sem o regime, valem só para
  quem não tem domingo no cadastro, e no máximo 1 (`effectiveExtraSundays`,
  usada por `getScaleCode` e `sundayOffWeeksForDate`). O histórico gravado
  não é alterado — remarcar o regime volta a aplicá-los. Cobertura:
  `scripts/verify-domingo-extra-sem-alternado.mjs`.

## Escala — alerta "Compensação de feriado sem CO" (desde 2026-11-29)

- Painel na Escala quando o feriado registra a compensação do funcionário num
  dia em que a escala NÃO mostra CO (FOLGA lançada por cima, código de
  trabalho, dia em branco ou férias). `AppData.getCompensationScaleConflicts`
  — só leitura, avalia o rascunho, só aviso.
- Correção pela tela: Editar escala → CO no dia → o seletor oferece o feriado
  já compensado naquele dia → Salvar (liga o CO ao vínculo).
- Cobertura: `scripts/verify-compensacao-sem-co.mjs`.

## Escala — regras de segurança (SÓ ALERTA desde 2026-11-29)

Avaliadas no **Salvar escala**, sobre o rascunho e com todos os funcionários da
empresa. **Não bloqueiam mais** (pedido do usuário em 2026-11-29): faixa
"Atenção — cobertura / domingos intercalados (só aviso, não impede salvar)" na
tela e aviso na mensagem de salvo. Os pop-ups de bloqueio foram removidos. Fonte: `ScaleRules.validateCoverageForMonth`
e `ScaleRules.validateAlternatingSundaysForMonth` (js/scale-rules.js). Cobradas
a partir de **01/12/2026**.

### Posto com cobertura obrigatória

- Quando o titular **não trabalha** no dia (qualquer código não trabalhado:
  F, D, CO, FÉRIAS, ATESTADO, LICENÇA, FALTA, SUSPENSÃO), outro funcionário
  da mesma empresa, em atividade naquele dia, precisa estar com o **código de
  cobertura do posto**. Código diferente não cobre.
- Postos iniciais (pedido do usuário): Fernando Conceição **NM**, Carlos Andrey
  **NR**, Rosana Freitas **MR**, Catherina Vitória **TR**, André Justo **TM**
  (`AppData.COVERAGE_SEED`).
- **Postos NM e NR (Fernando e Carlos Andrey) só ALERTAM** (desde 2026-11-29,
  pedido do usuário): faixa "Atenção — cobertura sem código (só aviso)" e a
  escala salva, com aviso na mensagem de salvo (`COVERAGE_ALERT_ONLY_CODES`,
  `isCoverageAlertOnly`; violação com `blocking: false`). A regra segue o
  posto: quem assumir NM/NR herda o alerta. TR, TM e MR também passaram a só alertar (mesma data — nenhuma regra bloqueia). Enquanto o funcionário não tiver o posto gravado
  no cadastro, é reconhecido pelo nome (palavras inteiras), **só em memória —
  nada é gravado na base**.
- Cadastro: campo **"Posto com cobertura obrigatória"** (`coverageHistory`
  [{code, from}]): vale a partir da data em que salvar (nunca antes de
  01/12/2026); "Não exige cobertura" grava posto vazio e substitui o
  reconhecimento pelo nome. Exportar Excel: coluna AF.
- **Sucessão:** ao inativar um titular (botão Inativar ou formulário), o pop-up
  de desligamento pergunta **quem assume o posto**; o posto passa para essa
  pessoa a partir de hoje (`AppData.transferCoveragePost`). O histórico do
  titular não é alterado; titular desligado não exige cobertura depois do
  desligamento. Sem sucessor escolhido, defina depois no cadastro.

### Domingos intercalados (só Rosana Freitas)

- Nunca 2 domingos seguidos trabalhados — inclusive o último domingo do mês
  anterior com o 1º do mês (`STRICT_ALTERNATING_SUNDAY_NAMES`). Domingo de
  férias/atestado não conta como trabalhado.
- Na transição: se ela trabalhou 29/11/2026 (5º domingo de novembro) e o 1º
  domingo de dezembro também for trabalhado, aparece o alerta pedindo folga em
  06/12 (não impede salvar).

Cobertura: `scripts/verify-cobertura-domingos.mjs`,
`scripts/verify-cobertura-domingos-ui.mjs`.

## Regras de cobertura (alertas antigos)

2026-11-29: a cobertura voltou como regra avaliada no salvamento (hoje só
alerta) — ver "Escala — regras de segurança". O mecanismo antigo de alertas
(`COVERAGE_PRINCIPALS`) continua vazio.

2026-11-17 (pedido do usuário): retiradas as regras de cobertura de Catherina
(TR) e André Justo (TM). Alertas TR/TM já gravados na base são ignorados na
leitura (`ScaleRules.isActiveCoverageAlert`) — nada é apagado. No mesmo dia
saiu também a observação da Rosana (MR): `COVERAGE_PRINCIPALS` vazio, painel de
cobertura, linha "Cobertura" da grade e cartões do Dashboard ocultos
(`ScaleRules.hasCoverageRules()`).

Histórico (regra inativa) — Rosana Santos de Freitas:
- Sempre que estiver de folga ou ausência, deve haver outro funcionário com código MR.

Férias e atestados também devem respeitar regras de cobertura quando aplicável.

## Vale-transporte

Para cálculo de VT, contam apenas dias realmente trabalhados.

Não contam como dia trabalhado:
- F
- D, se for folga/domingo não trabalhado
- FÉRIAS
- ATESTADO
- LICENÇA
- CO
- ausência cadastrada

CO deve obrigatoriamente abater VT.

Férias devem abater VT.

Atestado deve abater VT.

Licença deve abater VT.

**HO (Home Office), desde 2026-12-18:** dia **trabalhado** em todas as regras
(feriado trabalhado, folgas, dias seguidos, cobertura), mas **sem VT** — cada HO
tira 1 dia do vale-transporte do mês. Fonte única: `AppData.isVtScaleCode`
(dia trabalhado menos `NO_VT_WORKED_CODES`); o cálculo de VT usa essa função,
nunca `isWorkedScaleCode`. Cobertura: `scripts/verify-home-office.mjs`.

Ausência cadastrada deve prevalecer para cálculo de VT, mesmo que exista lançamento manual conflitante na escala.

## Controle de Feriados

Todo feriado trabalhado gera direito à compensação.

Prazo máximo:
- 120 dias corridos a partir da data trabalhada.

Status possíveis:
- Pendente
- Agendado
- Compensado
- Vencido

Regra:
- Pendente: sem data de compensação.
- Agendado: com data futura de compensação.
- Compensado: já compensado.
- Vencido: passou de 120 dias e não compensou.

A tela principal mostra apenas funcionários **ativos** — o vínculo de quem foi
desligado continua na base, mas só reaparece pelo botão "Mostrar funcionários
inativos". Ver "Cadastro de Funcionários → Funcionário inativo (REGRA FIXA)".

### Feriado vale para as duas empresas (REGRA FIXA)

Vigente desde 2026-11-17, a pedido do usuário (as duas empresas seguem a mesma
convenção coletiva). Feriado de lei (nacional/estadual/municipal) e de
convenção coletiva (tipo `categoria`, "Categoria (CCT)") vale para **Chez Pitu
e Pengold**. Só o tipo `interno` fica restrito a uma empresa.

- Cadastro do calendário: campo **"Vale para"** (padrão "Ambas").
- Feriado NOVO criado pelo formulário de vínculo ou pela importação também é
  estendido às duas empresas.
- Função única: `extendHolidayToCompanies` (js/data.js) — **somente aditiva**:
  cria o feriado na empresa alvo **sem vínculos** e acrescenta a empresa no
  calendário; nunca altera nome/data/tipo nem vínculos; respeita tombstone da
  empresa alvo (só recria com `overrideTombstone`).
- Vínculos (`workedEmployees`) continuam **separados por empresa**.
- Botão "+ <outra empresa>" em Gerenciar feriados para o que faltar.

Cobertura: `scripts/verify-feriados-empresas.mjs`.

## Feriado cadastrado não se exclui (REGRA FIXA)

Vigente desde 2026-10-30, a pedido do usuário. **Nenhum usuário pode excluir um
feriado já cadastrado** — nem definitivamente, nem por soft delete. A única
exclusão permitida no Controle de Feriados é a do **vínculo de um funcionário
específico** com um feriado ("Excluir vínculo"), que vai para a Lixeira.

- A tela não tem botão de excluir feriado (modal "Gerenciar feriados" e lista de
  feriados cadastrados só têm **Editar** e **+ Funcionário**).
- Na camada de dados, `removeHolidayEverywhere`, `removeCompanyHolidayPermanently`,
  `removeCalendarHolidayPermanently`, `removeHoliday` (js/data.js) e
  `ScaleRules.removeCalendarHoliday` **recusam sempre** (`{ ok: false, blocked: true }`
  / `false`) sem tocar em nada. Novos tombstones de feriado não são gravados.
- Corrigir nome/data: **Editar** (`updateHolidayEverywhere`, preserva vínculos).
  Desde 2026-11-17 a edição **copia as marcas de vínculo excluído**
  (`carryWorkedLinkTombstones`) para o nome/data novos — sem isso o
  auto-vínculo recriava vínculos excluídos (caso "01 de Mario"/"Ninados" 2027).
  Exceção: funcionário vinculado HOJE ao feriado não recebe a marca (o merge o
  apagaria em silêncio, sem Lixeira) — decisão do usuário.
  E o **tipo** passa a persistir também em feriado que só existe no bloco da
  empresa (cria a entrada de calendário da empresa editada).
- Duplicatas de mesmo nome + data continuam sendo **mescladas** automaticamente
  (`mergeDuplicateHolidaysInBlock`), unindo os vínculos — nada se perde.
- **Exclusões antigas continuam valendo:** os tombstones gravados antes desta
  regra (`state.holidayTombstones`) seguem impedindo o retorno por merge, seed e
  auto-sync. Recuperar um feriado excluído antes da regra só por restauração
  autorizada (entrada `feriado` da Lixeira, com `restoredAt`).
- Proibido reintroduzir exclusão de feriado (botão, função ou rotina) sem
  autorização explícita do usuário. Cobertura: `verify-exclusao-feriado-definitiva.mjs`,
  `verify-feriados-todos-anos.mjs`, `verify-lixeira.mjs` e a checagem de fonte em
  `run-functional-validation.mjs`.

Histórico: a exclusão definitiva existiu de 2026-08-06 a 2026-10-30 e apagou
Tiradentes, São Jorge, Trabalhador e Corpus Christi 2026 da Chez Pitu com todos
os vínculos (ver PROJECT_HISTORY.md → 2026-10-30).

### Data de compensação única por funcionário (REGRA FIXA)

Vigente desde 2026-11-23, a pedido do usuário. A mesma data de compensação
**nunca** pode servir a dois feriados diferentes do mesmo funcionário. Ao tentar,
o sistema recusa e avisa: *"A data informada para compensação (dd/mm/aaaa) já
está cadastrada com o vínculo do feriado X (dd/mm/aaaa)."*

- Função única: `findCompensationDateConflict` + `compensationDateConflictMessage`
  (js/data.js). Considera `compensationDate`, `scheduledCoDate` e `scaleCoDate`
  de feriados não excluídos. **Só lê** — nunca altera dado.
- Aplicada em: data de compensação na tabela do Controle de Feriados
  (`setCompensationDate`, o campo volta ao valor anterior), formulário de vínculo
  (`submitWorkedHolidayForm`), CO da Escala (`applyManualScaleEntry` checa antes
  de mexer no lançamento do dia; `linkScaleCoToHoliday`) e importação
  (`importHolidaysBatch`, checa antes de criar feriado).
- Trocar o feriado de um CO já lançado na escala desfaz o vínculo anterior
  daquela data (antes ficavam os dois feriados com a mesma data).
- Dados antigos com data repetida não são corrigidos automaticamente — só com
  autorização do usuário (regra de imutabilidade).

#### Também na sincronização entre computadores (2026-11-30)

Caso Evania (Pengold): 10/09 compensava Independência (07/09) e Aniversário de
Búzios (12/11). Causa: `mergeWorkedEmployeeItems` "preservava" a data do lado
que ainda a tinha — um PC com cópia antiga ressuscitava a data apagada ou
trocada (ex.: CO passado de um feriado para outro). Leitura da produção em
30/11: 18 casos (11 Chez Pitu, 7 Pengold).

- Com carimbo de compensação (`compensationAt`, regra "Operador e data da
  compensação"), **a data informada por último vence por inteiro** no merge:
  compensationDate, scheduledCoDate, scaleCoDate, linkedFromScale,
  linkedHolidayId e status vêm do lado com carimbo mais novo. Sem carimbo nos
  dois lados, segue a regra antiga (Compensado não é rebaixado).
- **Aviso** no Controle de Feriados: "Mesma data de compensação em 2 feriados"
  (`AppData.findDuplicateCompensationDates`, só lê) lista funcionário, data e
  feriados. Correção caso a caso, decidida pelo usuário.
- Cobertura: `scripts/verify-compensacao-merge.mjs`.

Cobertura: `scripts/verify-compensacao-unica.mjs`.

### Exclusão de vínculo (definitiva)

"Excluir vínculo" (funcionário × feriado) é **definitivo na tela** (vai para a
Lixeira, de onde pode ser restaurado) e grava um
**tombstone de vínculo** (`state.workedLinkTombstones`, chave `data|nome|employeeId`)
que impede a recriação pelo **auto-vínculo da escala**
(`syncAutoHolidaysWorkedForMonth`) e pela **união do merge** entre PCs. Revincular
o mesmo funcionário pela interface limpa o tombstone. Sem isto, funcionários com
código de escala "trabalhado" (código vazio inclusive) no dia do feriado eram
re-vinculados automaticamente.

### Transporte dos tombstones no Firebase

`holidayTombstones` e `workedLinkTombstones` trafegam **aninhados** dentro do nó
`tombstones` do RTDB (`__holidayTombstones` / `__workedLinkTombstones`). Não criar
novos nós de topo sob `sistemaRH`: o deploy (`--only hosting`) NÃO publica as
regras do Database, então um nó não previsto nas regras de produção pode ter a
escrita negada (`permission_denied`).

## Vínculo automático anulado pela escala (REGRA FIXA)

Vigente desde 2026-10-30, a pedido do usuário ("se na escala marca folga, não
deve aparecer na relação de feriados").

O auto-vínculo só CRIA vínculo quando a escala marca o dia do feriado como
trabalhado — e nunca o apaga depois. Se a folga é trocada e a escala do dia
passa a marcar não trabalhado (FOLGA, DOM, FÉRIAS, atestado, licença...), o
vínculo **automático e sem nenhuma compensação** deixa de aparecer em toda a
relação de feriados — Histórico, cards do Dashboard, modal CO, contador "Auto
escala" e relatório PDF —, antes e depois da data do feriado.

- Função única: `isAutoLinkVoidedByScale` (js/data.js), aplicada dentro de
  `isWorkedEntryVisibleInHistory`. Não criar filtro paralelo em outra tela.
- **Nada é apagado:** o registro continua na base; se a escala voltar a marcar
  trabalho, o vínculo reaparece sozinho.
- **Não se aplica** a vínculo manual, com `historyOverride`, ou com qualquer
  compensação (`compensationDate`, `scheduledCoDate`, `scaleCoDate`, CO ligado):
  esses continuam visíveis com o alerta "Escala indica folga" — há decisão do
  usuário a tomar (ex.: CO já gozado para um feriado em que ele folgará).
- Mês sem escala lançada (`monthHasScaleData`, agora em js/data.js) não anula.

Cobertura: `scripts/verify-feriados-escala-folga.mjs`.

## Auto-vínculo da escala (guarda anti-regressão)

`syncAutoHolidaysWorkedForMonth` cria vínculos automáticos de feriado para
funcionários ativos com código de escala "trabalhado" no dia (código vazio conta
como trabalhado). Regra fixa:

- **Nunca CRIAR** auto-vínculo para feriado cujo **prazo de compensação (120 dias)
  já passou** (nasceria Vencido). Auto-vínculo overdue é ruído e não é compensável.
- A guarda **só bloqueia criação** — nunca apaga vínculo já existente.
- Casos reais de trabalho em feriado já vencido entram por **cadastro manual**
  (não passa pela guarda).

Função: `getHolidayCompensationDueDate` em `js/scale-rules.js`. Teste:
`scripts/verify-auto-vinculo-vencido-guard.mjs`. Ver PROJECT_HISTORY.md → 2026-08-06 (3).

### Feriados futuros (2026-11-30)

- Mês **passado** sem escala lançada: não auto-vincula (trava `monthHasScaleData`).
- Mês **atual ou futuro** sem escala lançada: o padrão do cadastro é a escala
  planejada — auto-vincula quem trabalha no dia (`AppData.monthUsesScaleForHolidays`).
- Quem está de **folga** (fixa, 2ª folga, domingo, férias, ausência) no dia do
  feriado **não** é vinculado — decisão do usuário.
- `AppData.syncFutureHolidayAutoLinks` roda no boot (app.js) nos meses com
  feriado de hoje em diante, nas 2 empresas. Só CRIA; respeita tombstones e
  feriado excluído; nunca altera vínculo existente.
- A anulação pela escala (`isAutoLinkVoidedByScale`) continua só em mês com
  escala lançada.

Teste: `scripts/verify-feriados-futuros-autovinculo.mjs`.

## Salvaguarda ao validar em produção (processo do agente)

> Regra-mãe: **"Imutabilidade dos dados já registrados"** (topo deste arquivo).

Ao validar uma correção/melhoria ao vivo em produção:

- A validação deve ser **somente leitura** sempre que possível.
- **Não executar** rotinas que gravam na base como parte do teste — em especial
  `runScaleIntegrations`/recompute de escala, que dispara o auto-vínculo e pode
  **materializar dados** (ex.: pendências Vencidas) que não existiam.
- Para exercitar lógica que grava, usar **fixtures**/`scripts/verify-*.mjs`
  (sandbox), nunca a base de produção.
- Rodar `npm test` + `npm run validate` antes de qualquer deploy. Desde
  2026-08-10 o `validate` roda **todas** as suítes (inclusive os
  `scripts/verify-*.mjs`) mesmo quando uma falha, e só então reprova — leia o
  resumo final, não só a última linha da saída. Para focar: `npm run validate <termo>`.
- Ao criar um `scripts/verify-*.mjs`, cadastre-o em `SUITES` de
  `scripts/run-validate.mjs`. Fora da lista o script apodrece sem ninguém notar
  (o runner avisa, mas não reprova).
- **Fixture com data fixa é dívida.** Qualquer dado de teste sujeito a prazo
  (feriado × 120 dias de compensação, janela de 24h de exclusão) deve ser
  relativo a `todayISO()`. Fixtures datadas já quebraram a suíte sozinhas, sem
  nenhuma mudança de código.

## CO e Feriados

O código CO deve se vincular somente a feriados pendentes do próprio funcionário.

O modal CO deve filtrar por:
- employeeId
- empresa
- status Pendente ou Vencido
- não compensado
- não vinculado a outro CO

Nunca mostrar feriados pendentes de outro funcionário.

## Feriados específicos

Padroeira de Búzios:
- data correta: 26/07

Nunca usar 21/05 para Padroeira de Búzios.

Se aparecer 21/05, corrigir:
- seeds
- defaults
- localStorage
- Firebase
- migrações
- geração automática

## Ausências

Ausências incluem:
- férias
- atestado
- licença
- outros afastamentos

Ausência deve refletir:
- Escala de Folga
- Vale-transporte
- Dashboard
- Informações Contador

## Informações Contador

Deve respeitar:
- empresa selecionada
- mês
- ano
- funcionários da empresa
- ausências
- férias
- VT
- feriados quando aplicável

PDF e impressão devem usar os mesmos filtros exibidos na tela.

### Lançamentos do Contador

Campos de horas (Hora Extra, Hora Extra Noturna e Ad. Noturno) usam digitação livre no formato
`HH:MM`, aceitando de `00:00` até `200:00`. Não usar mais lista suspensa
(`input type="time"`), que limitava a 23:59.

### Folga trabalhada no Contador (desde 2026-12-01)

Pedido do usuário: "mude para FT, pode implementar a melhoria do relatório de
folga trabalhada, aproveita e cria na aba informações ao contador (tanto em
lançamentos quanto e resumo a opção de folga trabalhada)".

- Campo **"Folga Trabalhada (dias)"** (`folgaTrabalhada`, número inteiro) no
  pop-up "+ Lançamento", na grade de Lançamentos (logo após Falta), no Resumo
  e no PDF, com total. Lançamentos antigos sem o campo ficam como "—".
- **A Escala é só lida** (`ContadorModule.getFolgasTrabalhadas`, via
  `AppData.getScaleCode`): FT (e FP antigo) do mês por funcionário, com as
  datas fora da regra da cl. 7ª marcadas com `*`.
- **Pop-up:** ao escolher o funcionário mostra "Escala do mês: N folga(s)
  trabalhada(s) (FT) — datas". Se o campo ainda não foi lançado, sugere N
  (o operador confere e salva); valor já lançado nunca é sobrescrito.
- **Lançamentos:** aviso "Folga trabalhada (FT) a conferir" com quem tem FT na
  Escala não lançada ou diferente do lançado.
- **Resumo e PDF:** relatório "Folgas trabalhadas (FT) — mês": funcionário,
  dias na Escala, datas, dias lançados e situação (Confere / Diverge da
  Escala / Não lançado), com totais e nota da Súmula 146.
- Valor em R$ do pagamento em dobro não é calculado (fica com a folha).

Cobertura: `scripts/verify-contador-folga-trabalhada.mjs` (navegador, módulos
reais) e `scripts/verify-contador-lancamento-popup.mjs`.

### Líquidos dos Contracheques (desde 2026-12-04)

Pedido do usuário: sub-aba para lançar o valor líquido do contracheque de cada
funcionário no mês, com total e PDF; no mês 11/2026 só entra quem foi
admitido até o mês (ex.: Ana Paula de Santana, admitida em 03/12, não aparece
em novembro).

- Dados: `companies[x].contadorLiquidos = { "aaaa-mm": [{ employeeId, valor, updatedAt }] }`
  — mesmo merge dos Lançamentos (`mergeLancamentosMaps`, newer-wins por
  funcionário). No Firebase trafega aninhado em `ferias/<empresa>/__contadorLiquidos`
  (sem nó novo de topo).
- **Quem aparece no mês** (`ContadorModule.isOnPayrollForMonth`): admissão até
  o mês (aceita ISO e dd/mm/aaaa) e, se inativo, desligado no próprio mês ou
  depois (mesma regra da Escala). Quem já tem valor gravado nunca some: aparece
  marcado "fora do mês".
- Nome e função vêm do Cadastro (`employeeId`); só o valor é digitado. Salva
  ao sair do campo, só do funcionário editado. Campo apagado grava 0 (nunca
  `null`). Formatos aceitos: 1.234,56 / 1234,56 / 1234.56.
- Total (R$) e contagem de lançados ao vivo; Imprimir / PDF em A4 retrato com
  a mesma lista da tela e o total.

Cobertura: `scripts/verify-contador-liquidos.mjs` (navegador + sync).

## Proteção de lançamentos existentes (REGRA FIXA)

> Detalhamento por módulo e regras de teste: ver
> **"Imutabilidade dos dados já registrados"** no topo deste arquivo.

Qualquer alteração de melhoria, refatoração, migração ou correção:

- NUNCA pode apagar, excluir ou alterar um lançamento já efetuado.
- NUNCA pode resetar, limpar ou sobrescrever a base de lançamentos existente.
- Deve preservar integralmente o histórico já salvo (localStorage e Firebase).
- Mudanças de formato/validação (ex.: campos de horas) aplicam-se apenas a
  novos lançamentos e edições feitas pelo próprio usuário, mantendo os valores
  antigos legíveis e válidos.

Exceção única: exclusão ou edição explícita feita pelo próprio usuário na
interface (botões de editar/excluir), sempre com confirmação. Nenhuma rotina
automática pode descartar dados sem ação direta do usuário.

## Registro obrigatório no histórico (REGRA FIXA)

Toda alteração de melhoria, correção, refatoração ou nova funcionalidade que
chegar a commit DEVE ser registrada em `PROJECT_HISTORY.md`, automaticamente,
como parte do fluxo de trabalho — sem depender de pedido do usuário.

Procedimento padrão a cada entrega:

1. Adicionar uma entrada datada (`## AAAA-MM-DD — <título>`) no topo do
   `PROJECT_HISTORY.md`, logo abaixo do cabeçalho.
2. Descrever: o que mudou, arquivos afetados, motivo/causa raiz, testes
   executados e commits relacionados.
3. Fazer esse registro ANTES ou no MESMO commit das alterações (nunca deixar
   o histórico defasado em relação ao código já commitado).
4. Nunca apagar nem reescrever entradas antigas do histórico — apenas
   acrescentar novas (o histórico é append-only).

Esta regra vale para todas as sessões e para qualquer agente que trabalhe no
projeto.

## Dashboard

Dashboard deve usar a mesma base oficial dos módulos.

Cards não podem divergir das tabelas.

## Persistência

Nunca salvar apenas dados filtrados.

Sempre salvar base completa.

Ao carregar dados padrão, verificar antes se já existem dados salvos.

Migrações devem preservar dados antigos.

## Firebase / localStorage

Firebase e localStorage devem fazer merge seguro.

Nunca sobrescrever dados recentes com dados antigos.

Nunca recriar dados incorretos já corrigidos.

## Perfis de acesso ao banco (REGRA DE SEGURANÇA) — desde 2027-01-02

O banco é compartilhado com outros sistemas. **Fonte oficial das regras:**
`projetos/chezpitu-firebase/database.rules.json`; o arquivo daqui é só cópia e
**nunca** se publica deste projeto (o banco guarda também o EPI).

| Perfil (dado no Portal → Gestão de Acessos) | Lê | Grava |
|---|---|---|
| Administrador | tudo | tudo |
| Módulo RH (`rhEscrita`) | tudo | tudo |
| Módulo EPI (`rhCadastro`) | empresas e funcionários | nada |
| Módulo Comissões (`rhCadastro`, `rhCargos`) | empresas, funcionários, cargos | nada |
| Outras contas | nada | nada |

- Ninguém apaga `funcionarios` ou `empresas` inteiros pelo navegador.
- `js/auth.js` aplica a mesma condição no login (`hasRhAccess`): mudou a regra,
  mude lá. Cobertura: `scripts/verify-acesso-rh.mjs`.

## Acessos às abas (REGRA DE SEGURANÇA) — desde 2027-01-02

- O Portal decide quem entra no RH; a tela **Acessos** (só administrador) decide
  quais abas cada login enxerga. Sem registro = vê todas. Administrador vê tudo.
- Gravado em `sistemaRHAcesso/{uid}`, fora de `sistemaRH`: as regras do banco só
  deixam o administrador gravar. **Não mover para a base do RH** (qualquer
  usuário do RH poderia liberar abas para si).
- Fonte única: `AppAccess.canSee` (`js/access.js`), aplicada em `render`
  (`js/app.js`). Sem conferir a permissão, nada abre. Aba nova no menu entra
  sozinha na tela e começa escondida para quem já tem permissão definida.
- Backup (base inteira) só aparece para quem vê todas as abas.
- **Limite conhecido:** esconde telas, não separa dados. Quem tem o módulo RH
  ainda lê e grava a base inteira pelas regras do banco.
- Cobertura: `scripts/verify-acesso-abas.mjs`.

## Sessão: senha, inatividade e limpeza ao sair (REGRA DE SEGURANÇA) — desde 2027-01-02

- **Senha a cada 90 dias** (e no primeiro acesso), política do grupo:
  `js/politica-senha.js` é CÓPIA de `projetos/chezpitu-firebase/hosting/shared/`;
  não editar aqui. O sistema não abre até a troca.
- **Inatividade:** 30 min sem uso em todas as abas (`IDLE_MINUTES`,
  `js/session.js`), com aviso 1 min antes. Vale também para navegador fechado sem
  Sair.
- **Ao sair**, a cópia da base no navegador é apagada — exceção autorizada pelo
  usuário à regra "nunca resetar localStorage". Só apaga com tudo confirmado pelo
  servidor (`AppData.isLocalCacheSynced`); com pendência, a cópia fica e é
  enviada na próxima entrada. Nada é apagado no Firebase. Não afrouxar.
- **Nada é enviado antes da primeira leitura do servidor** (`remoteLoaded`,
  `js/firebase-sync.js`): computador limpo com internet lenta gravaria listas
  vazias por cima da base. Não remover.
- Cobertura: `scripts/verify-acesso-rh.mjs`, `verify-sync-chaves.mjs` [17] e [18].

## Chaves do Firebase (REGRA FIXA)

O Realtime Database **recusa** chave que contenha `.` `#` `$` `/` `[` `]` ou
caractere de controle — e a recusa é **síncrona** (`ref.update()` lança). Uma
única chave inválida derruba a sincronização inteira daquele computador.

Portanto:

1. **Toda chave montada com texto do usuário** (nome de feriado, nome de pessoa,
   nome de empresa, qualquer campo digitável) passa obrigatoriamente por
   `ImportUtils.escapeRtdbKey`. `normalizeSearchText` **não serve** para isso:
   ele só tira acento e caixa.
2. Ao introduzir o escape numa chave que já existe em produção, incluir sempre:
   **migração não-destrutiva** da chave antiga (preservando o valor / o
   `deletedAt` maior) e **leitura tolerante** (aceitar a chave nova e a legada).
   Nunca descartar registro por mudança de grafia de chave.
3. Valor `undefined`, `NaN` e `Infinity` também são recusados. Campo opcional vai
   com fallback (`|| ""`), nunca cru.
4. `js/firebase-sync.js` mantém a rede de segurança (`sanitizeForRtdb`) que
   escapa/omite o que escapou das regras acima e **registra erro no console** —
   ela é a última linha de defesa, não a primeira. Console limpo é o esperado.
5. Nenhum envio pode mandar `null` num nó por não ter o dado: `null` **apaga** o
   nó no servidor. Nó ausente simplesmente não é enviado.

Cobertura: `scripts/verify-sync-chaves.mjs` (inclui uma guarda que monta um
estado completo com texto perigoso em todos os campos digitáveis e exige payload
limpo **antes** da rede de segurança).
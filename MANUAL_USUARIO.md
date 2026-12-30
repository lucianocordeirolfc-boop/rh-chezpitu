# Manual do Usuário — Sistema RH Chez Pitu

Guia rápido e objetivo para o uso diário do sistema de Gestão de Pessoal.

Acesso: **https://chez-pitu-rh.web.app**

---

## 1. Primeiros passos

1. Abra o endereço do sistema no navegador.
2. Faça login com seu usuário e senha.
3. No topo da tela você verá:
   - **Abas de empresa:** `Chez Pitu` e `Pengold`.
   - **Status de sincronização:** "Sincronizado" (dados salvos na nuvem).
   - **Versão:** ex. `v2026.06.10.02 | PRODUÇÃO` (clique para ver detalhes).

### O selo de sincronização

| O que aparece | O que significa |
|---|---|
| **Sincronizado** | Tudo salvo na nuvem e visível nos outros computadores. |
| **Sincronizando…** | Enviando agora. Some em segundos. |
| **Offline — cache local** | Sem internet. Pode continuar trabalhando: o sistema guarda no computador e envia sozinho quando a conexão voltar. |
| **Erro de sincronização** | O envio falhou. Passe o mouse no selo para ver o motivo. Se não resolver sozinho, avise o suporte. |
| **⚠ relógio ... atrasado/adiantado** | A data/hora **deste computador** está errada em relação ao servidor. Seus dados continuam corretos (o sistema usa a hora do servidor), mas vale acertar a data/hora do Windows. |

> **Importante:** tudo o que você vê e edita pertence à **empresa selecionada na aba**. Antes de lançar qualquer informação, confirme se a aba correta está ativa.

---

## 2. Trocar de empresa

Clique na aba **Chez Pitu** ou **Pengold** no topo.
Todo o sistema (escala, feriados, vale-transporte, etc.) passa a mostrar os dados daquela empresa. Nada é apagado ao trocar de aba.

---

## 3. Menu de módulos

Logo abaixo das abas, use o menu horizontal para navegar:

| Módulo | Para que serve |
|---|---|
| **Dashboard** | Visão geral: total de funcionários, pendências e alertas. |
| **Cadastro de Funcionários** | Incluir, editar e consultar funcionários. |
| **Cargos e Salários** | Funções da empresa com salário, CBO e comissões. |
| **Quadro de Vagas** | Vagas em aberto, painel, recrutamento e admissões. |
| **Escala de Folga** | Montar a escala mensal de trabalho e folgas. |
| **Ausências** | Registrar férias, atestados e faltas. |
| **Recibo de Vale Transporte** | Gerar o recibo mensal de VT. |
| **Controle de Feriados** | Controlar feriados trabalhados e compensações. |
| **Informações do Contador** | Lançamentos e relatórios para o contador. |

---

## 4. Cadastro de Funcionários

1. Abra **Cadastro de Funcionários**.
2. Clique em **+ Novo funcionário**.
3. Preencha nome, setor, cargo, data de admissão e demais dados.
4. **Salvar**.

O funcionário é cadastrado na **empresa da aba ativa**. O cadastro é a fonte oficial de empresa, setor e cargo.

**Alterar folga não mexe no passado:** ao mudar a **folga fixa**, os **domingos de folga** ou a **2ª folga**, a mudança vale **a partir da data em que você salva**. Os dias anteriores (escala, VT e feriados) ficam exatamente como estavam.

**CPF que já possui cadastro:** ao digitar um CPF já cadastrado, o sistema avisa, mesmo que o cadastro anterior esteja **inativo** ou na outra empresa. Só é possível salvar marcando **Confirmo que é uma nova admissão**: é criado um cadastro separado e o anterior, com seu histórico, não muda. Se for a mesma admissão, cancele e use o cadastro que já existe. A tela também avisa quando há dois cadastros **ativos** com o mesmo CPF sem essa confirmação.

**Alterar horários (todos de uma vez):** na Lista de funcionários, clique em **Alterar horários**. Escolha a data em **Vale a partir de**, use **Todos +1 hora** / **Todos −1 hora** ou digite o novo horário na linha, desmarque quem não deve mudar e clique em **Aplicar novos horários**. Vale para os ativos da empresa da aba (repita na outra empresa). Os meses anteriores da Escala continuam com o horário antigo; se a troca for no meio do mês, a Escala mostra os dois, com a data. Trocar o horário no cadastro de um funcionário vale a partir de hoje.

O **Cargo** é escolhido em lista suspensa com as funções de **Cargos e Salários** da empresa. Ao escolher a função, o **CBO**, o **salário**, a **gratificação** e a **insalubridade** aparecem preenchidos e **não podem ser alterados no cadastro** — mudam só em Cargos e Salários. Cargo antigo que ainda não está em Cargos e Salários continua salvo e aparece com o aviso "não cadastrada em Cargos e Salários". Enquanto a empresa não tiver nenhuma função cadastrada, vale a lista antiga com **➕ Cadastrar novo cargo**.

A planilha do **Exportar Excel** ganhou no fim as colunas **CBO**, **Salário (Cargos e Salários)**, **Insalubridade (%)**, **Base insalubridade**, **Valor insalubridade** e **Gratificação**.

**Exportar Excel:** o botão **Exportar Excel**, na Lista de funcionários, baixa uma planilha `.xlsx` com **todos** os funcionários da empresa da aba ativa (ativos e inativos, sem considerar os filtros da tela). Cada linha é um funcionário e cada coluna um campo do cadastro: empresa, razão social, CNPJ, ID interno, nome, CPF, CTPS, cargo, setor, status, admissão, desligamento, folga fixa (vigente e agendada), horário, domingos de folga, VT diário, origem, observações e datas de cadastro/atualização. CPF e CTPS saem como texto (zeros à esquerda preservados); datas e VT saem como data e valor reais do Excel. A exportação apenas lê os dados — nada é alterado.

---

## 4.1 Cargos e Salários

Cada empresa tem as suas funções. Duas sub-abas:

- **Funções e Salários:** função, CBO (0000-00), salário e comissões.
  - Uma função tem **um único salário**: não existem duas funções com o mesmo nome (maiúsculas, acentos e espaços não contam).
  - **CBO repetido:** se o CBO já estiver em outra função, o sistema **avisa** qual é a função e pergunta se deseja atribuir o mesmo CBO mesmo assim. Confirmando, a função é salva (fica registrado quem confirmou) e a tabela mostra "⚠ também em …". Níveis da mesma função (Cozinheiro I e Cozinheiro II, Recepcionista Júnior e Sênior) dividem o CBO sem aviso.
  - **Gratificação:** valor em R$, no mesmo formato do salário. Aparece na tabela, no pop-up do funcionário (somente leitura), no Exportar Excel e nos relatórios; as mudanças ficam no histórico.
  - Toda mudança de salário fica no **histórico** da função.
  - **Funcionários ativos:** o número mostra os ativos da função; embaixo aparece "+1 inativo" / "+N inativos" quando houver desligados vinculados (passe o mouse para ver o total).
  - **Insalubridade:** em **Editar**, escolha *Não*, um grau da CLT (mínimo 10%, médio 20%, máximo 40%) ou *Outro percentual (CCT/laudo)* e informe o valor. Ao lado, informe o **Salário base para cálculo** (ex.: salário mínimo ou piso da categoria): o sistema mostra na hora o **valor da insalubridade** (base × percentual). Percentual, base e valor aparecem na tabela, no pop-up do funcionário (somente leitura) e no Exportar Excel; as mudanças ficam no histórico da função.
- **Comissões:** Taxa de Serviço Bar, Taxa de Serviço Frigobar, Comissão Ocupação, Walk-in, Extensão de Diária e PL Anual — cada uma com um campo para explicar como funciona. Em *Funções e Salários* você marca (lista suspensa) quais comissões cada função recebe. É possível criar comissões novas. As comissões e suas explicações são **por empresa**: escreva a explicação com a empresa certa selecionada.

**Padronizar e importar do cadastro:** traz os cargos já usados no Cadastro de Funcionários (ativos e inativos) com a grafia padrão sugerida — por exemplo "GARÇON" → "Garçom", "Enc. De Manutenção" → "Encarregado de Manutenção", "SUB GERENTE" → "Subgerente". Você pode ajustar cada nome (dois grupos com o mesmo nome viram uma só função). Nada é gravado antes da confirmação, que mostra cada grafia alterada. A grafia antiga fica guardada no histórico do funcionário. Depois, preencha CBO e salário em **Editar**.

**Relatório PDF:** o botão **Relatório PDF** abre a escolha das seções — *Funções e salários* (com a folha estimada de salário + gratificação + insalubridade), *Comissões* (só as comissões que alguma função da empresa recebe, cada uma com as funções marcadas nela) e *Funcionários por função* (opção de incluir inativos). Na janela de impressão, escolha **Salvar como PDF**.

**Excluir função** só é possível sem funcionários vinculados (ativos ou inativos) e sem vaga em andamento; ao confirmar, a função sai da lista na hora (a tela de Cargos não tem Lixeira; o sistema guarda uma cópia interna, recuperável por suporte técnico).

## 4.2 Quadro de Vagas

Separado por empresa (aba superior), baseado na planilha "Controle de Vagas" do RH. Quatro sub-abas:

| Sub-aba | Conteúdo |
|---|---|
| **Vagas em aberto** | Função (de Cargos e Salários, com o CBO), setor, quantidade, contrato, motivo, data de abertura, prioridade e prazo, status, gestor solicitante, **escolaridade**, **atribuições do cargo**, **requisitos obrigatórios**, **desejáveis** e **diferenciais**, e observações/próxima ação. Cada vaga aparece em um cartão (ao lado da prioridade e do status, o **tipo**: *Fixo* ou *Temporário*, vindo do Tipo de contrato — campo obrigatório; Editar/Excluir no topo; textos em blocos, com quebra de linha). Ao escolher a função, o formulário mostra, só para leitura, o **salário**, a **gratificação**, a **insalubridade** e a **remuneração total** da função (vêm de Cargos e Salários e não são gravados na vaga — se o salário da função mudar, a vaga mostra o novo valor); o cartão e o Relatório PDF também mostram o salário. Numa vaga nova, ao escolher a função, o sistema sugere a escolaridade, as atribuições e os requisitos da última vaga dessa função — revise antes de salvar. Concluídas e canceladas ficam ocultas até marcar "Mostrar concluídas/canceladas". **Fases do processo seletivo** (em Editar): data de *Vaga divulgada*, *Realização de entrevistas*, *Candidato selecionado* (com o nome do selecionado), *Encaminhado para ASO* e *Registro na contabilidade*. O cartão mostra a linha do tempo (fases cumpridas em verde, a próxima em destaque), a fase atual e o selecionado. É só acompanhamento: o **Status** da vaga continua escolhido por você. |
| **Painel RH** | Indicadores calculados das tabelas: vagas cadastradas, em andamento, urgentes, concluídas, posições previstas e em aberto, candidatos em processo, admissões em andamento e admitidos; vagas por status, **vagas em andamento por fase do processo seletivo** e posições por setor. |
| **Recrutamento e Seleção** | Candidatos por vaga: contato, situação, data e **horário da entrevista**, parecer, feedback enviado e observações. Com a situação **Agendado**, a entrevista aparece como etiqueta no cartão da vaga (📅 "Entrevista · Nome · 25/11 às 09:00"; destaque quando é hoje; aviso "passou — atualizar situação" quando a data já passou; "+N" se houver mais de uma; clique abre esta sub-aba). |
| **Admissões** | Nome, contato, função, vaga (a lista mostra **só as vagas da função escolhida**; escolhendo a vaga primeiro, a função é preenchida sozinha) e as **etapas do processo**, cada uma com a sua data: Documentos recebidos, ASO agendado para, ASO liberado, Documentação enviada à contabilidade e Início. O cartão mostra a linha do tempo (etapas cumpridas em verde, a próxima em destaque) e a situação é atualizada sozinha. Concluídas todas as etapas aparece **Cadastrar funcionário →**, que abre o cadastro completo em Cadastro de Funcionários já com nome, função, setor e data de admissão (= início); complete CPF, CTPS, folgas e VT e salve — a admissão fica concluída e conta como admitido da vaga. |

Exclusões vão para a **Lixeira** da tela e podem ser restauradas.

**Relatório PDF** (botão ao lado das sub-abas): escolha *Painel RH*, *Vagas* (opção de incluir concluídas/canceladas), *Recrutamento e Seleção* e *Admissões*. Sai em folha deitada (paisagem); na janela de impressão escolha **Salvar como PDF**.

---

## 5. Escala de Folga

1. Abra **Escala de Folga** e selecione o **mês/ano**.
2. A grade abre **somente para consulta**. Clique em **✎ Editar escala**.
3. Para cada dia, escolha o código do funcionário (trabalho, F, D, CO etc.).
   A célula alterada fica com contorno tracejado pêssego: ainda **não foi
   gravada**.
4. Clique em **Salvar escala**. **Cancelar** descarta tudo o que não foi salvo.
   Trocar de mês, de empresa ou de módulo com alterações pendentes pergunta
   antes de descartar.

**Copiar anterior** e **Limpar mês** ficam dentro da edição e também só valem
depois do **Salvar escala**. Férias e ausências registradas pelos quadros da
escala continuam sendo gravadas na hora (são cadastros de Férias/Ausências).

### Observações da escala impressa

Abaixo da grade fica o campo **Observações da escala impressa**. O texto é
salvo automaticamente para aquela **empresa e mês** (até 400 caracteres, com
contador) e sai no quadro **OBSERVAÇÕES** da folha ao clicar em **Imprimir**.
Também pode ser editado na **Prévia**. Não mexe em nenhuma marcação da escala e
não depende de **Editar/Salvar escala**. Textos longos saem com letra menor
para caber inteiros na folha (que continua em 1 página).

### Folha impressa com as cores da tela

A folha impressa sai com as **mesmas cores da grade da tela** (F azul-marinho,
D laranja, Férias verde, CO amarelo, Atestado roxo, Falta vermelho, turnos em
azul/verde-água). Domingo e feriado aparecem no cabeçalho (vermelho / âmbar) e
como faixa no topo do dia, sem esconder o código. A legenda mostra a amostra de
cada cor. Se sair sem cores, marque **Gráficos de fundo** nas opções de
impressão do navegador.

### Regra da escala 5x2 (EC 141/2026)
- A partir da semana de **21/12/2026** (primeira semana completa depois de
  16/12/2026), cada funcionário precisa de **2 folgas por semana**
  (domingo a sábado). Contam **F** (folga) e **D** (folga de domingo);
  **CO não conta** como folga semanal.
- A escala **só é salva** se todos os funcionários da empresa cumprirem a regra.
  Se faltar folga para alguém, abre um aviso como: *Funcionário André Justo de
  Barros — falta 1 folga semanal (semana de 21/12/2026 a 27/12/2026)*. Nada é
  gravado até corrigir.
- O nome de quem não cumpre aparece marcado em vermelho na grade
  ("⚠ falta folga (5x2)") e a faixa acima da grade mostra o resumo.
- Semana com férias, atestado, licença ou suspensão, e semana de admissão ou
  desligamento, não é cobrada.
- A semana que atravessa dois meses é cobrada no mês em que termina (sábado).

### 2ª folga semanal (5x2)
- No **Cadastro de Funcionários**, clique em **Sugerir 2ª folga (5x2)**. O
  sistema sugere, por setor, a 2ª folga de cada um: no máximo 2 do mesmo setor
  de folga no dia, evitando sexta e sábado, nunca no dia da folga fixa.
- Marque **Domingos alternados** para as funcionárias: elas folgam 2 domingos por
  mês, quinzenais (1º e 3º ou 2º e 4º — CLT art. 386) e **3 no mês com 5
  domingos (1º, 3º e 5º)**; nessas semanas o
  domingo já é a 2ª folga. Quem não tinha domingo de folga recebe um.
- A 2ª folga pode ser no **domingo** — vale **todos os domingos**. Para quem
  tem folga fixa no sábado o sistema sugere o domingo (fim de semana inteiro).
- Ajuste a 2ª folga de alguém se quiser e clique em **Aplicar ao cadastro**.
- A escala passa a lançar a 2ª folga sozinha, a partir de 21/12/2026 (ou da
  próxima segunda-feira). **Meses passados não mudam.**
- **Domingo de folga tira uma folga da semana (desde 03/01/2027):** a
  semana vai de domingo a sábado. Com domingo de folga, a escala não lança a
  **primeira folga depois do domingo**, seja a fixa ou a 2ª. Ex.: folga no
  domingo 03/01 e folgas na quarta e na quinta → sai a quarta 06/01. Não perde nada quem só tem uma folga na semana
  além do domingo, nem quem tem **Domingos alternados** marcado no cadastro.
  Domingo lançado à mão na escala não tira folga sozinho: ajuste à mão.
- A 2ª folga também pode ser escolhida no formulário de cada funcionário.
- A Escala avisa (sem impedir salvar) quando mais de 2 do mesmo setor estão de
  folga no mesmo dia.

### Home Office (HO)
Lance o código **HO** no dia em que o funcionário trabalha de casa. Vale como
**dia trabalhado** em tudo (feriado, folgas, dias seguidos); a única diferença é
que o dia **não entra no vale-transporte** do mês.

### Compensar feriado trabalhado (CO)
1. No dia em que o funcionário vai compensar, lance o código **CO**.
2. Abre um quadro para escolher **qual feriado** está sendo compensado.
3. Selecione o feriado e confirme.

> Só aparecem no quadro os feriados em que **aquele funcionário** está vinculado como tendo trabalhado (ver seção 7). Após vincular o CO, o feriado sai da lista.

> **Aviso de feriado que ainda não aconteceu:** se o feriado escolhido cai **depois** do dia do CO (ex.: CO em 03/12/2026 ligado a Finados 02/11/2027), a opção aparece marcada "ainda não aconteceu" e o quadro mostra um aviso em amarelo — sugerindo o feriado de mesmo nome já ocorrido, se ele estiver na lista. É **só aviso**: dá para confirmar normalmente se a compensação antecipada estiver correta. O mesmo aviso aparece no **Controle de Feriados** ao digitar uma data de compensação anterior ao feriado (a data é gravada normalmente).

---

### Cobertura obrigatória e domingos intercalados (desde 01/12/2026)
- Quando o titular de um posto **não trabalha** no dia (folga, domingo, CO,
  férias, atestado, licença, falta), alguém da mesma empresa precisa estar na
  escala com o **código do posto** naquele dia. Senão, ao clicar em **Salvar
  escala**, aparece "Escala não salva — regra de segurança não cumprida" com os
  dias pendentes, e nada é gravado.
- Postos: Fernando Conceição **NM**, Carlos Andrey **NR**, Rosana Freitas
  **MR**, Catherina Vitória **TR**, André Justo **TM**.
- **Fernando (NM) e Carlos Andrey (NR):** sem cobertura aparece só um **alerta**
  ("cobertura sem código — só aviso") e a escala **pode ser salva**. Os demais
  postos continuam impedindo salvar.
- O posto fica no cadastro, campo **Posto com cobertura obrigatória** (vale a
  partir da data em que salvar). Ao **inativar** um titular, o sistema pergunta
  **quem assume o posto** — a regra passa a valer para essa pessoa.
- **Rosana:** domingos de folga sempre intercalados. Dois domingos seguidos
  trabalhados (inclusive na virada do mês) impedem salvar a escala.

---

## 6. Ausências (Férias, Atestados, Faltas)

1. Abra **Ausências**.
2. Clique em **+ Nova ausência** (ou no botão correspondente ao tipo).
3. Escolha o funcionário, o tipo e o período.
4. **Salvar**.

A ausência reflete automaticamente na Escala e no cálculo do Vale Transporte.
Para alterar, use o botão **Editar** na linha do registro.

---

## 7. Controle de Feriados

Tela para registrar **quem trabalhou em um feriado** e acompanhar a compensação.

### Cadastrar um feriado
1. Clique em **+ Cadastrar feriado**.
2. Informe nome, data, tipo e **Vale para**.
3. **Salvar feriado**.

**Vale para:** feriado de lei (Nacional, Estadual, Municipal) e de convenção
coletiva (**Categoria (CCT)**, ex.: Dia do Hoteleiro 29/07) vale para **as duas
empresas** — é o padrão. "Interno" vale só para a empresa da aba. Cada empresa
recebe o seu registro do feriado; os funcionários vinculados continuam separados
por empresa. Feriado novo criado ao vincular funcionários ou por importação
também passa a existir nas duas empresas (sem vínculos na outra).

**Feriado faltando na outra empresa:** em **Gerenciar feriados**, o botão
**+ Pengold** / **+ Chez Pitu** aparece quando o feriado ainda não existe na
outra empresa. Ele só acrescenta o feriado (sem vínculos); nada é apagado.

### Vincular um funcionário a um feriado (manual)
Use quando o funcionário trabalhou em um feriado e precisa compensar.

1. Clique em **+ Vincular funcionário a feriado** (no topo da tela, ao lado de "+ Cadastrar feriado").
2. No modal, escolha:
   - **Feriado** (entre os cadastrados da empresa);
   - **Funcionário** (entre os ativos da empresa).
3. A **data trabalhada** é preenchida automaticamente pela data do feriado.
4. Clique em **Salvar vínculo**.

O vínculo nasce com status **Pendente** e origem **Manual**.
A partir daí, o feriado fica disponível para compensação (código CO) na Escala daquele funcionário.

> **Regras de segurança:** vincula apenas o funcionário escolhido (nunca todos). Se o funcionário já estiver vinculado àquele feriado, o sistema avisa e não cria duplicado.

### Feriado cadastrado não se exclui
- Feriado já cadastrado **não pode ser excluído**. Para corrigir nome ou data, use **Editar**.
- Para tirar um funcionário de um feriado, use **Excluir vínculo** na linha dele. A confirmação mostra funcionário, feriado e situação (e avisa se já houver compensação).
- **Troca de folga no feriado:** se a escala do dia do feriado passar a marcar folga (FOLGA, DOM, FÉRIAS, atestado...), o vínculo **automático sem compensação** deixa de aparecer sozinho na relação de feriados (antes e depois da data) e volta se a escala voltar a marcar trabalho. Nada é apagado.
- **Escala indica folga:** vínculo manual ou já compensado (CO lançado) continua aparecendo com a etiqueta vermelha **Escala: …** e entra no indicador **Escala indica folga**. Se o funcionário não trabalhou, use **Excluir vínculo** (e reveja o CO); se trabalhou, corrija a escala.
- Todo vínculo excluído vai para a **Lixeira** (botão **Lixeira (N)** no topo da tela) e pode ser **restaurado** com status e compensação. A Lixeira também existe no Cadastro de Funcionários e em Férias/Ausências.

### Incluir um feriado anterior ao Corpus Christi (retroativo)
Use quando precisar registrar um feriado de início do ano (ex.: **Ano Novo**, **Carnaval**, **Quarta-feira de Cinzas**, **Tiradentes**, **São Jorge**) — datas anteriores ao Corpus Christi.

1. Em **Controle de Feriados**, clique em **+ Cadastrar feriado**.
2. Informe **nome**, **data** (ex.: `01/01` para Ano Novo, `18/02` para Quarta-feira de Cinzas) e **tipo**.
3. Clique em **Salvar feriado**. O feriado já aparece na lista da empresa ativa.
4. Agora vincule quem trabalhou: clique em **+ Vincular funcionário a feriado**, escolha o **feriado** recém-criado e o **funcionário**, e clique em **Salvar vínculo**.

> **Por que antes dava erro?** Em versões anteriores, ao recalcular a escala dos primeiros meses o sistema vinculava sozinho todos os funcionários a qualquer feriado retroativo, e depois acusava "funcionário já vinculado". Isso foi corrigido:
> - meses **sem escala preenchida** (jan/fev/mar) **não** vinculam ninguém automaticamente;
> - se existir um vínculo automático antigo, ao salvar o vínculo manual o sistema **confirma e converte para Manual** (não duplica e não apaga nada).
>
> Ano Novo (01/01), Quarta-feira de Cinzas (18/02), Semana Santa, Tiradentes (21/04) e São Jorge (23/04) de 2026 já vêm pré-cadastrados. **Carnaval (16–17/02)** e **Dia do Trabalho (01/05)**, se necessários, podem ser cadastrados manualmente pelo passo acima.

### Acompanhar a compensação
A tabela "Histórico de feriados" mostra cada vínculo com:
- status (Pendente, Agendado, Compensado, Vencido);
- barra de prazo (120 dias para compensar);
- data de compensação prevista.

Use os filtros e as abas (Pendentes, Vencidos, Alertas) para localizar rapidamente.

### Imprimir / gerar PDF do relatório de feriados
1. Aplique os filtros desejados (ex.: **Funcionário = Cristiane**).
2. Clique em **Imprimir / PDF** (botão azul à direita do título **Histórico de feriados**, logo acima dos filtros) e escolha:
   - **Conteúdo:** *Ambos*, *Somente feriados trabalhados* ou *Somente projeção*;
   - **Formato** (aparece quando há mais de um funcionário): *Arquivo único*, *Arquivo único — uma página por funcionário* ou *Um PDF por funcionário*.
3. Clique em **Gerar PDF** e, na janela de impressão, escolha **Salvar como PDF** (o nome do arquivo já vem sugerido).

No formato **Um PDF por funcionário** aparece a lista dos funcionários: clique em **Gerar PDF** em cada um (ou em **Gerar próximo**). Cada clique abre uma janela de impressão com o nome do funcionário no arquivo; os já gerados ficam marcados com ✓. O sistema lembra a última escolha enquanto a página estiver aberta.

O relatório traz, para cada funcionário filtrado:
- **Feriados trabalhados** — os que já passaram, com prazo, dias restantes, data de compensação e status;
- **Projeção — próximos feriados** — os feriados cadastrados de hoje em diante e a previsão lida da escala:
  *Trabalha (pela escala)*, *Provável trabalho (escala não lançada)*, *Não trabalha (folga/férias/ausência)* ou *Lançado* (feriado futuro já registrado: compensado, compensação agendada ou a compensar). Folga tirada **antes** do feriado aparece como **antecipada**;
- quadro de resumo: trabalhados até hoje, futuros já lançados, previstos pela escala e o **saldo a compensar** (passados + futuros);
- rodapé com empresa, data de emissão e **Página X de Y**.

> Os filtros de status, prazo e compensação valem para os feriados trabalhados; a projeção respeita os filtros de funcionário, setor, feriado e busca por nome. Gerar o relatório **não altera nenhum dado**.

---

## 8. Recibo de Vale Transporte

1. Abra **Recibo de Vale Transporte**.
2. Selecione o mês/ano.
3. O sistema calcula os dias trabalhados (descontando folgas, férias, atestados e dias de CO).
4. Ajuste descontos manuais se necessário.
5. Imprima ou gere o PDF.

---

## 9. Informações do Contador

Tela com os lançamentos e o resumo para envio ao contador, sempre referente à **empresa da aba ativa**. Use o botão de impressão/PDF para gerar o relatório.

### Líquidos dos Contracheques

Na sub-aba **Líquidos dos Contracheques**, escolha o mês e digite o valor líquido de cada funcionário (ex.: `1.234,56`). O valor é salvo ao sair do campo; **Enter** passa para o próximo. O rodapé mostra o **total** e quantos já foram lançados. **Imprimir / PDF** gera a lista com o total (A4 em pé).

**13º salário:** a partir de 2026, o seletor de mês dos Líquidos traz também **Novembro 13** (13º — 1ª parcela, logo após Novembro) e **Dezembro 13** (13º — 2ª parcela, logo após Dezembro). Cada parcela tem seus próprios valores (não mistura com o líquido mensal de novembro/dezembro) e lista os funcionários da folha do mês correspondente. Essas opções existem só na sub-aba Líquidos.

Só aparecem os funcionários **admitidos até o mês** escolhido (quem foi admitido em 03/12 não aparece em novembro) e, no caso de inativos, até o mês do desligamento.

---

## 10. Versão do sistema

No canto superior direito aparece a versão atual, ex.: `v2026.06.16.01 | PRODUÇÃO`.

- **PRODUÇÃO** = site oficial na internet.
- **LOCAL** = arquivo aberto direto no computador (uso de teste).

Clique na versão para ver detalhes (data da publicação, ambiente, último commit).

> Se algo parecer desatualizado após uma novidade, atualize a página com **Ctrl + F5** para carregar a versão mais nova.

---

## 11. Boas práticas

- ✅ Confirme sempre a **aba da empresa** antes de lançar dados.
- ✅ Aguarde o status **"Sincronizado"** antes de fechar o sistema.
- ✅ Use **Editar** para corrigir registros (não recadastre).
- ❌ Não há necessidade de "salvar tudo": o sistema salva automaticamente.
- ❌ Nenhum dado é apagado ao trocar de empresa, mês ou módulo.

---

*Dúvidas ou problemas: anote a versão exibida no cabeçalho e descreva o passo onde ocorreu.*

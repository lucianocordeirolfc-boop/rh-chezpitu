2026-12-30 (6) - Aprovacao: 20261230.03 aprovada pelo usuario ("tudo certo"); passado conferido, 0 diferencas ate 31/12/2026

2026-12-30 (5) - Escala: Domingos alternados nao perde folga da semana (20261230.03)
- [REGRA] Com "Domingos alternados" marcado, o domingo de folga nao tira folga (Rosana, Nayra)

2026-12-30 (4) - Aprovacao: 20261230.02 aprovada pelo usuario ("tudo certo")

2026-12-30 (3) - Escala: semana de domingo a sabado (20261230.02)
- [CORRECAO] Domingo de folga tira a primeira folga DEPOIS dele (Edna: domingo 03/01 tira 06/01)
- [REGRA] 5x2 semanal (abr/2027 em diante) contada de domingo a sabado

2026-12-30 (2) - Aprovacao: 20261230.01 aprovada pelo usuario ("tudo certo")

2026-12-30 - Escala: domingo de folga tira a folga mais proxima (20261230.01)
- [REGRA] Semana com domingo de folga: a folga mais proxima do domingo (fixa ou 2a) nao e lancada, a partir de 04/01/2027
- [TESTE] verify-domingo-tira-folga-proxima.mjs (19)

2026-12-29 (2) - Aprovacao: 20261229.01 aprovada pelo usuario ("tudo certo e resolvido")

2026-12-29 - Cadastro: CPF repetido so com nova admissao confirmada (20261229.01)
- [NOVO] Avisa que o CPF ja possui cadastro (ativo ou inativo, nas duas empresas) e exige confirmar nova admissao
- [CORRECAO] Cadastro novo com CPF existente nao sobrescreve mais o registro antigo
- [NOVO] Aviso no Cadastro quando ha dois ativos com o mesmo CPF sem confirmacao
- [DADO] Dayanna (Pengold), com autorizacao: cadastro duplicado unificado; o repetido ficou inativo
- [TESTE] verify-cpf-repetido.mjs (26)

2026-12-28 (2) - Aprovacao: 20261228.01 aprovada pelo usuario ("tudo certo aprovado")

2026-12-28 - Cadastro: Alterar horarios em lote (20261228.01)
- [NOVO] Botao Alterar horarios: +1h, -1h ou digitado, a partir da data escolhida
- [REGRA] Horario com historico: escalas passadas (tela e impressao) mantem o horario da epoca
- [TESTE] verify-horarios-sem-retroativo.mjs (28)

2026-12-18 (2) - Aprovacao: 20261218.01 aprovada pelo usuario ("tudo certo aprovado")

2026-12-18 - Escala: codigo HO Home Office (20261218.01)
- [NOVO] HO = dia trabalhado em todas as regras, sem vale-transporte no dia
- [DADO] Ana Paula Demartini Furlan (Pengold), com autorizacao: 15/11 compensado em 06/08 e 20/11 em 08/12
- [TESTE] verify-home-office.mjs

2026-12-07 (2) - Aprovacao: 20261207.01 aprovada pelo usuario ("tudo aprovado")

2026-12-07 (1) - Quadro de Vagas: salario da funcao na vaga (20261207.01)
- [NOVO] Formulario da vaga mostra salario, gratificacao, insalubridade e remuneracao total da funcao (somente leitura)
- [NOVO] Cartao da vaga mostra o salario ao lado do CBO; Relatorio PDF traz salario e remuneracao
- [REGRA] Nada e gravado na vaga: o salario vem sempre de Cargos e Salarios
- [TESTE] verify-cargos-vagas-ui.mjs (108)

2026-12-06 (6) - Aprovacao: 20261206.03 aprovada pelo usuario ("aprovado")

2026-12-06 (5) - Escala/Feriados: aviso de compensacao antes do feriado (20261206.03)
- [NOVO] Seletor do CO marca "ainda nao aconteceu" e avisa quando o feriado cai depois do dia do CO (sugere o homonimo ja ocorrido)
- [NOVO] Controle de Feriados avisa ao digitar data de compensacao anterior ao feriado
- [REGRA] So aviso, nunca bloqueia
- [TESTE] verify-co-feriado-futuro.mjs

2026-12-06 (4) - Aprovacao: 20261206.01 e .02 aprovadas pelo usuario ("aprovado"); correcao do CO da Mariana confirmada

2026-12-06 (3) - Contador/Liquidos: seletor de mes sem corte (20261206.02)
- [CORRECAO] "Novembro 13" / "Dezembro 13" apareciam cortados ("Novembr") na caixa do mes
- [TESTE] verify-contador-liquidos.mjs

2026-12-06 - Contador/Liquidos: 13o salario (20261206.01)
- [NOVO] Seletor dos Liquidos com "Novembro 13" (13o 1a parcela) e "Dezembro 13" (13o 2a parcela), todo ano a partir de 2026
- [REGRA] Cada parcela com valores proprios; folha do mes de referencia; meses mensais intactos
- [TESTE] verify-contador-liquidos.mjs

2026-12-04 (8) - Aprovacao: 20261204.03 e .04 aprovadas pelo usuario ("aprovado")

2026-12-04 (7) - Impressao: nome da empresa maior nos Liquidos e na Relacao de VT (20261204.04)
- [VISUAL] Nome da empresa 13pt em negrito (Resumo do Contador nao muda)
- [TESTE] verify-vt-relacao.mjs

2026-12-04 (6) - Vale-transporte: Imprimir relacao + Liquidos centralizados (20261204.03)
- [NOVO] Botao "Imprimir relacao" no Vale-transporte: valores de VT por funcionario + total (A4 retrato)
- [AJUSTE] Impressao dos Liquidos dos Contracheques centralizada na horizontal da A4
- [TESTE] verify-vt-relacao.mjs

2026-12-04 (4) - Aprovacao: 20261204.02 aprovada pelo usuario ("ok aprovado")

2026-12-04 (3) - Contador/Liquidos: colunas mais proximas (20261204.02)
- [AJUSTE] Tabela de Liquidos com largura pelo conteudo na tela e no PDF
- [TESTE] verify-contador-liquidos.mjs

2026-12-04 - Aprovacao: 20261204.01 aprovada pelo usuario ("ok aprovado")

2026-12-04 - Contador: sub-aba Liquidos dos Contracheques (20261204.01)
- [NOVO] Valor liquido do contracheque por funcionario/mes (nome e funcao do Cadastro), total e Imprimir/PDF (A4 retrato)
- [REGRA] So entra quem foi admitido ate o mes; inativo ate o mes do desligamento; valor gravado nunca some
- [TESTE] verify-contador-liquidos.mjs

2026-12-01 (20) - Aprovacao: 20261201.09 aprovada pelo usuario ("tudo aprovado")

2026-12-01 (19) - Quadro de Vagas: tipo Fixo / Temporario no cartao (20261201.09)
- [NOVO] Etiqueta do tipo ao lado da prioridade e do status (CLT (fixo) = Fixo; Temporario), vagas existentes e futuras
- [REGRA] Tipo de contrato obrigatorio no formulario da vaga
- [TESTE] verify-cargos-vagas-ui.mjs

2026-12-01 (18) - Aprovacao: 20261201.08 aprovada pelo usuario ("tudo certo, aprovado")

2026-12-01 (16) - Escala impressa: nome maior e folha mais alta (20261201.08)
- [VISUAL] Nome do funcionario maior (coluna 40mm, 6,6pt); cabecalho, observacoes/assinatura e legenda compactos
- [REMOVIDO] Quadro "Instrucoes" da folha impressa
- [NOVO] Linhas crescem para ocupar a folha quando sobra altura (max. 9mm)
- [TESTE] verify-escala-folgas-mes.mjs (folha real)

2026-12-01 (17) - Aprovacao: 20261201.07 aprovada pelo usuario ("esta aprovado o processo seletivo")

2026-12-01 (15) - Quadro de Vagas: fases do processo seletivo (20261201.07)
- [NOVO] Cada vaga registra a data de: divulgada, realizacao de entrevistas, candidato selecionado (com nome), encaminhado para ASO e registro na contabilidade
- [NOVO] Linha do tempo no cartao da vaga, Painel RH por fase e coluna "Fase do processo" no relatorio PDF
- [REGRA] So acompanhamento: Status da vaga continua manual; Admissoes inalteradas
- [TESTE] verify-quadro-vagas.mjs e verify-cargos-vagas-ui.mjs

2026-12-01 (13) - Aprovacao: 20261201.06 aprovada pelo usuario ("tudo certo")

2026-12-01 (12) - Escala impressa: nome completo + "Folgas: X de 9" (20261201.06)
- [VISUAL] Folha impressa: coluna de nomes 34mm, nome completo (ate 2 linhas), letras e linhas menores
- [NOVO] "Folgas: X de N" abaixo do nome na impressao (meses do termo aditivo)
- [TESTE] verify-escala-folgas-mes.mjs e verify-print-escala.mjs (nome longo sem corte)

2026-12-01 (11) - Aprovacao: 20261201.05 aprovada pelo usuario ("tudo certo, aprovado")

2026-12-01 (10) - Escala: linha das datas sempre visivel (20261201.05)
- [VISUAL] Ao rolar a pagina ou a escala, a linha das datas fica no topo ate a ultima linha da escala e depois sai junto
- [TESTE] scripts/verify-escala-cabecalho-fixo.mjs

2026-12-01 (8) - Aprovacao: 20261201.04 aprovada pelo usuario ("tudo certo aprovado")

2026-12-01 (7) - Escala: folga retirada nao volta ao abrir (20261201.04)
- [CORRECAO] Dia devolvido ao "Automatico" (ou "Limpar mes") guarda marca de exclusao; a sincronizacao nao traz mais a folga antiga de volta (caso Andre Justo 22/12)
- [TESTE] scripts/verify-escala-automatico-sync.mjs

2026-12-01 (5) - Aprovacao: 20261201.03 aprovada pelo usuario ("tudo certo, aprovado")

2026-12-01 (4) - Escala: contador "Folgas: X de 9" na linha do funcionario (20261201.03)
- [NOVO] Meses do Termo Aditivo (dez/2026 a mar/2027): cada funcionario mostra as folgas do mes contra o minimo (9; 8 em fevereiro; proporcional com ferias)
- [VISUAL] Verde = cumprido, vermelho = falta, azul = dez/2026 (transicao); dica detalha F/D, FT e o que falta
- [REGRA] So exibicao; acompanha o rascunho da edicao; fora do termo volta a marca semanal 5x2

2026-12-01 (3) - Aprovacao: 20261201.01 e 20261201.02 aprovadas pelo usuario ("tudo certo, aprovado")

2026-12-01 (2) - Contador: folga trabalhada (FT) + FP renomeado para FT (20261201.02)
- [ALTERACAO] Codigo da folga trabalhada/paga (cl. 7a) passa a ser FT; FP continua aceito como nome antigo
- [NOVO] Informacoes Contador: campo "Folga Trabalhada (dias)" em Lancamentos, pop-up, Resumo e PDF
- [NOVO] Pop-up mostra as FT da Escala e sugere a quantidade; aviso "FT a conferir" na aba Lancamentos
- [NOVO] Relatorio "Folgas trabalhadas (FT)" no Resumo e no PDF: Escala x lancado, situacao e totais

2026-12-01 - Escala: Termo Aditivo CCT 2026/2027 (cl. 6a e 7a) (20261201.01)
- [REGRA] De 01/12/2026 a 31/03/2027 as folgas sao contadas no mes: 9 (meses de 30/31 dias) e 8 (fevereiro), cobrado desde jan/2027; CO nao conta; dispensa proporcional
- [REGRA] Maximo de 6 dias seguidos sem folga na vigencia do termo (5 fora dela)
- [NOVO] Codigo FP (folga paga, cl. 7a): dia trabalhado que conta no total do mes na Alta Temporada, 1 por semana
- [ALERTA] Faixa "Folgas do mes" na Escala e aviso no Salvar (nada bloqueia); fora do termo volta a 5x2 semanal

2026-11-30 (15) - Aprovacao: 20261130.08 e 20261130.09 aprovadas pelo usuario ("tudo certo")

2026-11-30 (14) - Feriados: data unica de compensacao tambem na sincronizacao (20261130.09)
- [CORRECAO] Computador com copia antiga ressuscitava data de compensacao apagada/trocada e o mesmo dia ficava compensando 2 feriados (caso Evania 10/09): agora a data informada por ultimo vence
- [NOVO] Aviso no Controle de Feriados: "Mesma data de compensacao em 2 feriados" com funcionario, data e feriados (so aviso; correcao caso a caso)
- [REGRA] Entrada continua recusando data ja usada por outro feriado (Escala, Controle de Feriados, importacao)
- [DADO] Evania: 07/09 compensado em 10/09 (CO da escala religado); 12/11 sem data (Pendente) - autorizado
- Arquivos: js/data.js, js/feriados.js, css/style.css, scripts/verify-compensacao-merge.mjs, scripts/run-validate.mjs, PROJECT_RULES.md
- verify-compensacao-merge 24/24; npm test 47/47; npm run validate aprovada

2026-11-30 (13) - Feriados: operador e data da compensacao (regra de seguranca) (20261130.08)
- [NOVO] Controle de Feriados mostra, na linha do funcionario, quem informou a data de compensacao (lancou/alterou/removeu), quando e por onde (Escala (CO), Controle de Feriados, Importacao)
- [REGRA] Regra de seguranca fixa (CLAUDE.md / PROJECT_RULES.md); criar vinculo e rotinas automaticas nao registram operador; compensacao antiga fica "Operador nao registrado" (nada inventado)
- [SYNC] Registro preservado no merge entre computadores e no Firebase
- [APROVACAO] 20261130.07 aprovada pelo usuario ("TUDO CERTO")
- Arquivos: js/data.js, js/feriados.js, css/style.css, scripts/verify-feriados-operador.mjs, scripts/run-validate.mjs, CLAUDE.md, PROJECT_RULES.md
- verify-feriados-operador 19/19; npm test 47/47; npm run validate aprovada

2026-11-30 (12) - Hotfix: sistema lento ao abrir (20261130.07)
- [CORRECAO] Auto-vinculo de feriados futuros travava a abertura (~22 s): agora le a escala so nos dias de feriado (1,9 s, mesmo resultado) e roda 8 s depois da tela aberta, 1x por dia por computador
- Arquivos: js/scale-rules.js, js/app.js
- verify-feriados-futuros-autovinculo 25/25; npm test 47/47; npm run validate aprovada

2026-11-30 (11) - Feriados futuros: auto-vinculo pelo padrao do cadastro (20261130.06)
- [CORRECAO] Feriados de 2027 da Pengold sem nenhum funcionario vinculado: mes futuro sem escala lancada usa o padrao do cadastro (folga fixa, domingos, 2a folga, ferias); mes passado sem escala continua travado
- [NOVO] Ao abrir o sistema, cria os vinculos que faltam nos meses com feriado de hoje em diante (as 2 empresas); so cria, respeita exclusoes e nao mexe em vinculo existente
- [REGRA] Quem esta de folga no dia do feriado nao e vinculado (decisao do usuario)
- [PROTECAO] Feriado excluido (isDeleted) nao recebe auto-vinculo
- [DIAGNOSTICO] Claudiana: aviso 5x2 da semana 21-27/12 vem do 21/12 lancado como trabalho; nada alterado
- Arquivos: js/data.js, js/scale-rules.js, js/app.js, scripts/verify-feriados-futuros-autovinculo.mjs, scripts/run-validate.mjs, PROJECT_RULES.md
- verify-feriados-futuros-autovinculo 25/25; npm test 47/47; npm run validate aprovada

2026-11-30 (9) - Escala: folha impressa com as cores e o formato de celula da tela (20261130.05)
- [MELHORIA] Folha impressa igual a grade da web: cabecalho navy + borda pessego, domingo vermelho-escuro, feriado ambar, setor pessego, cores nitidas dos codigos (F, D, FER, CO, AT, FALTA, MM..NR)
- [CORRECAO] Domingo/feriado apagavam a cor do codigo na folha (FER/F/MR num domingo saiam rosa); agora faixa no topo da celula, como na tela
- [MELHORIA] Legenda impressa com amostra de cor de cada codigo; Pengold com o mesmo visual (navy + pessego)
- [APROVACAO] 20261130.04 (observacoes da escala impressa) aprovada pelo usuario
- So cores: geometria/auto-fit de 1 pagina intactos (8 a 48 funcionarios testados)
- Arquivos: css/escala-print.css, css/style.css (comentario), js/escala.js (legenda), js/manual.js, MANUAL_USUARIO.md, PROJECT_RULES.md, scripts/verify-print-escala-cores.mjs, scripts/run-validate.mjs
- verify-print-escala-cores 52/52; npm test 47/47; npm run validate 47/47
- [APROVACAO] 20261130.05 aprovada pelo usuario em 2026-11-30

2026-11-30 (8) - Escala: observacoes da escala impressa pelo sistema (20261130.04)
- [NOVO] Campo "Observacoes da escala impressa" abaixo da grade (e na Previa): salvo automaticamente por empresa + mes, sai no quadro OBSERVACOES da folha
- [AJUSTE] Ate 400 caracteres com contador; na impressao a fonte da caixa diminui ate o texto caber inteiro (folha segue em 1 pagina)
- [SYNC] companies[x].scaleNotes { "aaaa-mm": { text, updatedAt } }, no Firebase aninhado em ferias/{empresa}/__scaleNotes (sem no novo de topo, mesmo padrao do __rh); merge newer-wins por mes; base antiga carrega sem o campo
- Arquivos: js/data.js, js/firebase-sync.js, js/escala.js, css/style.css, js/manual.js, MANUAL_USUARIO.md, scripts/verify-escala-observacoes.mjs, scripts/run-validate.mjs
- verify-escala-observacoes 46/46; npm test 47/47; npm run validate 46/46

2026-11-30 (6) - Botao Backup: base completa em .json (20261130.03)
- [NOVO] Botao "Backup" no cabecalho baixa /sistemaRH inteiro do Firebase (somente leitura); offline usa a copia local com aviso
- [MANUAL] Secao 10.1 "Backup da base"
- [REGRA] Restaurar nunca por Import JSON/PUT na raiz; backup automatico do Firebase nao sera ativado (decisao do usuario)
- Arquivos: js/backup.js, index.html, js/manual.js, scripts/verify-backup.mjs, scripts/run-validate.mjs
- verify-backup 20/20; npm test 47/47; npm run validate 45/45

2026-11-30 (3) - Feriados: REGRA IMUTAVEL - feriado ja compensado nao se apaga (20261130.02)
- [REGRA] Vinculo compensado nao se exclui, nao perde/troca data nem CO da escala, nao sai por tombstone/merge; bloqueia excluir funcionario
- [TELA] Controle de Feriados mostra "Compensado" (cadeado) no lugar de "Excluir vinculo" e do campo de data
- [DADO] Fernando: CO 23/08 religado ao Trabalhador 01/05 (autorizado)
- Arquivos: js/data.js, js/feriados.js, scripts/verify-feriado-compensado-imutavel.mjs, verify-lixeira.mjs, verify-compensacao-unica.mjs
- verify-feriado-compensado-imutavel 28/28; npm test 47/47; npm run validate 44/44

2026-11-30 (1) - Escala: domingo adicional 5x2 so com "Domingos alternados" (20261130.01)
- [CORRECAO] Caso Claudiana: cadastro com 3o domingo e regime alternado desmarcado trazia tambem o 4o domingo (27/12) na escala
- [REGRA] 2 domingos no mes so com "Domingos alternados" marcado; sem ele, adicional so para quem nao tem domingo no cadastro (max. 1); historico gravado intacto
- Arquivos: js/data.js, scripts/verify-domingo-extra-sem-alternado.mjs, scripts/run-validate.mjs
- verify-domingo-extra-sem-alternado 11/11; npm test 47/47; npm run validate 43/43

2026-11-29 (12) - Escala: alerta de compensacao de feriado sem CO + correcoes de CO (20261129.07)
- [NOVO] Painel "Compensacao de feriado sem CO na escala": dia em que o feriado registra a compensacao mas a escala mostra outro codigo (so aviso)
- [AJUSTE] Seletor do CO oferece o feriado ja compensado naquele dia, para religar pela tela
- [DADO] CO religado (autorizado): Edna 16/11, Tatiane 19/11, Catherina 09/06, Cristiane 10/06, Jefferson 10/06 (Chez Pitu); Andre Elias 10/06, Hyorram 21/06 (Pengold)
- Arquivos: js/data.js, js/escala.js, scripts/verify-compensacao-sem-co.mjs, scripts/run-validate.mjs
- verify-compensacao-sem-co 23/23; npm test 47/47; npm run validate 42/42

2026-11-29 (10) - Escala: 2a folga 5x2 entra quando passaria de 5 dias seguidos (20261129.06)
- [CORRECAO] Semana com domingo de folga: a 2a folga 5x2 tambem e lancada quando, sem ela, o funcionario passaria de 5 dias seguidos sem folga (caso Rosana 28/12/2026)
- [REGRA] Nao retroativo (desde 21/12/2026); lancamento manual no dia prevalece; nenhum dado gravado muda
- Arquivos: js/data.js, scripts/verify-segunda-folga.mjs, verify-folga-sexto-dia.mjs, verify-cobertura-domingos.mjs
- npm test 47/47; npm run validate 41/41

2026-11-29 (9) - Escala: salvar sempre - todas as regras viram so alerta (20261129.05)
- [AJUSTE] 5x2, domingos intercalados, cobertura de posto (TR/TM/MR/NM/NR) e folga no 6o dia nao impedem mais salvar; aparecem como aviso na mensagem "Escala salva com avisos" e nas faixas da tela
- [CORRECAO] Rosana 21-27/12 com 1 folga: a escala salva (com aviso da 5x2)
- [REMOVIDO] Pop-ups "Escala nao salva" (5x2 e regra de seguranca)
- Arquivos: js/escala.js, scripts/verify-escala-editar-salvar.mjs, verify-cobertura-domingos-ui.mjs, verify-escala-5x2.mjs, verify-folga-sexto-dia.mjs
- npm test 47/47; npm run validate 41/41

2026-11-29 (7) - Escala: alerta de folga no 6o dia - max. 5 dias seguidos sem folga (20261129.04)
- [NOVO] Faixa "Atencao - folga no 6o dia" na escala e aviso no salvar quando ha mais de 5 dias seguidos sem F/D (so aviso, nao bloqueia)
- [REGRA] 5x2 (2 folgas por semana) continua bloqueando; CO/FALTA nao sao folga semanal; ferias/atestado/licenca/suspensao zeram a contagem; desde 21/12/2026
- [DIAGNOSTICO] Rosana 21-27/12: bloqueio correto da 5x2 (folga fixa/2a folga do cadastro)
- Arquivos: js/scale-5x2.js, js/escala.js, scripts/verify-folga-sexto-dia.mjs
- verify-folga-sexto-dia 30/30; npm test 47/47; npm run validate 41/41

2026-11-29 (5) - Escala: cobertura de Fernando (NM) e Carlos Andrey (NR) apenas alerta (20261129.03)
- [AJUSTE] Postos NM e NR: sem cobertura mostram faixa de alerta e a escala pode ser salva (aviso na mensagem de salvo); a regra segue o posto
- [REGRA] TR, TM, MR e domingos intercalados da Rosana continuam bloqueando
- Arquivos: js/data.js, js/scale-rules.js, js/escala.js, js/manual.js, scripts/verify-cobertura-domingos*.mjs
- verify-cobertura-domingos 65/65; verify-cobertura-domingos-ui 26/26; npm test 47/47; npm run validate 40/40

2026-11-29 (3) - Escala: domingos alternados, cobertura obrigatoria e domingos intercalados da Rosana (20261129.02)
- [REGRA] Campo "Domingos alternados" (antes "2 domingos/mes - regime feminino"): par intercalado 1o+3o ou 2o+4o; em mes com 5 domingos folga no 1o, 3o e 5o (desde dez/2026, nao retroativo)
- [REGRA] Salvar escala bloqueado quando o titular do posto (Fernando NM, Carlos Andrey NR, Rosana MR, Catherina TR, Andre TM) nao trabalha e ninguem esta com o codigo de cobertura (desde 01/12/2026)
- [REGRA] Rosana: 2 domingos seguidos trabalhados (inclusive na virada do mes) bloqueiam o salvamento
- [NOVO] Cadastro: campo "Posto com cobertura obrigatoria"; ao inativar o titular, o pop-up pergunta quem assume o posto; Exportar Excel coluna AF
- Arquivos: js/data.js, js/scale-rules.js, js/escala.js, js/funcionarios.js, js/scale-5x2.js, js/manual.js, scripts/verify-cobertura-domingos*.mjs
- verify-cobertura-domingos 60/60; verify-cobertura-domingos-ui 22/22; npm test 47/47; npm run validate 40/40

2026-11-29 (1) - Cadastro: 2a folga fixa - 2 folgas fixas por semana (20261129.01)
- [NOVO] Campo "2a folga fixa" no cadastro (ex.: Jessica, sabado + domingo toda semana, independente da 5x2); vale a partir da data da alteracao, nada para tras muda
- [REGRA] Com 2a folga fixa vigente, a 2a folga da 5x2 e os domingos adicionais nao se aplicam; sugestao 5x2 nao grava o funcionario; nao pode repetir a folga fixa
- [AJUSTE] Exportar Excel: coluna AE "2a folga fixa" (no fim) e coluna X "Nao se aplica (2 folgas fixas)"; CSV da escala mostra as duas folgas; manual atualizado
- Arquivos: js/data.js, js/funcionarios.js, js/escala.js, js/manual.js, scripts/verify-segunda-folga-fixa.mjs, scripts/verify-exportar-excel.mjs, scripts/run-validate.mjs
- verify-segunda-folga-fixa 23/23; verify-exportar-excel 49/49; npm test 47/47; npm run validate 38/38

2026-11-23 (1) - Feriados: data de compensacao unica por funcionario (20261123.01)
- [REGRA] Mesma data de compensacao nao pode servir a dois feriados diferentes do mesmo funcionario; aviso cita o feriado que ja usa a data (tabela, formulario de vinculo, CO da Escala, importacao)
- [CORRECAO] Trocar o feriado de um CO ja lancado desfaz o vinculo anterior (causa da duplicidade)
- [DADOS] Corrigidas as compensacoes de Carlos Mathews e Andre Elias (Pengold), com autorizacao
- Arquivos: js/data.js, js/feriados.js, scripts/verify-compensacao-unica.mjs, scripts/run-validate.mjs
- verify-compensacao-unica 29/29; npm test 47/47; npm run validate 37/37

2026-11-22 (11) - Manual atualizado (20261122.13)
- [DOC] Manual do sistema e MANUAL_USUARIO: comissoes por empresa, relatorio so com comissoes vinculadas, exclusao de funcao sem Lixeira, +N inativos; TEST_CHECKLIST de Cargos
- Arquivos: js/manual.js, MANUAL_USUARIO.md, TEST_CHECKLIST.md
- npm test 47/47; npm run validate 36/36

2026-11-22 (10) - Cargos: coluna de ativos com +N inativo(s) (20261122.12)
- [AJUSTE] Abaixo do numero de ativos aparece "+1 inativo" / "+N inativos" (antes "N no total"); nada quando nao ha inativos
- Arquivos: js/cargos.js, scripts/verify-cargos-vagas-ui.mjs
- verify-cargos-vagas-ui 90/90; npm test 47/47; npm run validate 36/36

2026-11-22 (9) - Cargos e Salarios sem botao Lixeira (20261122.11)
- [AJUSTE] Tela de Cargos sem o botao Lixeira; funcao excluida sai da lista na hora, confirmacao e aviso sem mencionar Lixeira. Copia continua guardada internamente (regra fixa)
- Arquivos: js/cargos.js, js/manual.js, scripts/verify-cargos-vagas-ui.mjs
- verify-cargos-vagas-ui 86/86; npm test 47/47; npm run validate 36/36

2026-11-22 (8) - Relatorio de Cargos: so comissoes vinculadas a empresa (20261122.10)
- [CORRECAO] Secao Comissoes do relatorio de Cargos e Salarios lista so as comissoes que alguma funcao da empresa recebe, cada uma com as funcoes marcadas; sem nenhuma, aviso. Tela de Comissoes segue com todas
- [DADOS] Com autorizacao: Camareira (Chez Pitu) trocada de Taxa de Servico Bar para Frigobar; explicacoes de Bar, Ocupacao e PL Anual copiadas para a Pengold
- Arquivos: js/rh-reports.js, scripts/verify-rh-reports.mjs
- npm test 47/47; npm run validate 36/36

2026-11-22 (7) - Admissao: vaga amarrada a funcao (20261122.09)
- [CORRECAO] Nova admissao mostrava todas as vagas apos escolher a funcao. Agora so as vagas da funcao ("Nenhuma vaga para esta funcao" quando nao houver); trocar a funcao limpa vaga de outra; vaga escolhida antes preenche a funcao; gravacao recusa vaga de outra funcao
- Arquivos: js/quadro-vagas.js, js/rh-catalog.js
- npm test 47/47; npm run validate 36/36

2026-11-22 (6) - Admissoes por etapas; cadastro do funcionario so ao concluir (20261122.08)
- [NOVO] Admissao com a data de cada etapa: documentos recebidos, ASO agendado, ASO liberado, documentacao enviada a contabilidade e inicio; linha do tempo no cartao; situacao atualizada pelas etapas
- [NOVO] Concluidas todas as etapas, "Cadastrar funcionario" abre o Cadastro de Funcionarios completo ja preenchido (nome, funcao, setor, admissao = inicio); ao salvar, a admissao e concluida e vinculada
- [NOTA] Nova admissao nao cria funcionario (evita aparecer na Escala/VT antes de comecar). Admissoes antigas mantem a situacao
- Arquivos: js/rh-catalog.js, js/quadro-vagas.js, js/funcionarios.js, js/rh-reports.js, css/rh-catalog.css, js/manual.js
- npm test 47/47; npm run validate 36/36

2026-11-22 (5) - Vagas em aberto: etiqueta de entrevista agendada (20261122.07)
- [NOVO] Candidato com situacao "Agendado" vira etiqueta no topo do cartao da vaga (linha de Editar/Excluir): data e horario, "Hoje" em destaque, data passada em alerta, +N; clique abre Recrutamento e Selecao
- [NOVO] Candidato com horario da entrevista (opcional), tambem na tabela R&S e no PDF
- Arquivos: js/rh-catalog.js, js/quadro-vagas.js, js/rh-reports.js, css/rh-catalog.css, js/manual.js
- npm test 47/47; npm run validate 36/36

2026-11-22 (4) - Vagas em aberto: dados do cartao em uma so linha (20261122.06)
- [CORRECAO] Escolaridade caia sozinha numa segunda linha (grade cabia 7 colunas). Agora 8 colunas fixas: Setor, Quantidade, Contrato, Motivo, Abertura, Prazo, Gestor e Escolaridade na mesma linha; telas estreitas 2x4, celular 4x2
- Arquivos: css/rh-catalog.css, js/quadro-vagas.js, scripts/verify-cargos-vagas-ui.mjs
- npm test 47/47; npm run validate 36/36

2026-11-22 (3) - Vagas em aberto: CBO menor, Urgente maior, quantidade sem admitidos (20261122.05)
- [MELHORIA] Cartao da vaga: CBO em fonte menor; prioridade "Urgente" maior; Quantidade so com o numero (admitidos no Painel RH e no PDF)
- Arquivos: js/quadro-vagas.js, css/rh-catalog.css, scripts/verify-cargos-vagas-ui.mjs
- npm test 47/47; npm run validate 36/36

2026-11-22 (2) - Quadro de Vagas: escolaridade, atribuicoes, requisitos e cartoes (20261122.04)
- [NOVO] Vaga com escolaridade (lista), atribuicoes do cargo e requisitos obrigatorios, desejaveis e diferenciais; vaga nova sugere o perfil da ultima vaga da mesma funcao
- [CORRECAO] Vagas em aberto: observacao longa em linha reta espremia Editar/Excluir - vagas agora em cartoes (acoes no topo, textos em blocos com quebra de linha)
- [MELHORIA] Relatorio PDF do Quadro de Vagas com escolaridade e perfil da vaga
- Arquivos: js/rh-catalog.js, js/quadro-vagas.js, js/rh-reports.js, css/rh-catalog.css, js/manual.js
- npm test 47/47; npm run validate 36/36

2026-11-22 - Cargos e Salarios, Quadro de Vagas, insalubridade, gratificacao e relatorios PDF (20261122.01 a .03)
- [NOVO] Aba Cargos e Salarios por empresa: funcao, CBO, salario, gratificacao, insalubridade e comissoes (lista suspensa); sub-aba Comissoes (Taxa de Servico Bar, Taxa de Servico Frigobar, Comissao Ocupacao, Walk-in, Extensao de Diaria, PL Anual) com explicacao editavel
- [REGRA FIXA] Uma funcao = um salario (nome unico por empresa). CBO ja usado por outra funcao: aviso + confirmacao do usuario (niveis da mesma funcao, Cozinheiro I/II, sem aviso)
- [NOVO] "Padronizar e importar do cadastro": traz os cargos do Cadastro com grafia padrao (GARCON -> Garcom, Enc. -> Encarregado...), so grava com confirmacao; grafia antiga em roleHistory
- [MELHORIA] Cadastro de Funcionarios: Cargo vem de Cargos e Salarios; salario, gratificacao, CBO e insalubridade somente leitura (nunca gravados no funcionario). Exportar Excel ganha colunas Y a AD
- [NOVO] Insalubridade na funcao: graus CLT (10/20/40%) ou percentual proprio, salario base para calculo e valor (base x %), com historico
- [NOVO] Aba Quadro de Vagas por empresa (base: planilha Controle de Vagas): Vagas em aberto, Painel RH, Recrutamento e Selecao, Admissoes; exclusoes na Lixeira
- [NOVO] Relatorios PDF de Cargos e Salarios (funcoes + folha estimada, comissoes, funcionarios por funcao) e Quadro de Vagas (painel, vagas, R&S, admissoes), com escolha de secoes
- [NOTA] Nenhum dado de producao alterado; padronizacao feita pelo usuario na tela. Dados novos trafegam em ferias/{empresa}.__rh (sem no novo de topo no Firebase)
- Arquivos: js/rh-catalog.js, js/cargos.js, js/quadro-vagas.js, js/rh-reports.js, css/rh-catalog.css (novos); js/data.js, js/firebase-sync.js, js/funcionarios.js, js/app.js, js/manual.js, index.html; 4 suites novas
- npm test 47/47; npm run validate 36/36. Aprovado pelo usuario em 2026-11-22

2026-11-17 - Feriados nas 2 empresas, Escala 5x2 (EC 141/2026), 2a folga e folga nao retroativa (20261117.01 a .08)
- [CORRECAO] ALTO: feriado cadastrado na aba Chez Pitu nao chegava a Pengold (29/07, 2027/2028). Feriado novo vale para as 2 empresas; "Vale para", tipo "Categoria (CCT)", botao "+ outra empresa"; 17 feriados incluidos na Pengold (autorizado)
- [CORRECAO] CRITICO: AppData.state ficava desatualizado apos sincronizar - gravacoes por ele se perdiam (cadastro de feriado no calendario, alertas)
- [CORRECAO] ALTO: renomear feriado liberava vinculos excluidos (29 voltaram: 01/05 e Finados 2027) - marcas acompanham a edicao; os 29 foram excluidos de novo pela Lixeira (autorizado); 20 feriados padronizados (nomes/tipos)
- [NOVO] Escala 5x2: grade somente-leitura ate "Editar escala"; rascunho; "Salvar escala" so grava com 2 folgas (F/D) por semana para todos (a partir de 21/12/2026), senao pop-up "Funcionario X - falta 1 folga semanal"
- [NOVO] 2a folga semanal (cadastro + "Sugerir 2a folga (5x2)" por setor: max. 2 de folga/dia, evita sex/sab, regime feminino com domingos quinzenais, domingo = todos os domingos); alerta de setor com mais de 2 de folga
- [MELHORIA] Grade da escala maior e com cores nitidas (so tela); observacoes de cobertura (Catherina, Andre, Rosana) retiradas
- [REGRA FIXA] Alteracao de folga fixa, domingos e 2a folga no cadastro vale so a partir da data da alteracao - nada para tras muda
- Arquivos: js/data.js, js/escala.js, js/scale-5x2.js (novo), js/scale-rules.js, js/feriados.js, js/funcionarios.js, js/dashboard.js, js/app.js, js/manual.js, css/style.css, index.html, 7 suites novas
- npm test 47/47; npm run validate 32/32

2026-11-04 - Cadastro: Cargo em lista suspensa (20261104.01)
- [MELHORIA] Campo Cargo do pop-up de funcionario virou lista suspensa com os cargos ja cadastrados, mais "Cadastrar novo cargo". Cargo novo com a grafia de um existente (maiusculas, acentos, espacos) assume o da lista
- [NOTA] Nenhum dado gravado foi alterado; grafias erradas ja salvas aparecem na lista ate serem corrigidas pela edicao. Importacao CSV/JSON inalterada
- Arquivos: js/funcionarios.js, js/manual.js, MANUAL_USUARIO.md, PROJECT_RULES.md, scripts/verify-cargo-lista-suspensa.mjs, scripts/run-validate.mjs
- verify-cargo-lista-suspensa 23/23; npm test 47/47; npm run validate 25/25. Aprovado pelo usuario em producao

2026-10-21 - Contador: Hora Extra Noturna; Feriados: data de compensacao; Contador volta ao inicio (20261021.01)
- [NOVO] Contador: coluna/campo "Hora Extra Noturna" (HH:MM ate 200:00) no pop-up, grade, Resumo e PDF; demais colunas abreviadas (H. Extra, Gratif., Comiss., Cons. Int., Dom. Mulher, Ad. Not.)
- [CORRECAO] ALTO: data de compensacao dos feriados era gravada no meio da digitacao (20-10-2026 -> 0002-10-20). Agora grava ao sair do campo/Enter; ano fora de 2000-2100 recusado; sincronizacao nao redesenha a tabela com o campo em foco
- [CORRECAO] MEDIO: ao abrir o sistema, o fim da carga do Firebase forcava o Dashboard; agora mantem o modulo aberto. Contador preserva mes/aba na sincronizacao
- [NOTA] Datas ja gravadas erradas nao foram alteradas (corrigir pela tela)
- Arquivos: js/contador.js, js/feriados.js, js/app.js, css/style.css, scripts/verify-contador-lancamento-popup.mjs
- npm test 47/47; npm run validate 22/22. Aprovado pelo usuario em producao

2026-10-08 (4) - Relatorio PDF de feriados: layout e leitura corrigidos a partir do PDF real (20261008.03)
- [CORRECAO] CRITICO: 1a pagina do PDF saia so com o cabecalho - break-inside: avoid-page no bloco do funcionario (maior que a pagina) o empurrava inteiro para a folha seguinte. Agora o bloco quebra; titulo, resumo e subtitulos ficam presos ao conteudo e o cabecalho da tabela repete por pagina
- [CORRECAO] Resumo dizia "0 previsto(s) a trabalhar" com 20 feriados futuros ja lancados: feriado futuro lancado passa a contar; quadro com trabalhados, futuros lancados, previstos pela escala e saldo a compensar (passados + futuros)
- [MELHORIA] Compensacao tirada antes do feriado marcada como "antecipada"; situacao "Lancado - compensado antecipado / compensacao agendada / a compensar"
- [MELHORIA] CNPJ com mascara, dia da semana na mesma linha da data, separador por ano na projecao, rodape com empresa, emissao e Pagina X de Y
- [NOTA] Caso da Cristiane: 3 paginas (1a em branco) -> 1 pagina. Somente apresentacao; dados e escopo inalterados
- Arquivos: js/feriados-report.js, js/manual.js, MANUAL_USUARIO.md, scripts/verify-feriados-pdf.mjs
- verify-feriados-pdf 70/70; npm test 47/47; npm run validate 22/22 suites

2026-10-08 (3) - Botao Imprimir / PDF junto dos filtros (20261008.02)
- [CORRECAO] O botao ficava na toolbar do topo e sumia de vista ao rolar ate a tabela ("nao aparece nenhuma opcao para gerar pdf"). Movido para o cabecalho do card "Historico de feriados", acima dos filtros, em destaque
- Arquivos: js/feriados.js, js/manual.js, MANUAL_USUARIO.md, scripts/verify-feriados-pdf.mjs

2026-10-08 (2) - Relatorio PDF de feriados: conteudo e formato
- [NOVO] Janela de opcoes: Conteudo (ambos / somente feriados trabalhados / somente projecao) e Formato (arquivo unico / uma pagina por funcionario / um PDF por funcionario, com lista "Gerar PDF" + "Gerar proximo")
- [CORRECAO] Foco devolvido a pagina apos imprimir (Esc ficava preso no iframe) e blocos da janela escondidos corretamente
- Arquivos: js/feriados-report.js, js/feriados.js, scripts/verify-feriados-pdf.mjs, MANUAL_USUARIO.md, js/manual.js

2026-10-08 (1) - Controle de Feriados: relatorio Imprimir / PDF (20261008.01)
- [NOVO] Botao Imprimir / PDF gera relatorio com as mesmas linhas filtradas da tabela: feriados trabalhados (prazo, dias restantes, compensacao, status) e projecao dos proximos feriados lida da escala, respeitando admissao e desligamento
- [ARQUITETURA] Novo js/feriados-report.js: montagem pura (buildReport/buildReportHTML) e impressao em iframe isolado - nao toca o print.css global. Somente leitura: nao grava estado, nao recomputa escala, nao persiste logo
- [TESTE] scripts/verify-feriados-pdf.mjs (fixture em memoria) incluido no npm run validate
- Arquivos: js/feriados-report.js (novo), js/feriados.js, index.html, scripts/verify-feriados-pdf.mjs (novo), scripts/run-validate.mjs, MANUAL_USUARIO.md, js/manual.js

2026-09-16 (4) - Hosting publicava .git/ e demais pastas ocultas (CRITICO)
- [CORRECAO] CRITICO: o deploy do Firebase Hosting publicava 83 arquivos internos junto com o site - .git/ inteiro (incluindo .git/config e os packfiles com todo o historico do repositorio), .claude/, .netlify/ e .cursor/. Qualquer pessoa com o endereco do site podia baixa-los
- [CAUSA] Em firebase.json, o padrao de ignore "**/.*" casa com a ENTRADA que comeca com ponto, mas nao com o conteudo dela: .git era ignorado, .git/objects/pack/xxx.pack nao. O firebase-tools lista os arquivos com glob.sync("**/*", { dot: true, ignore })
- [CORRECAO] Acrescentado "**/.*/**" ao ignore. Verificado com o mesmo motor de glob do firebase-tools sobre o projeto real: de 109 para 26 arquivos publicados (index.html + js/ + css/), 83 removidos
- [NOTA] Corrigir o ignore nao bastava: os arquivos ja enviados seguem servidos ate sair uma nova release sem eles - por isso a correcao veio acompanhada de redeploy. Sem bump de versao: nenhum arquivo servido ao usuario mudou
- [PENDENCIA] "Comando padrao cursor.txt" continua sendo publicado - inofensivo, mas sem funcao no site
- Arquivos: firebase.json
- npm test 47/47; npm run validate 21/21 suites

2026-09-16 (3) - Documentacao e manual do usuario alinhados a correcao de sincronizacao
- [NOVO] MANUAL_USUARIO.md e js/manual.js: tabela com os cinco estados do selo de sincronizacao (Sincronizado, Sincronizando..., Offline - cache local, Erro de sincronizacao e o novo aviso de relogio atrasado/adiantado), explicando que os dados continuam corretos porque o sistema usa a hora do servidor e que vale acertar a data/hora do Windows
- [DOC] ARCHITECTURE.md: papel real de js/firebase-sync.js (envio incremental por caminho, nunca envia null, nunca lanca, descarta so o eco do proprio dispositivo, alinha o relogio por .info/serverTimeOffset); js/import-utils.js como dono do escapeRtdbKey; nota do AppData.now() em js/data.js
- [DOC] BUGS_CONHECIDOS.md: novo bug "chave invalida derruba a sincronizacao do computador" com o sintoma para reconhecer no console, a regra correta e onde verificar; novo risco "relogio do computador fora de hora"
- [DOC] TEST_CHECKLIST.md: secao "Sincronizacao entre computadores" com seis itens somente leitura; npm run test:offline nos testes tecnicos
- [DOC] .claude/session-recovery.md: sincronizacao na arquitetura de referencia e a regra do carimbo por AppData.now()
- [NOTA] O bump de versao foi necessario porque js/manual.js e codigo de producao servido com max-age=3600: sem trocar o ?v=, o usuario veria o manual antigo por ate uma hora
- Arquivos: MANUAL_USUARIO.md, js/manual.js, ARCHITECTURE.md, BUGS_CONHECIDOS.md, TEST_CHECKLIST.md, .claude/session-recovery.md
- npm test 47/47; npm run validate 21/21 suites

2026-09-16 (2) - Sincronizacao: envio incremental, aviso de relogio no selo e escape em toda chave
- [MELHORIA] save() reescrevia a arvore inteira (19 nos de topo) a cada saveState(): toda a base trafegava a cada gravacao e o no sistemaRH/funcionarios era reescrito por completo mesmo quando so uma empresa mudava - um PC sobrepunha o bloco da outra empresa gravado por outro PC. buildUpdatePaths passou a desdobrar os nos indexados por empresa em caminhos proprios (sistemaRH/funcionarios/Chez Pitu) e buildChangedUpdates envia so os caminhos que diferem do ultimo envio confirmado da sessao. Medido na suite: 30 caminhos no 1o envio da sessao, 3 numa edicao de funcionario
- [MELHORIA] Gravacao sem mudanca nenhuma nao grava - evita trafego inutil e evita acordar os outros computadores com um snapshot identico ao que ja tem
- [CORRECAO] O cache do "ja enviado" e marcado no disparo, nao na confirmacao: uma acao do usuario costuma chamar saveState() mais de uma vez e o mesmo bloco era reenviado enquanto o servidor nao confirmava (a suite media 2 envios para uma unica edicao). Em caso de falha o rollback desfaz so o que ainda corresponde aquele envio, e a alteracao volta na gravacao seguinte
- [SEGURANCA DE DADOS] Caminho ausente nao e enviado (nunca null): comparacao por stableStringify com chaves ordenadas, para nao acusar mudanca por ordem de chave
- [NOVO] O selo de sincronizacao avisa quando o relogio do computador esta fora do horario do servidor (acima de 60s): "Sincronizado ! relogio 2h 15min atrasado", com data-clock="skew" (borda e texto em tom de alerta), dica explicando que a sincronizacao usa o horario do servidor e que vale acertar a data/hora do Windows, e um unico aviso em toast. O aviso sobrevive a troca de status e some quando o usuario acerta o relogio
- [CORRECAO] coveragePrincipalBindings (js/scale-rules.js) montava a chave com o NOME do titular de cobertura sem escape - ultimo mapa sincronizado nessa condicao. Passou a usar ImportUtils.escapeRtdbKey, com migracao nao-destrutiva e leitura tolerante, igual aos tombstones
- [REGRA] PROJECT_RULES.md -> "Chaves do Firebase": toda chave montada com texto do usuario passa por escapeRtdbKey; ao introduzir escape em chave que ja existe em producao, sempre migracao nao-destrutiva + leitura tolerante; campo opcional vai com fallback; nunca enviar null por falta de dado
- [TESTE] verify-sync-chaves.mjs 45 -> 73 assercoes (blocos 12 a 16): envio incremental, reenvio apos falha, selo do relogio, escape do vinculo de cobertura e guarda contra regressao futura - estado completo com o texto "Jr. #1 [chefe] 50%/dia $" em todos os campos digitaveis exigindo payload limpo ANTES da rede de seguranca, e provando que o texto do usuario continua integro no valor (so a chave e escapada)
- [TESTE] Prova ponta a ponta com o SDK real refeita com os caminhos por empresa, incluindo a empresa "Empresa S.A. / Filial" -> sistemaRH/funcionarios/Empresa S%2EA%2E %2F Filial, ACEITO pelo SDK
- Arquivos: js/firebase-sync.js, js/scale-rules.js, css/style.css, scripts/verify-sync-chaves.mjs, PROJECT_RULES.md
- npm test 47/47; npm run validate 21/21 suites; npm run test:offline 15/15

2026-09-16 - Sincronizacao entre computadores: envio recusado pelo Firebase deixava o PC surdo
- [CORRECAO] CRITICO: os tombstones de exclusao definitiva montam a chave com o nome do feriado digitado pelo usuario (holidayTombstoneKey = data|nome, workedLinkTombstoneKey = data|nome|employeeId) e normalizeSearchText nao remove . # $ / [ ] - exatamente os caracteres proibidos em chave do Realtime Database. Um feriado como "Sto. Antonio", "N. Sra. dos Navegantes" ou "Carnaval 16/02" excluido pelo usuario tornava o payload invalido para sempre naquele computador. Confirmado contra o SDK real 10.12.2: update failed: values argument contains an invalid key (2026-06-13|sto. antonio)
- [CORRECAO] CRITICO: buildHolidaysWorkedIndex copiava item.employeeId sem fallback (todos os outros campos tem || ""); um vinculo legado gravado so por nome enviava undefined e o RTDB recusava o envio inteiro
- [CORRECAO] CRITICO: o erro do RTDB e SINCRONO (ref.update lanca ao validar). save() nao tinha try/catch e so devolvia pushing = false no .finally() da promessa, que nunca rodava - o flag ficava true para sempre e o listener em tempo real, que comeca com if (pushing) return, deixava o computador surdo: nada entrava e nada saia. A excecao ainda subia para a acao de UI que chamou saveState()
- [CORRECAO] A guarda pushing descartava qualquer alteracao de outro PC que chegasse durante um save local; como o evento value so dispara quando o dado muda, a alteracao se perdia para sempre e o save seguinte gravava a arvore inteira por cima. Substituida por deteccao de eco do proprio dispositivo (configuracoes.updatedBy = DEVICE_ID + carimbo, TTL 5min)
- [CORRECAO] Todo o desempate newer-wins usava Date.now() local: num computador com a hora atrasada, a edicao recem-feita perdia do dado velho e voltava sozinha. Novo relogio de referencia AppData.now() = Date.now() + desvio do servidor (.info/serverTimeOffset), aplicado aos 25 carimbos de data.js e aos de contador.js e scale-rules.js
- [NOVO] ImportUtils.escapeRtdbKey / hasForbiddenRtdbKeyChars: escape injetivo (%2E, %2F, %23, %24, %5B, %5D e o proprio %), de modo que dois nomes diferentes nunca colidem na mesma chave
- [MIGRACAO] ensureHolidayTombstoneStore / ensureWorkedLinkTombstoneStore convertem as chaves ja gravadas no formato antigo preservando o deletedAt maior, e a leitura e tolerante (chave nova e legada). Nenhuma exclusao ja registrada deixa de valer e nada e apagado - o computador travado se cura sozinho no primeiro carregamento
- [SEGURANCA DE DADOS] buildUpdates ganhou sanitizeForRtdb: omite undefined/NaN/funcao e escapa chave invalida antes do envio, com log no console. No inteiro invalido NAO e enviado - mandar null apagaria o no no servidor
- [MELHORIA] save() nunca lanca: erro de envio vira status "Erro de sincronizacao" com a mensagem real; saveState() tambem protegido, para que falha de sincronizacao jamais interrompa a acao do usuario
- [TESTE] scripts/verify-sync-chaves.mjs (nova, 45 assercoes, incluida no npm run validate): escape e nao-colisao, exclusao definitiva de feriado e de vinculo com . / e [ ] no nome, migracao das chaves legadas, vinculo sem employeeId, rede de seguranca do payload, save() que nao deixa o PC surdo, alteracao de outro PC durante o save, eco do proprio envio, relogio do servidor e regressao do fluxo normal
- [TESTE] Prova ponta a ponta com o SDK real do Firebase 10.12.2: o payload do cenario que antes lancava agora e ACEITO
- Arquivos: js/import-utils.js, js/data.js, js/firebase-sync.js, js/contador.js, js/scale-rules.js, scripts/verify-sync-chaves.mjs, scripts/run-validate.mjs, scripts/verify-contador-lancamento-popup.mjs
- npm test 47/47; npm run validate 21/21 suites; npm run test:offline 15/15

2026-09-07 — Escala de Folga (impressão): folha A4 inteira e layout idêntico nas duas empresas
- [CORREÇÃO] O auto-fit media o layout errado: toda a geometria de impressão vivia dentro de @media print, e applyPrintFitScale mede a folha com o container já no DOM mas ainda em mídia screen. A medição enxergava cabeçalho e logo maiores, campos .no-print ainda visíveis e rodapé mais espaçado, devolvendo altura ~8% a 12% maior que a real (811px medidos contra 755px reais, reproduzido em Chrome headless). O fator saía menor que 1 sem necessidade e a folha era encolhida duas vezes — uma pelo CSS de impressão, outra pelo transform: scale()
- [CORREÇÃO] As regras @media screen and (max-width: 1366px/1180px) da pré-visualização (margin-right: -110mm, margin-bottom: -72mm) alcançavam também a folha de impressão e contaminavam a medição em telas estreitas. Passaram a mirar .scale-print-preview-scroll .scale-print-area
- [CORREÇÃO] A redução do auto-fit era uniforme: encolher para caber nos 210mm de altura encolhia junto a LARGURA, que não precisa ceder (são sempre 30/31 dias mais a coluna de nomes). Com 30 funcionários, só 80,4% da largura da folha era usada. Folha, margens laterais e coluna de nomes passaram a ser desenhadas divididas pelo fator — calc(297mm / var(--scale-print-fit)) — e o transform: scale(fator) as devolve ao tamanho impresso pretendido
- [CORREÇÃO] Como a sobra depende de quantas linhas e setores cada empresa tem, Chez Pitu e Pengold recebiam fatores diferentes e saíam com colunas e fontes diferentes. Nos PDFs de referência de Setembro/2026: 256,1mm contra 280,0mm dos 297mm, colunas de dia de ~7,8mm contra ~8,6mm
- [ARQUITETURA] A geometria da folha saiu de @media print para um bloco próprio, sem media query, ancorado em #scalePrintContainer — container criado e removido por printScale, então as regras só valem durante a impressão e a medição enxerga exatamente o que vai para o papel. Em @media print ficaram apenas as regras de página. Fora da impressão o container fica fora da viewport (position: fixed; left: -20000px), com largura definida, para medir sem piscar na tela
- [MELHORIA] Coluna de nomes fixa em 26mm impressos, independente da faixa de densidade (antes 26/23/20mm conforme o número de funcionários). As faixas de densidade seguem ajustando altura de linha e corpo de fonte, que é o que precisa ceder para caber na folha
- [MELHORIA] Margem lateral da folha de 4mm para 2,5mm — a grade passa a ocupar 292mm dos 297mm
- [MELHORIA] applyPrintFitScale virou um ponto fixo de 3 rodadas, já que o fator entra na própria largura da folha e alargar muda o conteúdo medido. Ao final confere se contentH x fator ainda cabe nos 210mm e aperta o fator se não couber — nunca cortar funcionário nem gerar 2ª página
- [RESULTADO] Medido no vetor dos PDFs gerados: largura usada de 256,1mm (Chez Pitu) e 280,0mm (Pengold) para 297,0mm nas duas; coluna de dia de ~7,8mm / ~8,6mm para 8,86mm nas duas; coluna de nome de 23mm (variável) para 26mm fixos. Nome 26mm e dia 8,86mm em todos os quadros testados (8, 17, 20, 30, 40 e 48 funcionários). Nos dois PDFs de 17 funcionários, as 76 bordas verticais da grade caem no mesmo x — só as cores do tema diferem
- [TESTE] verify-print-escala.mjs marcava body.printing-scale e emulava mídia print ANTES de medir, e por isso o bug passava batido. Reescrito para reproduzir o fluxo real de printScale: mede em mídia screen, sem a classe; só depois marca o body e emula print
- [TESTE] verify-print-escala.mjs 55 -> 119 asserções: medição em screen igual à medição em print (o auto-fit não pode depender da mídia), grade ocupando >=97% dos 297mm da folha, e comparação direta Chez Pitu x Pengold com o mesmo quadro (17 e 30 funcionários) exigindo coluna de nome, coluna de dia, corpo de fonte, altura de linha e fator idênticos
- [PRESERVADO] Pré-visualização na tela, cores dos temas por empresa, garantia de 1 única página A4 paisagem e de nenhum funcionário cortado — todas provadas pela suíte
- [PENDÊNCIA] Na vertical a folha segue alinhada ao topo (Pengold com 15 funcionários usa ~176mm dos 210mm). Preencher a sobra exigiria esticar as linhas, o que faria a altura de linha variar entre as empresas — o oposto do layout idêntico pedido. Mantido de propósito
- Arquivos: css/escala-print.css, js/escala.js, scripts/verify-print-escala.mjs
- npm test 47/47; npm run validate 20/20 suítes

2026-08-29 (2) — Contador/Lançamentos: grade só com quem tem lançamento, em ordem alfabética
- [MELHORIA] A grade da sub-aba Lançamentos vinha na ordem de gravação dos registros, sem relação com a aba Resumo. Passa a ordenar por getEmployeeName(...).localeCompare(nome, "pt-BR") — mesmo comparador e mesmo nome oficial usados por getEmployeesForCompany no Resumo, de modo que as duas telas listam na mesma sequência
- [MELHORIA] getLancamentosParaGrade filtra por hasAnyValue: registro com os oito campos zerados (ou "00:00") não conta como "funcionário com lançamento no mês" e sai da grade. O dado continua gravado — some apenas da tela. Com a coluna Ações fora, zerar um lançamento pelo pop-up agora faz a linha sumir, em vez de deixar uma fileira de "—"
- [SEGURANÇA DE DADOS] A ordenação é feita sobre slice(): o array devolvido por getLancamentos é o próprio dado gravado, e reordená-lo no lugar alteraria o registro do usuário
- [NOVO] Linha informativa "Somente funcionários com lançamentos no mês" (span.contador-toolbar-note) ao lado do botão "+ Lançamento": flex:1 + text-align:center, ocupando e centralizando-se no espaço entre o fim do botão e a borda direita da barra (última coluna, Vales). Itálico, tom --muted. Só na sub-aba Lançamentos
- [PRESERVADO] Aba Resumo intacta: renderResumoGrid e renderResumoPrintArea seguem listando TODOS os ativos (inclusive quem não tem lançamento) com a linha de totais, e o aviso não aparece lá
- [TESTE] verify-contador-lancamento-popup.mjs 46 -> 60 asserções (blocos 9 e 10): ordem alfabética, registro zerado fora da grade mas presente na base, texto/posição/centralização do aviso medidos no Chrome com o CSS real e a aba Resumo provada intacta. O harness passou a carregar css/style.css — sem o CSS real não se afirma nada sobre layout
- [TESTE] Validação funcional: asserção 8d nova (grade filtrada + ordenada + aviso na barra, com o Resumo preservado)
- Arquivos: js/contador.js, css/style.css, scripts/verify-contador-lancamento-popup.mjs, scripts/run-functional-validation.mjs
- npm test 47/47; npm run validate 20/20 suítes

2026-08-29 — Contador: "+ Lançamento" abre com os dados do mês selecionado; coluna Ações sai da tela
- [MELHORIA] Botão "+ Novo Lançamento" virou "+ Lançamento" (id btnNovoLancamento -> btnLancamento); o texto de estado vazio da tabela acompanhou
- [CORREÇÃO] O pop-up abria sempre zerado, mesmo com o mês selecionado ao lado já tendo lançamentos: agora buildLancamentoMap monta employeeId -> lançamento do mês da barra de ferramentas e escolher o funcionário preenche os oito campos com o que já está registrado (Jefferson/agosto: Consumo Interno 212,25 e Vales 250,00)
- [NOVO] Título do pop-up "Lançamento — <Mês> <Ano>" e marcação "•" na lista para quem já tem lançamento no mês, deixando a base explícita
- [CORREÇÃO] Salvar faz merge sobre o registro existente (Object.assign): campos fora do formulário (updatedAt, dados legados) sobrevivem, e os lançamentos dos demais funcionários do mês continuam intactos
- [MELHORIA] Depois de gravar, o formulário recarrega os valores salvos e mantém o funcionário selecionado, em vez de se limpar
- [REMOÇÃO] Coluna "Ações" da tabela de lançamentos, com os botões editar/excluir — a edição passou a ser toda pelo pop-up. bindContainerEvents (delegação que só servia a esses botões) e a regra CSS órfã .contador-table .cell-actions removidas; deleteLancamento mantida sem gatilho de UI, para uso programático/recuperação
- [CORREÇÃO] O submit gravava em AppData.getActiveCompany() enquanto a lista e os valores vinham de getPrimaryPageCompany("contador"); com o pop-up agora lendo dados do mês, ler de uma empresa e gravar em outra deixaria de ser risco teórico. Passa a gravar em company — a mesma da leitura. A regra "pop-up sem seletor de empresa" não mudou
- [TESTE] scripts/verify-contador-lancamento-popup.mjs (46 asserções, Chrome real sobre fixture em memória): rótulo do botão, tabela sem coluna Ações, pop-up carregado pelo mês, troca de funcionário, salvar 300,00 no vale do Jefferson deixando Ana e julho byte a byte iguais, lançamento novo para quem não tinha nada e saveState chamado só nas gravações do usuário
- [TESTE] Validação funcional: asserção 8 atualizada para a nova linha de gravação, mais 8b (botão + pop-up com base no mês) e 8c (tabela sem coluna Ações). Suíte nova registrada em run-validate.mjs
- Arquivos: js/contador.js, css/style.css, scripts/verify-contador-lancamento-popup.mjs (novo), scripts/run-functional-validation.mjs, scripts/run-validate.mjs
- npm test 47/47; npm run validate 20/20 suítes

2026-08-22 (3) — Funcionário inativo sai das telas operacionais + data de desligamento obrigatória
- [CORREÇÃO] Adonias Lima Santana estava Inativo no Cadastro e já não aparecia na Escala (que tem regra própria via deactivatedAt), mas seguia visível no Controle de Feriados e na própria lista do Cadastro: não existia regra geral de visibilidade de inativos
- [NOVO] REGRA FIXA — funcionário Inativo não aparece no Cadastro de Funcionários nem no Controle de Feriados. O dado nunca é apagado, some apenas da tela (PROJECT_RULES.md → "Cadastro de Funcionários → Funcionário inativo")
- [NOVO] Feriados: applyInactiveVisibility roda logo depois de buildLines, para que contadores do topo, filtros e tabela enxerguem o mesmo conjunto de linhas. Vínculo órfão ("Funcionário não encontrado") continua visível — é dado a corrigir, não alguém desligado (Boolean(employee) na marcação)
- [NOVO] Cadastro: isEmployeeVisibleByStatus. Exceção deliberada — com o filtro Status = Inativo o usuário pediu explicitamente os inativos, e o pedido vence a regra de ocultar (senão a tela viria vazia e o filtro ficaria quebrado). "Limpar filtros" volta ao padrão
- [NOVO] Botão "Mostrar funcionários inativos (N)" nas duas telas, abrindo um seletor com um checkbox por funcionário: só quem for marcado reaparece. A seleção é de exibição, vive em memória, não grava nada e não reativa ninguém. Em Feriados lista só os inativos COM vínculo de feriado (marcar quem não tem vínculo não mudaria nada) e a linha que volta ganha a tag "Inativo"
- [NOVO] js/inactive-employees.js (window.InactiveEmployeesUI): componente compartilhado do botão + seletor, para que as duas telas sejam idênticas em vez de duplicar ~150 linhas. Carregado no index.html depois de company-ui.js
- [NOVO] Data de desligamento obrigatória ao inativar: askTerminationDate no botão "Inativar" da lista e na mudança de status pelo formulário; valida data futura e data anterior à admissão. Substitui o confirm() antigo, que não pedia data
- [CORREÇÃO] A data informada alimenta deactivatedAt — o campo que a Escala usa para exibir o funcionário até o mês da saída. Antes o sistema assumia sempre "hoje", registrando saída errada para quem foi desligado em outra data
- [COMPATIBILIDADE] setEmployeeStatus(id, status, company) sem o 4º parâmetro mantém o comportamento antigo (data já registrada ou hoje): importações e chamadas legadas seguem funcionando. upsertEmployee passou a respeitar deactivatedAt explícito, com prioridade informado > registrado > hoje
- [NOVO] scripts/verify-inativos-visibilidade.mjs (25 asserções): data informada gravada, fallback legado, as duas regras de visibilidade e amarras de fonte
- [NOVO] scripts/verify-inativos-picker-ui.mjs (17 asserções): roda o seletor no Chrome real — asserção de fonte não prova que um modal funciona, e o seletor é o coração do pedido. Cobre abrir com um checkbox por inativo, ativo fora da lista, marcar/desmarcar todos, Aplicar devolvendo só os marcados e Cancelar inerte
- Arquivos: js/inactive-employees.js (novo), js/feriados.js, js/funcionarios.js, js/data.js, css/style.css, index.html, scripts/verify-inativos-visibilidade.mjs (novo), scripts/verify-inativos-picker-ui.mjs (novo), scripts/run-validate.mjs, PROJECT_RULES.md
- npm test 47/47; npm run validate 19/19 suítes (17 + 2 novas). Deploy 20260822.03, commits 1e2105a + 2a459a1

2026-08-22 (2) — Feriados: "+ Funcionário" sai da tabela (redundante com o botão global)
- [CORREÇÃO] Depois da saída do "Excluir feriado", o "+ Funcionário" ficou deslocado na coluna Ações. Ele só era renderizado na primeira linha de cada feriado, então a coluna alternava entre 3 e 2 elementos entre linhas
- [ANÁLISE] A mesma operação (AppData.addManualWorkedEmployee) já tinha dois caminhos, ambos preservados: o botão global "+ Vincular funcionário a feriado" no topo da página — que escolhe feriado E funcionário num passo só e funciona com a tabela vazia, situação em que o botão da linha nem aparecia — e o "+ Funcionário" do modal do calendário (data-link-employee-cal). O botão da linha era estritamente redundante
- [REMOÇÃO] Botão data-add-worked-employee e seu handler em bindTableActions; removidos também seenHoliday/isFirstHolidayRow, que existiam só para posicionar os dois botões agora fora da tabela
- [LAYOUT] Toda linha passa a ter exatamente data de compensação + "Excluir vínculo"; .holiday-actions (flex + gap) já alinha isso sem tocar no CSS
- showAddWorkedEmployeeModal permanece — segue em uso pelo modal do calendário. Apenas UI, nenhum dado tocado
- Arquivos: js/feriados.js
- npm test 47/47; npm run validate 17/17 suítes. Deploy 20260822.02, commits 101d1da + 8a111bf

2026-08-22 — Feriados: "Excluir feriado" sai da tela principal (fica só no modal)
- [CORREÇÃO] A coluna Ações da tabela principal trazia dois botões destrutivos lado a lado: "Excluir vínculo" (por funcionário) e "Excluir feriado" (apaga o feriado e TODOS os vínculos). A exclusão definitiva já existia no modal "Gerenciar feriados" (data-popup-remove-holiday), então o botão da tabela era uma segunda porta para a mesma ação, com risco real de clique errado
- [REMOÇÃO] Botão data-remove-holiday-perm da linha da tabela e seu handler em bindTableActions
- confirmDeleteHolidayPermanent e AppData.removeCompanyHolidayPermanently preservados — seguem em uso pelo modal. Nada mudou no popup, no calendário, nos filtros ou em outras abas. Apenas UI, nenhum dado tocado
- Arquivos: js/feriados.js
- npm test 47/47; npm run validate 17/17 suítes. Deploy 20260822.01, commits 9a5a16a + 872a710

2026-08-10 (3) — verify-print-escala: 8,7s → 2,7s (mesmas 55 asserções, mesmas medições)
- [MELHORIA] CSS do projeto (style.css + print.css + escala-print.css) passa a ser lido UMA vez e embutido no HTML de cada caso, no lugar de três <link href="file://">. Com isso o page.goto saiu de ~900ms para ~80ms por caso: não havia mais requisição para o waitUntil "networkidle0" esperar (500ms de ociosidade por navegação). Nenhum dos três CSS usa url(), então não há caminho relativo a resolver — a cascata é idêntica
- [MELHORIA] waitUntil de "networkidle0" para "load" (sem requisições, "load" já garante o CSS aplicado)
- [MELHORIA] Os 5 casos passam a rodar em PARALELO, cada um em sua própria aba, já que o custo dominante virou o page.pdf() do Chrome (~0,5s cada, ~2,6s em série). A saída é bufferizada por caso e impressa na ordem declarada, então o log continua agrupado e determinístico
- [VERIFICAÇÃO] Saída de geometria comparada com a versão anterior linha a linha (escala de auto-fit, altura do conteúdo, páginas do PDF, rodapé, razão nome/dia, preenchimento da grade): idêntica. 55/55 asserções, estável em 3 execuções seguidas
- npm run validate total: ~10,6s → ~4,9s
- Arquivos: scripts/verify-print-escala.mjs

2026-08-10 (2) — Suíte de testes: fixtures datadas corrigidas e npm run validate roda tudo
- [CORREÇÃO] run-functional-validation.mjs: fixture "Feriado Teste" tinha data FIXA (2026-04-10); ao vencer o prazo de compensação de 120 dias em 08/08/2026, o vínculo virou "Vencido" e derrubou duas asserções sem nenhuma mudança de código ("Status pendente detectado corretamente" e "Dashboard stats feriados: pendentes ≥ 1"). Data passou a ser relativa a hoje (hoje-30); o CO de 14/05/2026 usado pelo VT foi movido para um feriado próprio já compensado (status que não envelhece)
- [CORREÇÃO] verify-tombstones-sync.mjs: fixture criada antes da regra das 24h de exclusão de funcionário; sem createdAt, removeEmployee lançava exceção e o script morria no meio. Fixture ganhou createdAt recente (o teste é de cascata de tombstones, não da janela de exclusão)
- [NOVO] scripts/run-validate.mjs: runner que executa TODAS as suítes mesmo quando uma falha, imprime resumo com tempo por suíte e só então sai com código 1. Antes era uma cadeia com && — a primeira falha escondia o estado das demais
- [NOVO] npm run validate passou de 5 para 17 suítes (todas as scripts/verify-*.mjs entraram); aceita filtro por termo (ex.: npm run validate feriado) e avisa quando existe verify-*.mjs fora da lista
- Arquivos: scripts/run-validate.mjs (novo), scripts/run-functional-validation.mjs, scripts/verify-tombstones-sync.mjs, package.json
- npm test 47/47; npm run validate 17/17 suítes aprovadas

2026-08-10 — Controle de Feriados: lista completa (todos os anos) + editar/excluir por identidade
- [CORREÇÃO] Popup "Gerenciar Feriados" listava só state.calendarHolidays da empresa ativa; feriados que existiam apenas no bloco da empresa (companies[x].holidays) ficavam invisíveis — sintoma relatado: feriados de 2027 cadastrados não apareciam na lista
- [CORREÇÃO] mergeCalendarHolidaysPreservingSeeds fazia "remoto vence": qualquer feriado de calendário criado localmente e ainda não presente no remoto era DESCARTADO na primeira sincronização (perda silenciosa). Agora é UNIÃO por conteúdo (data + nome normalizado), unindo as empresas; exclusões continuam garantidas pelos tombstones
- [NOVO] AppData.listRegisteredHolidays(empresa) — visão unificada calendário + bloco da empresa, sem duplicar, sem recorte de ano, com contagem de vínculos
- [NOVO] Filtro de ano na lista do popup ("Todos os anos" por padrão) e coluna "Vínculos"
- [NOVO] AppData.updateHolidayEverywhere / removeHolidayEverywhere — editar e excluir pela identidade do feriado (data + nome), atingindo calendário + empresa; exclusão leva TODOS os vínculos e grava tombstones de feriado e de vínculo (não volta por merge, seed ou auto-sync); o CO já lançado na escala é preservado, só perde a referência
- [SEGURANÇA DE DADOS] Escopo por empresa: editar/excluir age só na empresa da aba ativa; entrada de calendário compartilhada ("ambas"/seed) é dividida/reduzida, nunca apagando o feriado nem os vínculos da outra empresa
- Arquivos: js/data.js, js/feriados.js, css/style.css, scripts/verify-feriados-todos-anos.mjs (novo), scripts/run-functional-validation.mjs, package.json
- npm test 47/47; verify-feriados-todos-anos 29/29; suítes de feriados/vínculos/tombstones sem regressão

2026-08-07 — Documentação: regra fixa de imutabilidade dos dados registrados
- [NOVO] PROJECT_RULES.md: seção "Imutabilidade dos dados já registrados (REGRA FIXA — TODOS OS MÓDULOS)" com tabela de dados protegidos por módulo (Feriados, Escala, VT, Ausências, Contador, Cadastro) e 6 regras operacionais
- [NOVO] Regra explícita: melhoria/correção/TESTE nunca altera dado registrado; homologação usa fixtures e scripts/verify-*.mjs; validação em produção é somente leitura; correção de dado real exige autorização caso a caso
- [NOVO] Mesma regra replicada em CLAUDE.md, AGENT_START.md e TEST_CHECKLIST.md (aviso no topo do checklist)
- [CORREÇÃO] PROJECT_STATUS.md e .claude/project-state.md estavam defasados em 20260703.01 — sincronizados para 20260806.03
- Somente documentação: nenhum arquivo de código alterado, nenhum deploy necessário (*.md está no ignore do firebase.json)

2026-08-06 (3) — Auto-vínculo: guarda anti-regressão (não nasce Vencido)
- [CORREÇÃO] syncAutoHolidaysWorkedForMonth deixa de CRIAR auto-vínculo para feriado com prazo de compensação (120 dias) já expirado — vínculo "nascido Vencido" é ruído e não é compensável
- A guarda só bloqueia criação; nunca remove vínculo existente. Trabalho real em feriado vencido continua via cadastro manual (addManualWorkedEmployee)
- [DADOS] Removidos os 10 vínculos Vencidos indevidos (Carnaval 2026 e Sexta-Feira Santa, todos com código vazio/FOLGA); os 47 Compensados/Agendados legítimos preservados
- [NOVO] PROJECT_RULES.md: salvaguarda de validação em produção (somente leitura — não rodar recompute de escala contra a base real)
- Arquivos: js/scale-rules.js, PROJECT_RULES.md, scripts/verify-auto-vinculo-vencido-guard.mjs (novo), scripts/verify-feriados-retroativos.mjs
- Versão 20260806.03 — commits aade7e6 (fix) + e3dd4f7 (carimbo) — npm test 47/47, validate 25/25, guard 4/4, retroativos 25/25

2026-08-06 (2) — Vínculo de feriado: exclusão DEFINITIVA + tombstones aninhados no Firebase
- [CORREÇÃO] "Excluir vínculo" passa a ser definitivo: novo state.workedLinkTombstones (chave data|nome|employeeId, escopo empresa) impede recriação pelo auto-vínculo da escala e pela união do merge entre PCs
- [CORREÇÃO] Sintoma resolvido: "Sexta-Feira Santa" reaparecia para CINTHIA JOSÉ MARIA (Pengold) após excluir o vínculo
- [NOVO] addManualWorkedEmployee limpa o tombstone no revínculo explícito; applyWorkedLinkTombstones em finalizeIncomingState (load + merge); preservado no cache lean
- [CORREÇÃO] holidayTombstones e workedLinkTombstones passam a trafegar ANINHADOS no nó tombstones do RTDB (__holidayTombstones/__workedLinkTombstones) — evita permission_denied, já que o deploy não publica database.rules.json. Fallback de leitura ao formato top-level antigo
- Arquivos: js/data.js, js/scale-rules.js, js/firebase-sync.js, js/version.js
- Versão 20260806.02 — commits d663d67 (fix) + 73fb812 (carimbo) — npm test 47/47, validate 25/25, verify-vinculo-tombstone 16/16, verify-exclusao-feriado-definitiva 15/15

2026-08-06 — Controle de Feriados: exclusão DEFINITIVA + tombstone por conteúdo
- [NOVO] Exclusão permanente de feriado pela interface, com TODOS os vínculos, sem retornar por sincronização (Firebase/outro PC), seed 2026 ou auto-sync do calendário
- [NOVO] state.holidayTombstones por CONTEÚDO (chave "data|nomeNormalizado", escopo empresa ou __calendar__) — duplicados têm ids distintos, então a identidade é data + nome
- [NOVO] removeCompanyHolidayPermanently remove todos os registros de mesmo nome+data (elimina duplicatas); removeCalendarHolidayPermanently faz o mesmo no calendário
- [NOVO] Helpers recordHolidayTombstone, isHolidayTombstoned, clearHolidayTombstone(s), mergeHolidayTombstoneStores, applyHolidayTombstones
- [CORREÇÃO] syncCompanyHolidaysFromCalendarEntry, applyHolidaySeed2026 e seedComplianceHolidays2026 passam a pular feriados tombados; recadastro explícito pelo usuário limpa o tombstone
- [CONTEXTO] Substitui o soft delete (isDeleted=true), que mantinha registro e workedEmployees e deixava duplicados acumulados (Natal 25/12/2025, Ano Novo 2026, Semana Santa, São Jorge 2/3, "Teste Tiradentes")
- Arquivos: js/data.js, js/feriados.js, js/firebase-sync.js, js/version.js
- Versão 20260806.01 — commits 954f7cd (feat) + cfab872 (carimbo) — npm test 47/47, validate 25/25, verify-exclusao-feriado-definitiva 15/15

2026-07-22 — Contador: máscara de horas HHH:MM (permite digitar 178:45)
- [CORREÇÃO] maskHora (js/contador.js) inseria o ":" cedo demais (178 → 1:78) e descartava os dígitos além de 2 casas de minutos, impedindo 3 dígitos de hora nos campos Ad. Noturno e Hora Extra
- Regra unificada: 2 últimos dígitos = minutos, até 3 dígitos = horas, com transbordo dos excedentes para as horas. Limite máximo 200:00 mantido; normalizeHora e submit inalterados
- [MELHORIA] Placeholder/hint atualizados; maxlength 6 → 7
- Versão 20260703.01 — commits 3b9b996 (fix) + a00e9e4 (carimbo) — npm test 47/47, validate 25/25 + simulação de digitação progressiva

2026-07-03 — Exclusão limitada a 24h + auditoria + botão Inativar/Reativar (Cadastro)
- [NOVO] Regra: funcionário só pode ser EXCLUÍDO em até 24h após o cadastro; depois, apenas inativar. Carimbo imutável createdAt em upsertEmployee; canDeleteEmployee; bloqueio também em removeEmployee (camada de dados). Legado sem createdAt = não excluível
- [NOVO] Trilha de auditoria (auditLog): registra quem/ação/quando para cadastro, inativação, reativação e exclusão. getAuditLog/getEmployeeAuditLog; teto 3000 eventos; desempate por seq. Persiste em localStorage (inclusive lean) e Firebase; merge entre PCs por mergeAuditLogs (união por id)
- [NOVO] Botão "Auditoria" no rodapé da lista abre modal com Quando/Ação/Funcionário/Usuário (empresa da aba ativa)
- [NOVO] Botão Inativar/Reativar direto na linha da lista — setEmployeeStatus altera só o status, preserva demais campos, ajusta deactivatedAt e registra auditoria (idempotente)
- Arquivos: js/data.js, js/funcionarios.js, js/firebase-sync.js
- Versão 20260703.01 — npm test 47/47, validate 25/25, verify-exclusao-24h 13/13, verify-auditoria-status 17/17

2026-07-02 (b) — Correção do recibo VT impresso: descrição cortada no topo
- [CORREÇÃO] Recibo VT impresso: a descrição abaixo dos campos (incl. observação de desconto do mês anterior) era cortada no topo. Causa: caixa da declaração com min-height 18mm + body alinhado ao rodapé (flex-end) estourava o espaço e o overflow cortava as primeiras linhas
- Correção só em @media print: declaração alinhada ao topo (flex-start) e caixa com altura do conteúdo (flex 0 0 auto; min-height 0; max-height none)
- Validado por PDF headless do Chrome usando o CSS real (2 recibos, com e sem desconto) — descrição completa
- Versão 20260702.02 — commits 93ac50a (fix) + ed58f07 (carimbo). Push main + deploy Firebase Hosting concluídos

2026-07-02 — Inativar funcionário na Escala + ajustes de recibo VT e assinatura da Escala
- [NOVO] Funcionário inativo aparece na Escala em vermelho/tachado apenas até o mês da saída (deactivatedAt), oculto em escala futura
- [NOVO] upsertEmployee carimba/preserva/limpa deactivatedAt (Ativo→Inativo→Ativo) — persiste em localStorage e Firebase
- [MELHORIA] Meses passados de funcionário inativo ficam somente-leitura (selects disabled) — evita edição acidental
- [CORREÇÃO] Recibo VT impresso: liberada a altura da caixa da declaração (@media print) para não cortar a observação "menos X dia de desconto do mês anterior"
- [MELHORIA] Recibo VT: rótulo da assinatura passa a exibir o nome do funcionário
- [MELHORIA] Escala impressa: removida a frase "Responsável pela empresa"; nome do responsável descido no retângulo de assinatura
- Arquivos: js/data.js, js/escala.js, js/vale-transporte.js, css/print.css, css/style.css, css/escala-print.css
- Versão 20260702.01 — commits de920d9 (feat) + d3458f1 (carimbo) — npm test 47/47, validate OK, verify-inativo-escala 12/12
- Push main e deploy Firebase Hosting (chez-pitu-rh.web.app) concluídos

2026-06-17 — Impressão da Escala (1 página + logo por CNPJ), vínculo manual e continuidade
- [NOVO] Impressão da Escala em 1 única página A4 paisagem (auto-fit por escala) — applyPrintFitScale
- [CORREÇÃO] Coluna "Funcionários" larga demais / grade deslocada: removida a faixa repetida que quebrava o table-layout: fixed
- [MELHORIA] Coluna de nomes estreitada (38→26 / 34→23 / 30→20 mm) e nome em 1 linha com reticências
- [NOVO] Logo da empresa carregado por CNPJ no Firebase antes da impressão (ensureLogoForActiveCompany), com normalização e fallback
- [CORREÇÃO] Vínculo manual de feriados retroativos: bloqueio passa a revelar o vínculo existente (Histórico + modal CO)
- [NOVO] Infraestrutura de continuidade de sessão (.claude/project-state.md, session-recovery.md e comandos)
- Versão 20260617.02 — npm test 47/47, validate OK, homologação impressão 55/55, vínculo 31/31, feriados 24/24

2026-06-01 — Fase 3A-2: Correção Feriados Duplicados
- [CORREÇÃO] Feriados duplicados consolidados (mesma data + nome)
- [CORREÇÃO] Syncronização automática verifica per-feriado (não genérico)
- [CORREÇÃO] Deduplicação com priorização (Agendado > Pendente)
- [CORREÇÃO] Soft delete em duplicados (recuperação possível)
- [CORREÇÃO] Modal CO: dropdown lista apenas feriados únicos/disponíveis
- [CORREÇÃO] Histórico: não exibe duplicatas ou soft-deletados
- [NOVO] Função: findOrMergeDuplicateHolidays(company)
- [NOVO] Função: deduplicateAllHolidays()
- [NOVO] Função: dedupeCalendarHolidays(state)
- [NOVO] Função: getAvailableCoHolidayOptions(employeeId, coDate)
- [NOVO] Função: isWorkedEntryVisibleInHistory(holiday, item, data)
- [NOVO] Função: mergeDuplicateHolidaysInBlock(block)
- Novo arquivo: scripts/test-holiday-deduplication.mjs (300L+)
- Novo arquivo: scripts/migrate-deduplicate-holidays.mjs (160L)
- Novo arquivo: CORRECAO_FERIADOS_DUPLICADOS.md (documentação)
- npm run test:dedup adicionado ao package.json
- npm run validate: 183 + 15 + 9 = 207 testes (+ 47 unitários = 254/254 ✓)
- Caso Camila (Corpus Christi) validado e corrigido
- Risco: race condition em múltiplas edições simultâneas (Fase 4)
- Risco: escala.js tem normalizeSearch duplicado (consolidar Fase 4)

2026-06-01 — Fase 3A: Segurança Operacional (original)
- [FASE 3A] Teste Offline → Online implementado (15 testes)
- [FASE 3A] Proteção contra múltiplas abas (detecção automática)
- [FASE 3A] Soft Delete para feriados (recuperação possível)
- [FASE 3A] Confirmação obrigatória para ações críticas
- [FASE 3A] Validação contínua Padroeira de Búzios
- Novo arquivo: js/security-operations.js (200L)
- Novo arquivo: scripts/test-offline-recovery.mjs (300L)
- npm run validate: 183 testes + 15 offline recovery = 198/198 ✓
- npm run test:offline adicionado ao package.json

2026-05-30
- Corrigido CO abatendo VT
- Corrigido vínculo de feriados
- Corrigida Padroeira de Búzios
- Removido seletor duplicado de empresa
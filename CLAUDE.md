# CLAUDE.md — Projeto RH Chez Pitu

Este arquivo orienta o agente a trabalhar corretamente no projeto RH Chez Pitu.

## Contexto

Sistema web de Gestão de Pessoal do Grupo Chez Pitu.

Módulos principais:
- Dashboard
- Cadastro de Funcionários
- Cargos e Salários
- Processo Seletivo (sub-abas Quadro de Vagas e Verificação Documental)
- Escala de Folga
- Ausências
- Recibo de Vale-transporte
- Controle de Feriados
- Informações Contador
- Acessos (só administrador: abas visíveis por login)

## Regras obrigatórias

Antes de qualquer alteração:
1. Ler este arquivo.
2. Ler PROJECT_RULES.md.
3. Ler PROJECT_HISTORY.md.
4. Verificar impacto em todos os módulos integrados.
5. Não alterar código sem entender a causa raiz.

## Empresas

Existem duas empresas:
- Chez Pitu
- Pengold

A empresa oficial de cada funcionário vem sempre do Cadastro de Funcionários.

Não usar empresa ativa global como fonte principal.

Cada página deve ter seu próprio filtro de empresa quando necessário.

## Fonte de verdade

Sempre usar employeeId como vínculo principal.

Nome do funcionário só pode ser fallback para migração de dados antigos.

## Imutabilidade dos dados registrados (REGRA FIXA)

Melhorias, correções, refatorações e **testes** NUNCA podem alterar dados já
registrados pelo usuário: feriados lançados e seus vínculos, escala, recibos de
vale-transporte, ausências/férias, lançamentos do Contador e cadastro.

- Teste e homologação usam **fixtures** / `scripts/verify-*.mjs`, nunca a base
  de produção (localStorage real ou Firebase).
- Validação ao vivo em produção é **somente leitura**: não acionar recompute de
  escala (`runScaleIntegrations`), seeds, dedup ou migrações como parte do teste.
- Corrigir dado em produção só com **autorização explícita do usuário**,
  descrevendo antes o que será alterado.

Detalhamento completo: PROJECT_RULES.md → "Imutabilidade dos dados já registrados".

## Folga alterada no cadastro não é retroativa (REGRA FIXA)

Folga fixa, domingos de folga e 2ª folga alterados no cadastro valem só a
partir da data da alteração; nada para trás muda (histórico com data de
início). Detalhamento: PROJECT_RULES.md → "Alteração de folga no cadastro não
é retroativa".

## Lixeira — nada some do sistema (REGRA FIXA)

Toda exclusão definitiva (vínculo, feriado, funcionário, férias, ausência)
guarda antes a cópia completa em `state.deletedArchive` (`archiveDeletion`) e
pode ser restaurada pela tela. A lixeira nunca é podada. Função nova que remova
dado tem de arquivar antes e ganhar teste em `scripts/verify-lixeira.mjs`.
Detalhamento: PROJECT_RULES.md → "Lixeira — nada some do sistema".

## Feriado cadastrado não se exclui (REGRA FIXA)

Nenhum usuário pode excluir feriado já cadastrado. Só se exclui o **vínculo de
um funcionário específico** com o feriado ("Excluir vínculo"). As funções de
exclusão de feriado recusam sempre; não reintroduzir botão/função/rotina de
exclusão sem autorização explícita. Detalhamento: PROJECT_RULES.md →
"Feriado cadastrado não se exclui".

## Operador e data da compensação de feriado (REGRA DE SEGURANÇA)

Quando um operador INFORMA a data em que o feriado foi ou será compensado
(CO na Escala, data no Controle de Feriados ou importação), grava-se QUEM
(e-mail logado), QUANDO e POR ONDE, e o Controle de Feriados mostra isso na
linha do funcionário (lançada / alterada / removida). Criar vínculo (manual
ou automático) e rotinas automáticas (reconciliação do CO) não registram
operador. Fonte única: `AppData.stampWorkedCompensation`. Código novo que mude
data de compensação por ação do operador tem de chamá-la e ganhar teste em
`scripts/verify-feriados-operador.mjs`. Compensação antiga sem registro não
recebe autor inventado. Detalhamento: PROJECT_RULES.md → "Operador e data da
compensação de feriado".

## Feriado já compensado é imutável (REGRA IMUTÁVEL)

Vínculo de feriado com folga compensatória JÁ TIRADA (status Compensado) nunca
é excluído, nunca tem a data de compensação apagada/trocada e nunca perde a
ligação com o CO da escala — por nenhum caminho (tela, escala, sincronização,
tombstone, rotina, exclusão de funcionário). Fonte única:
`AppData.isWorkedLinkCompensated`. Agendado (data futura) e Pendente seguem
editáveis. Não afrouxar sem autorização explícita. Detalhamento:
PROJECT_RULES.md → "Feriado já compensado é imutável".

## Escala — Termo Aditivo CCT 2026/2027 (REGRA FIXA)

De 01/12/2026 a 31/03/2027 (cl. 6ª e 7ª): no lugar de 2 folgas por semana,
total do mês — 9 folgas (30/31 dias), 8 (fevereiro), cobrado desde jan/2027;
máximo de 6 dias seguidos; folga não passa para o mês seguinte; FT (folga
trabalhada, paga em dobro; "FP" = nome antigo) é dia trabalhado e conta no
total só na Alta Temporada, 1 por semana. O Contador lê as FT da Escala
(campo "Folga Trabalhada" + relatório no Resumo/PDF), sem alterar a Escala.
Fora da vigência: 5x2 semanal e 5 dias seguidos. Só alerta. Fonte única:
`js/scale-5x2.js` (`FLEX_END` para prorrogar). Detalhamento: PROJECT_RULES.md
→ "Termo Aditivo à CCT 2026/2027".

## Domingo de folga tira a folga mais próxima (REGRA FIXA)

Semana DOMINGO→SÁBADO (também na 5x2 semanal). Com domingo de folga pelo
cadastro, a primeira folga depois dele (fixa ou 2ª) não é lançada (ex.: domingo
03/01 tira a quarta 06/01); sobram 2 na semana. Quem só tem 1 além do
domingo, ou tem "Domingos alternados" marcado, não perde. Vale a partir de 04/01/2027, nunca retroativo. Fonte única:
`losesFolgaToSunday` (js/data.js). Detalhamento: PROJECT_RULES.md → "Domingo de
folga tira a folga mais próxima".

## Cargos e Salários (REGRA FIXA)

Uma função = um salário (nome único por empresa). CBO já usado por outra
função: só avisa e pede confirmação (níveis da mesma função, Cozinheiro I / II,
nem avisam).
Salário, gratificação, CBO e insalubridade (%) vêm sempre da função e nunca são gravados/editados pelo Cadastro
de Funcionários (funcionário guarda `roleId` + `role`). Padronização de grafia
só com confirmação do usuário, guardando a grafia antiga em `roleHistory`.
Detalhamento: PROJECT_RULES.md → "Cargos e Salários (REGRA FIXA)".

## Persistência

Nunca apagar dados existentes.

Nunca resetar localStorage ou Firebase.

Nunca sobrescrever dados remotos sem merge seguro.

Filtros não podem salvar base filtrada.

Sempre salvar base completa.

## Git

Não criar commit sem autorização.

Não fazer push sem autorização.

Não executar deploy sem autorização.

Antes de commit:
- rodar npm test
- rodar npm run validate
- informar arquivos alterados
- informar riscos restantes
- registrar a alteração em PROJECT_HISTORY.md (obrigatório e automático —
  ver PROJECT_RULES.md → "Registro obrigatório no histórico")

## Deploy

Deploy oficial:
- GitHub main (versionamento)
- Firebase Hosting (produção: chez-pitu-rh.web.app e chez-pitu-rh.firebaseapp.com)

Publicação: `npm run deploy` (roda `bump-cache.js --auto`, que gera a próxima
versão e troca os `?v=`, + `firebase deploy --only hosting`).
Config em `firebase.json` / `.firebaserc` (projeto chez-pitu-rh).
Não usamos mais Netlify (arquivos netlify.* mantidos apenas como histórico/obsoleto).

Antes de deploy:
- testar localmente
- validar regras críticas
- confirmar que não há conflito Git
- confirmar que Git está limpo após commit

## Conduta do agente

Sempre responder com:
- problema identificado
- causa provável
- arquivos alterados
- testes executados
- pendências
- recomendação final
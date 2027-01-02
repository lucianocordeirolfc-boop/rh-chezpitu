/**
 * PROCESSO SELETIVO (2027-01-02) — aba do menu que agrupa as telas de seleção.
 * Sub-abas: Quadro de Vagas (js/quadro-vagas.js) e Verificação Documental
 * (js/doc-verification.js, só para logins autorizados).
 * Só navegação: nenhum dado é lido ou gravado aqui.
 *
 * Sub-aba nova: acrescentar em SUB_TABS { id, label, module } — `id` vira o id
 * do painel e `module` é o objeto global com render(container). `canView`
 * (opcional) esconde a sub-aba de quem não tem acesso.
 */
(function () {
  const SUB_TABS = [
    { id: "quadro-vagas", label: "Quadro de Vagas", module: "QuadroVagasModule" },
    {
      id: "verificacao-documental",
      label: "Verificação Documental",
      module: "DocVerificationModule",
      canView: () => Boolean(window.DocVerificationModule?.canView())
    }
  ];

  let activeTab = SUB_TABS[0].id;

  /**
   * Monta os painéis uma única vez. Eles são permanentes: a sincronização
   * redesenha a tela e um formulário aberto continua apontando para o painel
   * que está na página.
   */
  function ensureShell(container) {
    if (container.querySelector("[data-processo-tabs]")) return;
    container.innerHTML = `
      <div class="contador-tabs" role="tablist" aria-label="Processo Seletivo" data-processo-tabs></div>
      ${SUB_TABS.map((t) => `<div id="${t.id}" role="tabpanel" aria-label="${t.label}" hidden></div>`).join("")}`;
    container.querySelector("[data-processo-tabs]").addEventListener("click", (event) => {
      const btn = event.target.closest("[data-processo-tab]");
      if (!btn) return;
      activeTab = btn.dataset.processoTab;
      render(container);
    });
  }

  function render(container) {
    if (!container) return;
    ensureShell(container);
    window.DocVerificationModule?.prepareAccess(() => render(container));
    const visible = SUB_TABS.filter((t) => !t.canView || t.canView());
    if (!visible.some((t) => t.id === activeTab)) activeTab = visible[0].id;
    container.querySelector("[data-processo-tabs]").innerHTML = visible
      .map((t) => {
        const active = t.id === activeTab;
        return `<button type="button" class="contador-tab ${active ? "active" : ""}" role="tab" aria-selected="${active}" aria-controls="${t.id}" data-processo-tab="${t.id}">${t.label}</button>`;
      })
      .join("");
    SUB_TABS.forEach((t) => {
      const panel = container.querySelector(`#${t.id}`);
      panel.hidden = t.id !== activeTab;
      if (t.id === activeTab) window[t.module]?.render(panel);
      else if (!visible.includes(t)) panel.innerHTML = "";
    });
  }

  window.ProcessoSeletivoModule = { render };
})();

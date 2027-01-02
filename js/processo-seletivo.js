/**
 * PROCESSO SELETIVO (2027-01-02) — aba do menu que agrupa as telas de seleção.
 * Sub-aba atual: Quadro de Vagas (js/quadro-vagas.js, sem mudança de regra).
 * Só navegação: nenhum dado é lido ou gravado aqui.
 *
 * Sub-aba nova: acrescentar em SUB_TABS { id, label, module } — `id` vira o id
 * do painel e `module` é o objeto global com render(container).
 */
(function () {
  const SUB_TABS = [{ id: "quadro-vagas", label: "Quadro de Vagas", module: "QuadroVagasModule" }];

  let activeTab = SUB_TABS[0].id;

  /**
   * Monta abas e painéis uma única vez. Os painéis são permanentes: a
   * sincronização redesenha a tela e um formulário aberto continua apontando
   * para o painel que está na página.
   */
  function ensureShell(container) {
    if (container.querySelector("[data-processo-tab]")) return;
    container.innerHTML = `
      <div class="contador-tabs" role="tablist" aria-label="Processo Seletivo">
        ${SUB_TABS.map((t) => `<button type="button" class="contador-tab" role="tab" aria-controls="${t.id}" data-processo-tab="${t.id}">${t.label}</button>`).join("")}
      </div>
      ${SUB_TABS.map((t) => `<div id="${t.id}" role="tabpanel" aria-label="${t.label}" hidden></div>`).join("")}`;
    container.querySelectorAll("[data-processo-tab]").forEach((btn) =>
      btn.addEventListener("click", () => {
        activeTab = btn.dataset.processoTab;
        render(container);
      })
    );
  }

  function render(container) {
    if (!container) return;
    ensureShell(container);
    container.querySelectorAll("[data-processo-tab]").forEach((btn) => {
      const active = btn.dataset.processoTab === activeTab;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-selected", String(active));
    });
    SUB_TABS.forEach((t) => {
      const panel = container.querySelector(`#${t.id}`);
      panel.hidden = t.id !== activeTab;
      if (t.id === activeTab) window[t.module]?.render(panel);
    });
  }

  window.ProcessoSeletivoModule = { render };
})();

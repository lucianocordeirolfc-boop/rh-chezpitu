/* ============================================================================
   POLÍTICA DE SENHA — componente compartilhado do Grupo Chez Pitu
   FONTE OFICIAL: hosting/shared/politica-senha.js
   As cópias em hosting/<modulo>/shared/ são geradas a partir daqui (cada site
   do Hosting publica só a própria pasta). Alterou aqui? Copie para todos.

   Regras (espelham functions/politicaSenha.js):
     • mínimo 8 caracteres, com letras E números;
     • troca obrigatória no primeiro acesso — claim `pwdAt` ausente;
     • validade de 90 dias a partir da última troca (`pwdAt`).

   Script CLÁSSICO de propósito (sem import/export): roda igual nos módulos que
   usam o SDK modular 11.9.0 e nos que usam o compat 10.12.2. Não depende do
   Firebase — recebe o ID token por callback e fala com a Cloud Function
   `senhaPolitica` por fetch.

   Uso típico, depois do login e antes de liberar a tela:

     const st = CPSenha.status(claims);
     if (st.precisaTrocar) {
       await CPSenha.exigirTroca({
         email: user.email,
         motivo: st.motivo,
         getToken: () => user.getIdToken(),
         sair: () => auth.signOut(),          // botão "Sair" da tela bloqueante
       });
       await user.getIdToken(true);           // renova o token com o novo pwdAt
     }
============================================================================ */
(function (global) {
  'use strict';

  var MIN_CARACTERES = 8;
  var DIAS_VALIDADE = 90;
  var DIA_MS = 24 * 60 * 60 * 1000;
  var VALIDADE_MS = DIAS_VALIDADE * DIA_MS;
  var ENDPOINT = 'https://us-central1-chez-pitu-rh.cloudfunctions.net/senhaPolitica';

  var TEXTO_REGRA = 'A senha deve ter no mínimo ' + MIN_CARACTERES +
    ' caracteres, contendo letras e números.';

  /** Valida a senha contra a política. Retorna { ok, erro }. */
  function validar(senha) {
    var s = String(senha == null ? '' : senha);
    if (s.length < MIN_CARACTERES) {
      return { ok: false, erro: 'A senha deve ter ao menos ' + MIN_CARACTERES + ' caracteres.' };
    }
    if (!/[A-Za-zÀ-ÿ]/.test(s)) return { ok: false, erro: 'A senha deve conter ao menos uma letra.' };
    if (!/[0-9]/.test(s)) return { ok: false, erro: 'A senha deve conter ao menos um número.' };
    return { ok: true, erro: '' };
  }

  /** Requisitos individuais — usados para o checklist ao vivo da tela. */
  function requisitos(senha) {
    var s = String(senha == null ? '' : senha);
    return [
      { texto: 'Mínimo de ' + MIN_CARACTERES + ' caracteres', ok: s.length >= MIN_CARACTERES },
      { texto: 'Pelo menos uma letra', ok: /[A-Za-zÀ-ÿ]/.test(s) },
      { texto: 'Pelo menos um número', ok: /[0-9]/.test(s) },
    ];
  }

  /**
   * Situação da senha a partir das claims do ID token.
   * @returns {{precisaTrocar:boolean, motivo:string, pwdAt:number, diasRestantes:number}}
   *          motivo: 'primeiro-acesso' | 'expirada' | ''
   */
  function status(claims, agora) {
    var ref = typeof agora === 'number' ? agora : Date.now();
    var pwdAt = Number((claims || {}).pwdAt) || 0;
    if (!pwdAt) return { precisaTrocar: true, motivo: 'primeiro-acesso', pwdAt: 0, diasRestantes: 0 };
    var restam = Math.ceil((pwdAt + VALIDADE_MS - ref) / DIA_MS);
    return {
      precisaTrocar: restam <= 0,
      motivo: restam <= 0 ? 'expirada' : '',
      pwdAt: pwdAt,
      diasRestantes: Math.max(0, restam),
    };
  }

  /** Chama a Cloud Function `senhaPolitica` (callable) via fetch. */
  async function chamar(getToken, payload) {
    var token = await getToken();
    var resp = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
      body: JSON.stringify({ data: payload }),
    });
    var corpo = await resp.json().catch(function () { return {}; });
    if (!resp.ok || corpo.error) {
      var err = corpo.error || {};
      throw new Error(err.message || 'Não foi possível alterar a senha. Tente novamente.');
    }
    return corpo.result || {};
  }

  /* ── Estilos da tela bloqueante (injetados uma única vez) ────────────────── */
  function injetarEstilo() {
    if (document.getElementById('cp-senha-estilo')) return;
    var st = document.createElement('style');
    st.id = 'cp-senha-estilo';
    st.textContent = [
      '.cp-senha-bg{position:fixed;inset:0;z-index:99999;background:rgba(2,6,23,.82);',
      '  display:flex;align-items:flex-start;justify-content:center;padding:2rem 1rem;overflow:auto;',
      '  font-family:Montserrat,system-ui,-apple-system,"Segoe UI",sans-serif;}',
      '.cp-senha-cx{background:var(--cp-branco,#fff);color:var(--cp-navy,#133169);border-radius:16px;',
      '  width:100%;max-width:430px;padding:1.6rem 1.5rem;box-shadow:0 30px 60px rgba(2,6,23,.4);}',
      '.cp-senha-cx h2{margin:0 0 .4rem;font-size:1.15rem;font-family:Cinzel,Georgia,serif;color:var(--cp-navy,#133169);}',
      '.cp-senha-cx p.cp-sub{margin:0 0 1rem;font-size:.86rem;line-height:1.5;color:#475569;}',
      '.cp-senha-cx label{display:block;font-size:.75rem;text-transform:uppercase;letter-spacing:.04em;',
      '  color:#64748b;margin:.7rem 0 .25rem;font-weight:600;}',
      '.cp-senha-cx input{width:100%;box-sizing:border-box;padding:.6rem .7rem;border:1px solid #cbd5e1;',
      '  border-radius:8px;font-size:.95rem;background:#fff;color:#0f172a;}',
      '.cp-senha-cx input:focus{outline:none;border-color:var(--cp-pessego,#FFBC7D);box-shadow:0 0 0 3px rgba(255,188,125,.35);}',
      '.cp-senha-reqs{list-style:none;margin:.6rem 0 0;padding:0;}',
      '.cp-senha-reqs li{font-size:.78rem;color:#64748b;padding:.1rem 0;}',
      '.cp-senha-reqs li.ok{color:#15803d;}',
      '.cp-senha-reqs li::before{content:"○ ";}',
      '.cp-senha-reqs li.ok::before{content:"✔ ";}',
      '.cp-senha-msg{display:none;font-size:.83rem;padding:.55rem .8rem;border-radius:8px;margin-top:.9rem;}',
      '.cp-senha-msg.err{display:block;background:#fee2e2;color:#b91c1c;}',
      '.cp-senha-msg.ok{display:block;background:#dcfce7;color:#15803d;}',
      '.cp-senha-acoes{display:flex;gap:.6rem;align-items:center;margin-top:1.1rem;}',
      '.cp-senha-cx button{font:inherit;cursor:pointer;border-radius:9px;padding:.65rem 1.2rem;border:1px solid transparent;}',
      '.cp-senha-cx button.pri{flex:1;background:var(--cp-pessego,#FFBC7D);color:#12294F;font-weight:700;}',
      '.cp-senha-cx button.pri:disabled{opacity:.6;cursor:not-allowed;}',
      '.cp-senha-cx button.sec{background:transparent;border-color:#cbd5e1;color:#475569;}',
      '.cp-senha-nota{font-size:.75rem;color:#94a3b8;margin-top:.9rem;}',
    ].join('');
    document.head.appendChild(st);
  }

  /**
   * Abre a tela bloqueante de troca de senha. Só resolve quando a senha é
   * trocada com sucesso (o chamador deve então renovar o ID token).
   * @param {{email:string, motivo?:string, getToken:function, sair?:function}} opcoes
   * @returns {Promise<{pwdAt:number}>}
   */
  function exigirTroca(opcoes) {
    var cfg = opcoes || {};
    injetarEstilo();

    var titulo = cfg.motivo === 'expirada' ? 'Sua senha expirou' : 'Defina sua senha de acesso';
    var sub = cfg.motivo === 'expirada'
      ? 'Por segurança, a senha deve ser trocada a cada ' + DIAS_VALIDADE + ' dias. Crie uma nova senha para continuar.'
      : 'Este é o seu primeiro acesso com esta senha. Crie uma senha pessoal para continuar — ela vale por ' + DIAS_VALIDADE + ' dias.';

    var bg = document.createElement('div');
    bg.className = 'cp-senha-bg';
    bg.innerHTML =
      '<div class="cp-senha-cx" role="dialog" aria-modal="true" aria-labelledby="cp-senha-tit">' +
        '<h2 id="cp-senha-tit"></h2>' +
        '<p class="cp-sub"></p>' +
        '<label for="cp-senha-atual">Senha atual</label>' +
        '<input type="password" id="cp-senha-atual" autocomplete="current-password">' +
        '<label for="cp-senha-nova">Nova senha</label>' +
        '<input type="password" id="cp-senha-nova" autocomplete="new-password">' +
        '<ul class="cp-senha-reqs" id="cp-senha-reqs"></ul>' +
        '<label for="cp-senha-conf">Confirmar nova senha</label>' +
        '<input type="password" id="cp-senha-conf" autocomplete="new-password">' +
        '<div class="cp-senha-msg" id="cp-senha-msg"></div>' +
        '<div class="cp-senha-acoes">' +
          '<button type="button" class="pri" id="cp-senha-ok">Salvar nova senha</button>' +
          '<button type="button" class="sec" id="cp-senha-sair">Sair</button>' +
        '</div>' +
        '<div class="cp-senha-nota"></div>' +
      '</div>';

    bg.querySelector('#cp-senha-tit').textContent = titulo;
    bg.querySelector('.cp-sub').textContent = sub;
    bg.querySelector('.cp-senha-nota').textContent = TEXTO_REGRA +
      (cfg.email ? ' Conta: ' + cfg.email : '');
    document.body.appendChild(bg);

    var elAtual = bg.querySelector('#cp-senha-atual');
    var elNova = bg.querySelector('#cp-senha-nova');
    var elConf = bg.querySelector('#cp-senha-conf');
    var elReqs = bg.querySelector('#cp-senha-reqs');
    var elMsg = bg.querySelector('#cp-senha-msg');
    var btnOk = bg.querySelector('#cp-senha-ok');
    var btnSair = bg.querySelector('#cp-senha-sair');

    function pintarRequisitos() {
      elReqs.innerHTML = requisitos(elNova.value).map(function (r) {
        return '<li class="' + (r.ok ? 'ok' : '') + '">' + r.texto + '</li>';
      }).join('');
    }
    function msg(texto, tipo) {
      elMsg.textContent = texto || '';
      elMsg.className = 'cp-senha-msg' + (texto ? ' ' + tipo : '');
    }
    pintarRequisitos();
    elNova.addEventListener('input', pintarRequisitos);
    setTimeout(function () { elAtual.focus(); }, 50);

    return new Promise(function (resolve) {
      async function salvar() {
        var atual = elAtual.value;
        var nova = elNova.value;
        if (!atual) { msg('Informe a senha atual.', 'err'); elAtual.focus(); return; }
        var v = validar(nova);
        if (!v.ok) { msg(v.erro, 'err'); elNova.focus(); return; }
        if (nova !== elConf.value) { msg('A confirmação não confere com a nova senha.', 'err'); elConf.focus(); return; }
        if (nova === atual) { msg('A nova senha deve ser diferente da atual.', 'err'); elNova.focus(); return; }

        btnOk.disabled = true;
        var rotulo = btnOk.textContent;
        btnOk.textContent = 'Salvando…';
        msg('', '');
        try {
          var r = await chamar(cfg.getToken, { action: 'alterar', senhaAtual: atual, novaSenha: nova });
          msg('Senha alterada. Continuando…', 'ok');
          setTimeout(function () {
            if (bg.parentNode) bg.parentNode.removeChild(bg);
            resolve({ pwdAt: r.pwdAt || Date.now() });
          }, 900);
        } catch (e) {
          msg(e.message || 'Não foi possível alterar a senha.', 'err');
          btnOk.disabled = false;
          btnOk.textContent = rotulo;
        }
      }

      btnOk.addEventListener('click', salvar);
      [elAtual, elNova, elConf].forEach(function (el) {
        el.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') salvar(); });
      });
      btnSair.addEventListener('click', function () {
        if (bg.parentNode) bg.parentNode.removeChild(bg);
        if (typeof cfg.sair === 'function') cfg.sair();
      });
    });
  }

  /**
   * Atalho para os módulos: verifica as claims e, se preciso, bloqueia a tela
   * até a troca. Devolve true quando o acesso pode seguir.
   * @param {{user:object, claims:object, sair?:function}} opcoes
   */
  async function garantir(opcoes) {
    var cfg = opcoes || {};
    var st = status(cfg.claims);
    if (!st.precisaTrocar) return true;
    await exigirTroca({
      email: cfg.user && cfg.user.email,
      motivo: st.motivo,
      getToken: function () { return cfg.user.getIdToken(); },
      sair: cfg.sair,
    });
    await cfg.user.getIdToken(true); // recarrega as claims com o novo pwdAt
    return true;
  }

  global.CPSenha = {
    MIN_CARACTERES: MIN_CARACTERES,
    DIAS_VALIDADE: DIAS_VALIDADE,
    TEXTO_REGRA: TEXTO_REGRA,
    validar: validar,
    requisitos: requisitos,
    status: status,
    exigirTroca: exigirTroca,
    garantir: garantir,
  };
})(typeof window !== 'undefined' ? window : globalThis);

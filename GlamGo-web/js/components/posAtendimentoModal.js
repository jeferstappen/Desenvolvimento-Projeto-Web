/**
 * GlamGo - Módulo Pós-Atendimento, Pagamentos, Reembolso e Avaliações Cegas
 * Cobre:
 *  - RF03: Freelancer adiciona serviços adicionais antes de encerrar o serviço
 *  - RF04: Reembolso ao cliente via Saldo na conta, PIX ou Conta Bancária
 *  - RF05: Pagamento do cliente após término (PIX, Crédito, Débito Virtual/Online, Apple/Google Pay, Saldo/Cashback)
 *  - RF15: Cliente avalia Freelancer e Salão Parceiro (1-5 estrelas, tags descritivas, comentário público)
 *  - RF16: Freelancer e Salão Parceiro avaliam Cliente (1-5 estrelas, tags operacionais)
 *  - RF17: Histórico de avaliações, média e comentários públicos no perfil + média da Cliente nas solicitações
 *  - RF18: Avaliação simultânea (cega) — libera visualização e recálculo da média somente após ambos avaliarem ou 24h
 */

// =========================================================================
// RF03: FINALIZAR ATENDIMENTO COM SERVIÇOS ADICIONAIS (FREELANCER)
// =========================================================================
window._finalizarExtras = [];

window.UI.openFinalizarAtendimentoModal = function(idAtendimento) {
  const state = window.appState.getState();
  const at = idAtendimento
    ? (state.atendimentos || []).find(a => a.id_atendimento == idAtendimento)
    : (state.atendimentos || []).find(a => a.status === 'Em Andamento');

  if (!at) {
    UI.showToast('Nenhum atendimento em andamento encontrado.', 'info');
    return;
  }

  window._finalizarExtras = [];
  window._finalizarAtendimentoId = at.id_atendimento;
  renderFinalizarAtendimentoContent(at);
};

function renderFinalizarAtendimentoContent(at) {
  const state = window.appState.getState();
  const proId = (state.currentUser && state.currentUser.id_usuario) || at.id_freelancer || 2;
  const catalogo = window.appState.getServicosByUsuario ? window.appState.getServicosByUsuario(proId) : [];
  const valorOriginal = parseFloat(at.valor_total || 0);
  const valorExtrasFree = window._finalizarExtras
    .filter(i => i.origem !== 'salao')
    .reduce((s, i) => s + parseFloat(i.preco || 0), 0);
  const valorInsumosSalao = window._finalizarExtras
    .filter(i => i.origem === 'salao')
    .reduce((s, i) => s + parseFloat(i.preco || 0), 0);

  const novoTotal = valorOriginal + valorExtrasFree + valorInsumosSalao;
  const taxaPct = window.appState.getTaxaPlataformaPercentual ? window.appState.getTaxaPlataformaPercentual() : 10;
  const taxaPlat = Math.round((valorOriginal + valorExtrasFree) * (taxaPct / 100) * 100) / 100;
  const taxaSalaoBase = parseFloat(at.taxa_salao || 0);
  const novaTaxaSalao = Math.round((taxaSalaoBase + valorInsumosSalao) * 100) / 100;
  const novoLiquido = Math.round((novoTotal - taxaPlat - novaTaxaSalao) * 100) / 100;

  const insumosRapidosSalao = [
    { nome: 'Ampola de Tratamento', preco: 45.00 },
    { nome: 'Coloração Específica', preco: 65.00 },
    { nome: 'Máscara Profissional', preco: 35.00 }
  ];

  UI.openModal(`
    <div style="max-height: 85vh; overflow-y: auto; padding-right: 2px;">
      <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 12px;">
        <div>
          <span class="badge badge-emerald" style="font-size: 0.68rem;">RF03 & RF13 • Encerramento & Adicionais</span>
          <h3 class="modal-title" style="margin: 4px 0 0 0;">Finalizar Atendimento</h3>
          <p class="text-xs text-muted" style="margin: 2px 0 0 0;">Lance serviços extras ou insumos específicos do salão antes de fechar:</p>
        </div>
        <button class="btn-ghost" onclick="UI.closeModal()">✕</button>
      </div>

      <!-- Resumo Original -->
      <div style="background: var(--bg-subtle); border: 1px solid var(--border-light); border-radius: var(--radius-sm); padding: 12px; margin-bottom: 12px; font-size: 0.82rem;">
        <div class="flex justify-between" style="margin-bottom: 4px;">
          <span class="text-secondary">Cliente:</span>
          <strong>${at.cliente_nome || 'Cliente'}</strong>
        </div>
        <div class="flex justify-between" style="margin-bottom: 4px;">
          <span class="text-secondary">Serviço Inicial:</span>
          <strong style="text-align: right; max-width: 65%;">${at.servico}</strong>
        </div>
        <div class="flex justify-between">
          <span class="text-secondary">Valor Inicial:</span>
          <strong class="text-teal">R$ ${valorOriginal.toFixed(2)}</strong>
        </div>
      </div>

      <!-- MODALIDADE 3 (RF13): Insumos Específicos / Extras do Salão (Repasse Direto ao Salão) -->
      <div class="surface-card" style="padding: 12px; margin-bottom: 12px; border: 1.5px solid #0D9488; background: rgba(13,148,136,0.04);">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;">
          <div class="text-xs font-extrabold text-teal">🧴 Insumos Específicos do Salão (RF13)</div>
          <span class="badge badge-teal" style="font-size: 0.62rem;">100% repassado ao Salão</span>
        </div>
        <p class="text-xs text-muted" style="margin: 0 0 8px 0; line-height: 1.35;">
          Utilizou algum produto de alto custo do salão? O valor será somado e repassado diretamente ao Salão Parceiro no Split Payment.
        </p>
        <div style="display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 8px;">
          ${insumosRapidosSalao.map(ins => `
            <button type="button" class="btn btn-sm btn-outline-teal" style="font-size: 0.7rem; padding: 4px 8px;"
              onclick="window.adicionarExtraAtendimento('${ins.nome}', ${ins.preco}, 'salao')">
              + ${ins.nome} (R$ ${ins.preco.toFixed(0)})
            </button>
          `).join('')}
        </div>
        <div style="display: grid; grid-template-columns: 1.5fr 1fr auto; gap: 6px; align-items: center;">
          <input type="text" id="insumo-salao-nome" placeholder="Ex: Ampola Kérastase" style="padding: 7px 8px; font-size: 0.78rem;" />
          <input type="number" id="insumo-salao-preco" placeholder="R$ 45.00" step="0.50" min="1" style="padding: 7px 8px; font-size: 0.78rem;" />
          <button type="button" class="btn btn-sm btn-emerald" style="padding: 7px 10px;" onclick="window.adicionarInsumoSalaoManual()">+</button>
        </div>
      </div>

      <!-- Serviços Adicionais da Freelancer (RF03) -->
      <div class="surface-card" style="padding: 12px; margin-bottom: 12px; border: 1px dashed var(--border-subtle);">
        <div class="text-xs font-bold text-primary" style="margin-bottom: 8px;">✂️ Serviços Adicionais da Freelancer (RF03)</div>
        ${catalogo.length > 0 ? `
          <div style="display: flex; flex-wrap: wrap; gap: 5px; margin-bottom: 8px;">
            ${catalogo.slice(0, 4).map(s => `
              <button type="button" class="btn btn-sm btn-secondary" style="font-size: 0.7rem; padding: 4px 8px;"
                onclick="window.adicionarExtraAtendimento('${(s.nome || '').replace(/'/g, '')}', ${parseFloat(s.preco || 0)}, 'freelancer')">
                + ${s.nome} (R$ ${parseFloat(s.preco).toFixed(0)})
              </button>
            `).join('')}
          </div>
        ` : ''}
        <div style="display: grid; grid-template-columns: 1.5fr 1fr auto; gap: 6px; align-items: center;">
          <input type="text" id="extra-servico-nome" placeholder="Ex: Hidratação Express" style="padding: 7px 8px; font-size: 0.78rem;" />
          <input type="number" id="extra-servico-preco" placeholder="R$ 40.00" step="0.50" min="1" style="padding: 7px 8px; font-size: 0.78rem;" />
          <button type="button" class="btn btn-sm btn-primary" style="padding: 7px 10px;" onclick="window.adicionarExtraManual()">+</button>
        </div>
      </div>

      <!-- Lista de Itens Adicionais Incluídos -->
      ${window._finalizarExtras.length > 0 ? `
        <div style="margin-bottom: 12px;">
          <div class="text-xs font-bold text-teal" style="text-transform: uppercase; margin-bottom: 6px;">
            Itens Adicionais no Fechamento (${window._finalizarExtras.length})
          </div>
          <div style="display: flex; flex-direction: column; gap: 6px;">
            ${window._finalizarExtras.map((ex, idx) => `
              <div style="display: flex; justify-content: space-between; align-items: center; background: ${ex.origem === 'salao' ? 'rgba(13,148,136,0.08)' : 'rgba(16,185,129,0.08)'}; border: 1px solid ${ex.origem === 'salao' ? 'rgba(13,148,136,0.35)' : 'rgba(16,185,129,0.3)'}; padding: 8px 10px; border-radius: var(--radius-xs); font-size: 0.78rem;">
                <div>
                  <span>${ex.origem === 'salao' ? '🧴' : '✂️'} <strong>${ex.nome}</strong></span>
                  ${ex.origem === 'salao' ? `<span class="badge badge-teal" style="font-size: 0.6rem; margin-left: 4px; padding: 1px 5px;">Repasse Salão</span>` : ''}
                </div>
                <div style="display: flex; align-items: center; gap: 8px;">
                  <strong class="text-emerald">+ R$ ${parseFloat(ex.preco).toFixed(2)}</strong>
                  <button type="button" class="btn-ghost" style="color: #EF4444; padding: 2px 5px;" onclick="window.removerExtraAtendimento(${idx})">✕</button>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      ` : ''}

      <!-- Resumo Financeiro Atualizado (Split Payment) -->
      <div style="background: linear-gradient(135deg, rgba(13,148,136,0.08), rgba(16,185,129,0.08)); border: 1.5px solid var(--primary-teal); border-radius: var(--radius-sm); padding: 12px; margin-bottom: 14px; font-size: 0.78rem;">
        <div class="flex justify-between" style="margin-bottom: 3px;">
          <span>Serviço Base + Extras Freelancer:</span>
          <strong>R$ ${(valorOriginal + valorExtrasFree).toFixed(2)}</strong>
        </div>
        ${valorInsumosSalao > 0 ? `
          <div class="flex justify-between" style="margin-bottom: 3px; color: var(--primary-teal);">
            <span>🧴 Insumos Específicos do Salão (Repasse Direto):</span>
            <strong>+ R$ ${valorInsumosSalao.toFixed(2)}</strong>
          </div>
        ` : ''}
        <div class="flex justify-between" style="margin-bottom: 3px;">
          <span class="text-muted">Repasse Salão (${taxaSalaoBase > 0 ? `Locação R$ ${taxaSalaoBase.toFixed(2)} + ` : ''}Insumos R$ ${valorInsumosSalao.toFixed(2)}):</span>
          <span class="text-muted">- R$ ${novaTaxaSalao.toFixed(2)}</span>
        </div>
        <div class="flex justify-between" style="margin-bottom: 3px;">
          <span class="text-muted">Taxa Plataforma (${taxaPct}%):</span>
          <span class="text-muted">- R$ ${taxaPlat.toFixed(2)}</span>
        </div>
        <div class="flex justify-between items-center" style="border-top: 1px dashed var(--border-subtle); padding-top: 8px; margin-top: 6px;">
          <div>
            <div class="text-xs text-muted">Total p/ Cliente</div>
            <strong class="text-primary" style="font-size: 1rem;">R$ ${novoTotal.toFixed(2)}</strong>
          </div>
          <div style="text-align: right;">
            <div class="text-xs text-muted">Seu Repasse Líquido</div>
            <strong class="text-emerald" style="font-size: 1.05rem;">R$ ${novoLiquido.toFixed(2)}</strong>
          </div>
        </div>
      </div>

      <button type="button" class="btn btn-emerald" style="width: 100%; margin-bottom: 8px; font-weight: 800;" onclick="window.confirmarFinalizacaoComExtras(${at.id_atendimento})">
        ✓ Confirmar Término e Liberar Pagamento
      </button>
      <button type="button" class="btn btn-ghost" style="width: 100%;" onclick="UI.closeModal()">Voltar</button>
    </div>
  `);
}

window.adicionarExtraAtendimento = function(nome, preco, origem = 'freelancer') {
  window._finalizarExtras.push({ nome, preco: parseFloat(preco) || 0, origem });
  const at = (window.appState.getState().atendimentos || []).find(a => a.id_atendimento == window._finalizarAtendimentoId);
  if (at) renderFinalizarAtendimentoContent(at);
};

window.adicionarInsumoSalaoManual = function() {
  const nome = document.getElementById('insumo-salao-nome')?.value.trim();
  const preco = parseFloat(document.getElementById('insumo-salao-preco')?.value);
  if (!nome || isNaN(preco) || preco <= 0) {
    UI.showToast('Informe o nome e o valor do insumo específico do salão.', 'error');
    return;
  }
  window.adicionarExtraAtendimento(nome, preco, 'salao');
};

window.adicionarExtraManual = function() {
  const nome = document.getElementById('extra-servico-nome')?.value.trim();
  const preco = parseFloat(document.getElementById('extra-servico-preco')?.value);
  if (!nome || isNaN(preco) || preco <= 0) {
    UI.showToast('Informe o nome e o valor do serviço adicional.', 'error');
    return;
  }
  window.adicionarExtraAtendimento(nome, preco, 'freelancer');
};

window.removerExtraAtendimento = function(idx) {
  window._finalizarExtras.splice(idx, 1);
  const at = (window.appState.getState().atendimentos || []).find(a => a.id_atendimento == window._finalizarAtendimentoId);
  if (at) renderFinalizarAtendimentoContent(at);
};

window.confirmarFinalizacaoComExtras = async function(idAtendimento) {
  const extras = [...window._finalizarExtras];
  const finalizado = await window.appState.finalizarAtendimentoAtual(extras, idAtendimento);
  UI.closeModal();
  UI.showToast('Atendimento encerrado! Opções de pagamento liberadas para a cliente.', 'success');
  if (window.router) window.router.renderCurrentRoute();

  // RF16: Convidar Freelancer a avaliar a Cliente após o encerramento
  if (finalizado) {
    setTimeout(() => {
      UI.openAvaliacaoModal(finalizado.id_atendimento, 'Freelancer');
    }, 350);
  }
};

// =========================================================================
// RF05: CHECKOUT PÓS-ATENDIMENTO DO CLIENTE (5 MODALIDADES DE PAGAMENTO)
// PIX | Cartão de Crédito | Cartão de Débito Virtual/Online | Apple/Google Pay | Saldo/Cashback
// =========================================================================
window._checkoutMetodoSelecionado = 'pix';

window.UI.openPagamentoAtendimentoModal = function(idAtendimento) {
  const state = window.appState.getState();
  const at = (state.atendimentos || []).find(a => a.id_atendimento == idAtendimento);
  if (!at) return;

  window._checkoutAtendimentoId = at.id_atendimento;
  window._checkoutMetodoSelecionado = 'pix';
  renderCheckoutClienteContent(at);
};

function renderCheckoutClienteContent(at) {
  const state = window.appState.getState();
  const saldoCliente = parseFloat((state.rolesData.cliente && state.rolesData.cliente.saldo) || (state.currentUser && state.currentUser.saldo) || 0);
  const total = parseFloat(at.valor_total || 0);
  const metodo = window._checkoutMetodoSelecionado || 'pix';
  const saldoSuficiente = saldoCliente >= total;
  const cartaoSalvo = (state.formasPagamento && state.formasPagamento.cliente) || {};

  let extrasLista = [];
  try {
    const parsed = at.servicos_adicionais_json ? JSON.parse(at.servicos_adicionais_json) : [];
    if (Array.isArray(parsed)) extrasLista = parsed.filter(i => i.adicionado_pos_termino);
  } catch (e) {}

  const opcoes = [
    { id: 'pix', icon: '⚡', titulo: 'PIX Instantâneo', sub: 'QR Code ou Copia e Cola com aprovação na hora (+2% cashback)' },
    { id: 'cartao_credito', icon: '💳', titulo: 'Cartão de Crédito', sub: `${cartaoSalvo.credito?.numero_mascarado || cartaoSalvo.numero_mascarado || '•••• 4242'} • Parcele em até 3x sem juros` },
    { id: 'cartao_debito', icon: '🏧', titulo: 'Cartão de Débito Virtual / Online', sub: `${cartaoSalvo.debito?.numero_mascarado || 'Débito virtual instantâneo'} • Sem tarifas` },
    { id: 'apple_pay', icon: '🍎', titulo: 'Apple Pay', sub: 'Carteira Digital • Pagamento por biometria / Face ID' },
    { id: 'google_pay', icon: '🤖', titulo: 'Google Pay', sub: 'Carteira Digital • Pagamento rápido com 1 toque' },
    { id: 'saldo_carteira', icon: '💎', titulo: 'Saldo em Carteira / Cashback', sub: `Disponível: R$ ${saldoCliente.toFixed(2)} ${saldoSuficiente ? '(Suficiente ✓)' : '(Saldo insuficiente)'}`, disabled: !saldoSuficiente }
  ];

  UI.openModal(`
    <div style="max-height: 85vh; overflow-y: auto; padding-right: 2px;">
      <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 12px;">
        <div>
          <span class="badge badge-teal" style="font-size: 0.68rem;">RF05 • Pagamento Pós-Atendimento</span>
          <h3 class="modal-title" style="margin: 4px 0 0 0;">Pagar pelo Serviço</h3>
          <p class="text-xs text-muted" style="margin: 2px 0 0 0;">O atendimento foi finalizado. Escolha sua forma de pagamento:</p>
        </div>
        <button class="btn-ghost" onclick="UI.closeModal()">✕</button>
      </div>

      <!-- Resumo da Conta -->
      <div style="background: var(--bg-subtle); border: 1px solid var(--border-light); border-radius: var(--radius-sm); padding: 12px; margin-bottom: 14px; font-size: 0.82rem;">
        <div class="flex justify-between" style="margin-bottom: 4px;">
          <span class="text-secondary">Profissional:</span>
          <strong>${at.freelancer_nome || 'Profissional'}</strong>
        </div>
        <div class="flex justify-between" style="margin-bottom: 4px;">
          <span class="text-secondary">Serviço(s):</span>
          <strong style="text-align: right; max-width: 65%;">${at.servico}</strong>
        </div>
        ${extrasLista.length > 0 ? `
          <div style="background: rgba(16,185,129,0.08); padding: 6px 8px; border-radius: 6px; margin: 6px 0; font-size: 0.75rem;">
            <strong>Serviços adicionais incluídos:</strong>
            ${extrasLista.map(e => `<div>• ${e.nome} (+R$ ${parseFloat(e.preco).toFixed(2)})</div>`).join('')}
          </div>
        ` : ''}
        <div class="flex justify-between items-center" style="border-top: 1px dashed var(--border-subtle); padding-top: 8px; margin-top: 6px;">
          <span class="font-bold">Total a Pagar:</span>
          <strong class="text-emerald" style="font-size: 1.2rem;">R$ ${total.toFixed(2)}</strong>
        </div>
      </div>

      <!-- Opções de Pagamento (RF05) -->
      <div style="display: flex; flex-direction: column; gap: 8px; margin-bottom: 16px;">
        ${opcoes.map(op => {
          const active = metodo === op.id;
          return `
            <div onclick="${op.disabled ? "UI.showToast('Saldo insuficiente na carteira. Escolha outro método.', 'error')" : `window.selecionarMetodoCheckout('${op.id}')`}"
              style="display: flex; align-items: center; gap: 12px; padding: 11px 12px; border-radius: var(--radius-sm); cursor: ${op.disabled ? 'not-allowed' : 'pointer'}; opacity: ${op.disabled ? '0.55' : '1'}; border: 2px solid ${active ? 'var(--primary-teal)' : 'var(--border-light)'}; background: ${active ? 'rgba(13,148,136,0.08)' : 'var(--bg-surface)'};">
              <div style="font-size: 1.3rem; flex-shrink: 0;">${op.icon}</div>
              <div style="flex: 1; min-width: 0;">
                <div class="font-bold text-sm text-primary">${op.titulo}</div>
                <div class="text-xs text-muted">${op.sub}</div>
              </div>
              <div style="width: 18px; height: 18px; border-radius: 50%; border: 2px solid ${active ? 'var(--primary-teal)' : 'var(--border-subtle)'}; display: flex; align-items: center; justify-content: center;">
                ${active ? `<div style="width: 10px; height: 10px; border-radius: 50%; background: var(--primary-teal);"></div>` : ''}
              </div>
            </div>
          `;
        }).join('')}
      </div>

      ${metodo === 'pix' ? `
        <div style="background: #ECFDF5; border: 1px solid #A7F3D0; border-radius: var(--radius-sm); padding: 10px 12px; margin-bottom: 14px; font-size: 0.76rem; color: #065F46;">
          ⚡ <strong>PIX Copia e Cola gerado:</strong> <code>00020126580014BR.GOV.BCB.PIX...GLAMGO${at.id_atendimento}</code>
        </div>
      ` : ''}

      <button type="button" class="btn btn-emerald" style="width: 100%; font-weight: 800; margin-bottom: 8px;" onclick="window.confirmarPagamentoClienteAction(${at.id_atendimento})">
        🔒 Confirmar Pagamento • R$ ${total.toFixed(2)}
      </button>
      <button type="button" class="btn btn-ghost" style="width: 100%;" onclick="UI.closeModal()">Pagar Depois</button>
    </div>
  `);
}

window.selecionarMetodoCheckout = function(metodo) {
  window._checkoutMetodoSelecionado = metodo;
  const at = (window.appState.getState().atendimentos || []).find(a => a.id_atendimento == window._checkoutAtendimentoId);
  if (at) renderCheckoutClienteContent(at);
};

window.confirmarPagamentoClienteAction = async function(idAtendimento) {
  const metodo = window._checkoutMetodoSelecionado || 'pix';
  try {
    const res = await window.appState.pagarAtendimento(idAtendimento, metodo);
    UI.closeModal();
    const cb = res && res.cashback_gerado > 0 ? ` (+R$ ${res.cashback_gerado.toFixed(2)} de cashback!)` : '';
    UI.showToast(`Pagamento aprovado com sucesso!${cb}`, 'success');
    if (window.router) window.router.renderCurrentRoute();

    // RF15: Convidar Cliente a avaliar a Profissional e o Salão Parceiro
    setTimeout(() => {
      UI.openAvaliacaoModal(idAtendimento, 'Cliente');
    }, 350);
  } catch (err) {
    UI.showToast(err.message || 'Erro ao processar pagamento.', 'error');
  }
};

// =========================================================================
// RF04: REEMBOLSO AO CLIENTE (SALDO NA CONTA, PIX OU CONTA BANCÁRIA)
// =========================================================================
window._reembolsoDestino = 'saldo';

window.UI.openReembolsoModal = function(idAtendimento) {
  const state = window.appState.getState();
  const at = (state.atendimentos || []).find(a => a.id_atendimento == idAtendimento);
  if (!at) return;

  window._reembolsoAtendimentoId = at.id_atendimento;
  window._reembolsoDestino = 'saldo';
  renderReembolsoModalContent(at);
};

function renderReembolsoModalContent(at) {
  const destino = window._reembolsoDestino || 'saldo';
  const valor = parseFloat(at.valor_total || 0);

  UI.openModal(`
    <div style="max-height: 84vh; overflow-y: auto; padding-right: 2px;">
      <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 12px;">
        <div>
          <span class="badge badge-amber" style="font-size: 0.68rem;">RF04 • Solicitação de Reembolso</span>
          <h3 class="modal-title" style="margin: 4px 0 0 0;">Como deseja receber seu reembolso?</h3>
          <p class="text-xs text-muted" style="margin: 2px 0 0 0;">Atendimento #${at.id_atendimento} • ${at.servico}</p>
        </div>
        <button class="btn-ghost" onclick="UI.closeModal()">✕</button>
      </div>

      <div style="background: var(--bg-subtle); padding: 12px; border-radius: var(--radius-sm); margin-bottom: 14px; display: flex; justify-content: space-between; align-items: center;">
        <span class="text-sm text-secondary">Valor a reembolsar:</span>
        <strong class="text-emerald" style="font-size: 1.15rem;">R$ ${valor.toFixed(2)}</strong>
      </div>

      <!-- 3 Opções de Reembolso (RF04) -->
      <div style="display: flex; flex-direction: column; gap: 8px; margin-bottom: 14px;">
        <div onclick="window.selecionarDestinoReembolso('saldo')"
          style="padding: 12px; border-radius: var(--radius-sm); cursor: pointer; border: 2px solid ${destino === 'saldo' ? 'var(--primary-teal)' : 'var(--border-light)'}; background: ${destino === 'saldo' ? 'rgba(13,148,136,0.08)' : 'var(--bg-surface)'};">
          <div class="font-bold text-sm text-primary">💎 Deixar como Saldo na Conta GlamGo</div>
          <div class="text-xs text-muted">Crédito instantâneo para usar em próximos serviços (Saldo/Cashback)</div>
        </div>

        <div onclick="window.selecionarDestinoReembolso('pix')"
          style="padding: 12px; border-radius: var(--radius-sm); cursor: pointer; border: 2px solid ${destino === 'pix' ? 'var(--primary-teal)' : 'var(--border-light)'}; background: ${destino === 'pix' ? 'rgba(13,148,136,0.08)' : 'var(--bg-surface)'};">
          <div class="font-bold text-sm text-primary">⚡ Receber via PIX</div>
          <div class="text-xs text-muted">Transferência para sua chave PIX informada abaixo</div>
        </div>

        <div onclick="window.selecionarDestinoReembolso('conta_bancaria')"
          style="padding: 12px; border-radius: var(--radius-sm); cursor: pointer; border: 2px solid ${destino === 'conta_bancaria' ? 'var(--primary-teal)' : 'var(--border-light)'}; background: ${destino === 'conta_bancaria' ? 'rgba(13,148,136,0.08)' : 'var(--bg-surface)'};">
          <div class="font-bold text-sm text-primary">🏦 Receber em Conta Bancária</div>
          <div class="text-xs text-muted">Estorno via TED para conta corrente ou poupança de sua titularidade</div>
        </div>
      </div>

      ${destino === 'pix' ? `
        <div class="surface-card" style="padding: 12px; margin-bottom: 14px;">
          <div class="form-group" style="margin-bottom: 8px;">
            <label class="form-label">Tipo de Chave PIX</label>
            <select id="reemb-pix-tipo" style="width: 100%; padding: 9px; border-radius: var(--radius-xs); border: 1px solid var(--border-light); background: var(--bg-surface);">
              <option value="Celular">Celular</option>
              <option value="E-mail">E-mail</option>
              <option value="CPF">CPF</option>
              <option value="Aleatória">Chave Aleatória</option>
            </select>
          </div>
          <div class="form-group" style="margin-bottom: 0;">
            <label class="form-label">Chave PIX</label>
            <input type="text" id="reemb-pix-chave" placeholder="Digite sua chave PIX..." style="width: 100%;" />
          </div>
        </div>
      ` : ''}

      ${destino === 'conta_bancaria' ? `
        <div class="surface-card" style="padding: 12px; margin-bottom: 14px;">
          <div class="form-group" style="margin-bottom: 8px;">
            <label class="form-label">Banco</label>
            <input type="text" id="reemb-banco" placeholder="Ex: Nubank (260), Itaú (341)" style="width: 100%;" />
          </div>
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 8px;">
            <div class="form-group" style="margin: 0;">
              <label class="form-label">Agência</label>
              <input type="text" id="reemb-agencia" placeholder="0001" style="width: 100%;" />
            </div>
            <div class="form-group" style="margin: 0;">
              <label class="form-label">Conta</label>
              <input type="text" id="reemb-conta" placeholder="123456-7" style="width: 100%;" />
            </div>
          </div>
          <div class="form-group" style="margin: 0;">
            <label class="form-label">Titular</label>
            <input type="text" id="reemb-titular" placeholder="Nome completo do titular" style="width: 100%;" />
          </div>
        </div>
      ` : ''}

      <button type="button" class="btn btn-primary" style="width: 100%; margin-bottom: 8px;" onclick="window.confirmarReembolsoAction(${at.id_atendimento}, ${valor})">
        ✓ Confirmar Reembolso
      </button>
      <button type="button" class="btn btn-ghost" style="width: 100%;" onclick="UI.closeModal()">Cancelar</button>
    </div>
  `);
}

window.selecionarDestinoReembolso = function(destino) {
  window._reembolsoDestino = destino;
  const at = (window.appState.getState().atendimentos || []).find(a => a.id_atendimento == window._reembolsoAtendimentoId);
  if (at) renderReembolsoModalContent(at);
};

window.confirmarReembolsoAction = async function(idAtendimento, valor) {
  const destino = window._reembolsoDestino || 'saldo';
  let dadosDestino = {};

  if (destino === 'pix') {
    const chave = document.getElementById('reemb-pix-chave')?.value.trim();
    const tipoChave = document.getElementById('reemb-pix-tipo')?.value || 'Celular';
    if (!chave) {
      UI.showToast('Informe a chave PIX para receber o reembolso.', 'error');
      return;
    }
    dadosDestino = { tipo_chave: tipoChave, chave };
  } else if (destino === 'conta_bancaria') {
    const banco = document.getElementById('reemb-banco')?.value.trim();
    const agencia = document.getElementById('reemb-agencia')?.value.trim();
    const conta = document.getElementById('reemb-conta')?.value.trim();
    const titular = document.getElementById('reemb-titular')?.value.trim();
    if (!banco || !agencia || !conta || !titular) {
      UI.showToast('Preencha todos os dados da conta bancária.', 'error');
      return;
    }
    dadosDestino = { banco, agencia, conta, titular };
  }

  await window.appState.solicitarReembolso({
    id_atendimento: idAtendimento,
    valor,
    destino,
    dados_destino: dadosDestino
  });

  UI.closeModal();
  const label = destino === 'saldo'
    ? `R$ ${parseFloat(valor).toFixed(2)} creditado no seu Saldo GlamGo!`
    : `Reembolso de R$ ${parseFloat(valor).toFixed(2)} via ${destino === 'pix' ? 'PIX' : 'Conta Bancária'} solicitado com sucesso!`;
  UI.showToast(label, 'success');
  if (window.router) window.router.renderCurrentRoute();
};

// =========================================================================
// RF15, RF16, RF17, RF18: SISTEMA DE AVALIAÇÃO BIDIRECIONAL E AVALIAÇÃO CEGA
// =========================================================================
const TAGS_AVALIACAO = {
  Freelancer: ['Pontual', 'Excelente acabamento', 'Simpática', 'Higienização impecável', 'Superou expectativas', 'Atenciosa'],
  Salao: ['Ambiente limpo', 'Boa estrutura', 'Atendimento cordial', 'Fácil acesso', 'Confortável', 'Bem equipado'],
  Cliente: ['Pontual', 'Educada', 'Comunicação clara', 'Local adequado', 'Respeitou normas', 'Pagamento sem problemas', 'Atraso']
};

window._avalState = {
  notaPrincipal: 5,
  tagsPrincipal: [],
  comentarioPrincipal: '',
  notaSalao: 5,
  tagsSalao: [],
  comentarioSalao: ''
};

window.UI.openAvaliacaoModal = function(idAtendimento, papelAvaliador = null) {
  const state = window.appState.getState();
  const at = (state.atendimentos || []).find(a => a.id_atendimento == idAtendimento);
  if (!at) {
    UI.showToast('Atendimento não encontrado para avaliação.', 'error');
    return;
  }

  const role = state.currentRole || 'cliente';
  const papel = papelAvaliador || (role === 'freelancer' ? 'Freelancer' : (role === 'salao' ? 'Salao' : 'Cliente'));

  window._avalState = {
    idAtendimento: at.id_atendimento,
    papelAvaliador: papel,
    notaPrincipal: 5,
    tagsPrincipal: [],
    comentarioPrincipal: '',
    notaSalao: 5,
    tagsSalao: [],
    comentarioSalao: ''
  };

  renderAvaliacaoModalContent(at, papel);
};

function renderEstrelasHtml(targetKey, currentVal) {
  return `
    <div id="stars-row-${targetKey}" style="display: inline-flex; gap: 4px; align-items: center; justify-content: center;">
      ${[1, 2, 3, 4, 5].map(n => `
        <button type="button" data-star="${n}" onclick="window.setAvalNota('${targetKey}', ${n})"
          style="background: none; border: none; font-size: 2rem; line-height: 1; cursor: pointer; padding: 4px 5px; color: ${n <= currentVal ? '#F59E0B' : '#CBD5E1'}; transition: transform 0.12s ease, color 0.12s ease;">
          ★
        </button>
      `).join('')}
    </div>
  `;
}

function renderTagsHtml(targetKey, listaTags, selecionadas) {
  return `
    <div id="tags-row-${targetKey}" style="display: flex; flex-wrap: wrap; gap: 6px;">
      ${listaTags.map(tag => {
        const active = selecionadas.includes(tag);
        const safeTag = tag.replace(/'/g, "\\'");
        return `
          <button type="button" data-tag="${tag}" onclick="window.toggleAvalTag('${targetKey}', '${safeTag}')"
            style="padding: 5px 10px; border-radius: 20px; font-size: 0.72rem; font-weight: 700; cursor: pointer; border: 1.5px solid ${active ? 'var(--primary-teal)' : 'var(--border-light)'}; background: ${active ? 'rgba(13,148,136,0.14)' : 'var(--bg-surface)'}; color: ${active ? 'var(--primary-teal)' : 'var(--text-secondary)'};">
            ${active ? '✓ ' : ''}${tag}
          </button>
        `;
      }).join('')}
    </div>
  `;
}

function renderAvaliacaoModalContent(at, papelAvaliador) {
  const S = window._avalState;
  const isCliente = papelAvaliador === 'Cliente';
  const temSalao = isCliente && (at.tipo === 'No Salão' || at.id_salao || at.salao_nome);

  const alvoPrincipalNome = isCliente
    ? (at.freelancer_nome || 'Profissional Freelancer')
    : (at.cliente_nome || 'Cliente');
  const alvoPrincipalPapel = isCliente ? 'Freelancer' : 'Cliente';
  const tagsListaPrincipal = TAGS_AVALIACAO[alvoPrincipalPapel];

  UI.openModal(`
    <div style="max-height: 85vh; overflow-y: auto; padding-right: 2px;">
      <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 10px;">
        <div>
          <span class="badge badge-teal" style="font-size: 0.68rem;">${isCliente ? 'RF15' : 'RF16'} • Avaliação Bidirecional</span>
          <h3 class="modal-title" style="margin: 4px 0 0 0;">Avaliar Atendimento</h3>
          <p class="text-xs text-muted" style="margin: 2px 0 0 0;">${at.servico}</p>
        </div>
        <button class="btn-ghost" onclick="UI.closeModal()">✕</button>
      </div>

      <!-- Aviso de Avaliação Cega (RF18) -->
      <div style="background: rgba(245,158,11,0.1); border: 1px solid rgba(245,158,11,0.35); border-radius: var(--radius-sm); padding: 10px 12px; margin-bottom: 14px; font-size: 0.74rem; color: #92400E; line-height: 1.4;">
        🔒 <strong>Avaliação Cega (RF18):</strong> Sua nota e comentário ficam ocultos até que a outra parte também avalie este atendimento ou após o prazo de <strong>24 horas</strong>, garantindo imparcialidade no cálculo das médias.
      </div>

      <!-- Bloco Principal: Avaliar Freelancer (se Cliente) ou Cliente (se Freelancer/Salão) -->
      <div class="surface-card" style="padding: 14px; margin-bottom: 14px;">
        <div class="font-extrabold text-sm text-primary" style="margin-bottom: 4px;">
          ${isCliente ? '💇‍♀️ Avalie a Profissional Freelancer' : '👤 Avalie a Cliente (Comportamento Operacional)'}
        </div>
        <div class="text-xs text-secondary" style="margin-bottom: 10px;">${alvoPrincipalNome}</div>

        <div style="text-align: center; margin-bottom: 10px;">
          ${renderEstrelasHtml('principal', S.notaPrincipal)}
          <div id="stars-label-principal" class="text-xs font-bold text-teal" style="margin-top: 2px;">${S.notaPrincipal} de 5 estrelas</div>
        </div>

        <div style="margin-bottom: 12px;">
          <label class="form-label" style="font-size: 0.75rem;">
            ${isCliente ? 'Tags descritivas:' : 'Tags de comportamento operacional:'}
          </label>
          ${renderTagsHtml('principal', tagsListaPrincipal, S.tagsPrincipal)}
        </div>

        <div class="form-group" style="margin-bottom: 0;">
          <label class="form-label" style="font-size: 0.75rem;">${isCliente ? 'Comentário Público (opcional)' : 'Observação Operacional (opcional)'}</label>
          <textarea id="aval-comentario-principal" rows="2"
            oninput="window._avalState.comentarioPrincipal = this.value"
            placeholder="${isCliente ? `Conte como foi seu atendimento com ${alvoPrincipalNome}...` : `Observações sobre o atendimento de ${alvoPrincipalNome}...`}"
            style="width: 100%; padding: 8px 10px; border-radius: var(--radius-xs); border: 1px solid var(--border-light); font-size: 0.82rem; font-family: inherit;">${S.comentarioPrincipal || ''}</textarea>
        </div>
      </div>

      ${temSalao ? `
        <!-- RF15: Avaliar também o Salão Parceiro quando o atendimento foi No Salão -->
        <div class="surface-card" style="padding: 14px; margin-bottom: 14px; border: 1.5px solid rgba(13,148,136,0.3);">
          <div class="font-extrabold text-sm text-primary" style="margin-bottom: 4px;">
            🏢 Avalie o Salão Parceiro
          </div>
          <div class="text-xs text-secondary" style="margin-bottom: 10px;">${at.salao_nome || 'Studio Elegance Jardins'}</div>

          <div style="text-align: center; margin-bottom: 10px;">
            ${renderEstrelasHtml('salao', S.notaSalao)}
            <div id="stars-label-salao" class="text-xs font-bold text-teal" style="margin-top: 2px;">${S.notaSalao} de 5 estrelas</div>
          </div>

          <div style="margin-bottom: 12px;">
            <label class="form-label" style="font-size: 0.75rem;">Tags sobre a estrutura do salão:</label>
            ${renderTagsHtml('salao', TAGS_AVALIACAO.Salao, S.tagsSalao)}
          </div>

          <div class="form-group" style="margin-bottom: 0;">
            <label class="form-label" style="font-size: 0.75rem;">Comentário Público sobre o Salão (opcional)</label>
            <textarea id="aval-comentario-salao" rows="2"
              oninput="window._avalState.comentarioSalao = this.value"
              placeholder="Como foi o ambiente e infraestrutura do salão?"
              style="width: 100%; padding: 8px 10px; border-radius: var(--radius-xs); border: 1px solid var(--border-light); font-size: 0.82rem; font-family: inherit;">${S.comentarioSalao || ''}</textarea>
          </div>
        </div>
      ` : ''}

      <button type="button" class="btn btn-primary" style="width: 100%; margin-bottom: 8px;" onclick="window.enviarAvaliacaoAction(${at.id_atendimento})">
        ⭐ Enviar Avaliação
      </button>
      <button type="button" class="btn btn-ghost" style="width: 100%;" onclick="UI.closeModal()">Avaliar Mais Tarde</button>
    </div>
  `);
}

// Atualização suave IN-PLACE no DOM (preserva texto dos comentários e sem flicker!)
window.setAvalNota = function(targetKey, nota) {
  const nVal = parseInt(nota, 10) || 5;
  if (targetKey === 'salao') window._avalState.notaSalao = nVal;
  else window._avalState.notaPrincipal = nVal;

  const row = document.getElementById(`stars-row-${targetKey}`);
  if (row) {
    row.querySelectorAll('button[data-star]').forEach(btn => {
      const s = parseInt(btn.getAttribute('data-star'), 10);
      btn.style.color = s <= nVal ? '#F59E0B' : '#CBD5E1';
      btn.style.transform = s === nVal ? 'scale(1.18)' : 'scale(1)';
      setTimeout(() => { btn.style.transform = 'scale(1)'; }, 140);
    });
  }
  const lbl = document.getElementById(`stars-label-${targetKey}`);
  if (lbl) lbl.textContent = `${nVal} de 5 estrelas`;
};

window.toggleAvalTag = function(targetKey, tag) {
  const arr = targetKey === 'salao' ? window._avalState.tagsSalao : window._avalState.tagsPrincipal;
  const idx = arr.indexOf(tag);
  const nowActive = idx < 0;
  if (nowActive) arr.push(tag);
  else arr.splice(idx, 1);

  const row = document.getElementById(`tags-row-${targetKey}`);
  if (row) {
    row.querySelectorAll('button[data-tag]').forEach(btn => {
      if (btn.getAttribute('data-tag') === tag) {
        btn.style.borderColor = nowActive ? 'var(--primary-teal)' : 'var(--border-light)';
        btn.style.background = nowActive ? 'rgba(13,148,136,0.14)' : 'var(--bg-surface)';
        btn.style.color = nowActive ? 'var(--primary-teal)' : 'var(--text-secondary)';
        btn.textContent = `${nowActive ? '✓ ' : ''}${tag}`;
      }
    });
  }
};

window.enviarAvaliacaoAction = async function(idAtendimento) {
  const state = window.appState.getState();
  const at = (state.atendimentos || []).find(a => a.id_atendimento == idAtendimento);
  if (!at) return;

  const S = window._avalState;
  const papelAvaliador = S.papelAvaliador;
  const isCliente = papelAvaliador === 'Cliente';
  const currentUser = state.currentUser || {};

  const comentarioPrincipal = (document.getElementById('aval-comentario-principal')?.value ?? S.comentarioPrincipal ?? '').trim();
  const comentarioSalao = (document.getElementById('aval-comentario-salao')?.value ?? S.comentarioSalao ?? '').trim();

  const idAvaliador = currentUser.id_usuario || (isCliente ? (at.id_cliente || 1) : (papelAvaliador === 'Salao' ? (at.id_salao || 3) : (at.id_freelancer || 2)));
  const idAvaliadoPrincipal = isCliente ? (at.id_freelancer || 2) : (at.id_cliente || 1);
  const papelAvaliadoPrincipal = isCliente ? 'Freelancer' : 'Cliente';
  const nomeAvaliadoPrincipal = isCliente ? (at.freelancer_nome || 'Profissional') : (at.cliente_nome || 'Cliente');

  const res1 = await window.appState.registrarAvaliacao({
    id_atendimento: at.id_atendimento,
    id_avaliador: idAvaliador,
    id_avaliado: idAvaliadoPrincipal,
    papel_avaliador: papelAvaliador,
    papel_avaliado: papelAvaliadoPrincipal,
    nota: S.notaPrincipal,
    tags: S.tagsPrincipal,
    comentario: comentarioPrincipal
  });

  // Se Cliente e atendimento foi No Salão, registrar também a avaliação do Salão Parceiro (RF15)
  if (isCliente && (at.tipo === 'No Salão' || at.id_salao || at.salao_nome)) {
    const idSalaoAlvo = at.id_salao || 3;
    if (idSalaoAlvo !== idAvaliadoPrincipal) {
      await window.appState.registrarAvaliacao({
        id_atendimento: at.id_atendimento,
        id_avaliador: idAvaliador,
        id_avaliado: idSalaoAlvo,
        papel_avaliador: 'Cliente',
        papel_avaliado: 'Salao',
        nota: S.notaSalao,
        tags: S.tagsSalao,
        comentario: comentarioSalao
      });
    }
  }

  const liberada = Boolean(res1 && res1.liberada);
  if (window.router) window.router.renderCurrentRoute();

  // Exibir modal de confirmação claro explicando o status da avaliação cega (RF18)
  UI.openModal(`
    <div style="text-align: center; padding: 8px 4px;">
      <div style="width: 56px; height: 56px; border-radius: 50%; background: ${liberada ? '#ECFDF5' : '#FEF3C7'}; color: ${liberada ? '#059669' : '#D97706'}; display: flex; align-items: center; justify-content: center; margin: 0 auto 12px auto; font-size: 1.6rem;">
        ${liberada ? '⭐' : '🔒'}
      </div>

      <h3 class="modal-title" style="margin-bottom: 6px;">
        ${liberada ? 'Avaliação Publicada!' : 'Avaliação Registrada (Avaliação Cega)'}
      </h3>

      <div style="color: #F59E0B; font-size: 1.4rem; margin-bottom: 6px;">
        ${'★'.repeat(S.notaPrincipal)}${'☆'.repeat(5 - S.notaPrincipal)}
      </div>

      ${comentarioPrincipal ? `
        <div style="background: var(--bg-subtle); border-radius: var(--radius-sm); padding: 10px 12px; font-size: 0.8rem; color: var(--text-secondary); font-style: italic; margin-bottom: 12px;">
          "${comentarioPrincipal}"
        </div>
      ` : ''}

      <p class="text-xs text-secondary" style="line-height: 1.45; margin-bottom: 16px;">
        ${liberada
          ? `Ambas as partes avaliaram este atendimento! Sua nota e comentário já estão visíveis no perfil público de <strong>${nomeAvaliadoPrincipal}</strong> e a média foi recalculada.`
          : `Pela regra de <strong>Avaliação Cega (RF18)</strong>, sua nota e comentário serão liberados no perfil público de <strong>${nomeAvaliadoPrincipal}</strong> assim que a outra parte também avaliar ou após o prazo de <strong>24 horas</strong>.`}
      </p>

      ${liberada ? `
        <button type="button" class="btn btn-primary" style="width: 100%; margin-bottom: 8px;" onclick="UI.openAvaliacoesPublicasModal(${idAvaliadoPrincipal}, '${nomeAvaliadoPrincipal.replace(/'/g, '')}')">
          ⭐ Ver no Perfil Público
        </button>
      ` : `
        <button type="button" class="btn btn-emerald" style="width: 100%; margin-bottom: 8px;" onclick="window.simular24hLiberarAvaliacao(${at.id_atendimento}, ${idAvaliadoPrincipal}, '${nomeAvaliadoPrincipal.replace(/'/g, '')}')">
          ⏱️ Simular 24h e Liberar Avaliação Agora
        </button>
      `}

      <button type="button" class="btn btn-ghost" style="width: 100%;" onclick="UI.closeModal()">Fechar</button>
    </div>
  `);
};

window.simular24hLiberarAvaliacao = async function(idAtendimento, idAvaliado, nomeAvaliado) {
  try {
    if (window.API && window.API.simular24hAvaliacao) {
      await window.API.simular24hAvaliacao(idAtendimento);
    }
  } catch (e) {
    console.warn('Simular 24h fallback local:', e);
  }
  // Liberar também no estado local
  const avals = window.appState.getState().avaliacoes || [];
  avals.forEach(a => {
    if (a.id_atendimento == idAtendimento) a.liberada = true;
  });
  window.appState.saveState();
  if (window.appState.syncWithBackend) await window.appState.syncWithBackend();

  UI.showToast('Prazo de 24h simulado! Avaliações liberadas e médias atualizadas.', 'success');
  UI.openAvaliacoesPublicasModal(idAvaliado, nomeAvaliado);
};

// =========================================================================
// RF17: HISTÓRICO DE AVALIAÇÕES PÚBLICAS, MÉDIA E COMENTÁRIOS
// =========================================================================
window.carregarPreviewAvaliacoesPublicas = async function(idUsuario) {
  const container = document.getElementById('public-reviews-inline-content');
  if (!container) return;

  let data = null;
  try {
    if (window.API && window.API.getAvaliacoesUsuario) {
      data = await window.API.getAvaliacoesUsuario(idUsuario);
    }
  } catch (e) {}

  if (!data || !data.avaliacoes) {
    const locais = (window.appState.getState().avaliacoes || []).filter(a => a.id_avaliado == idUsuario && a.liberada);
    const media = locais.length > 0
      ? (locais.reduce((s, a) => s + parseFloat(a.nota), 0) / locais.length).toFixed(1)
      : '5.0';
    data = { media: parseFloat(media), total_avaliacoes: locais.length, avaliacoes: locais, top_tags: [] };
  }

  if (data.avaliacoes.length === 0) {
    container.innerHTML = `<span class="text-xs text-muted">Ainda sem comentários públicos liberados.</span>`;
    return;
  }

  const recente = data.avaliacoes[0];
  container.innerHTML = `
    <div style="display: flex; align-items: center; gap: 6px; margin-bottom: 4px;">
      <strong style="color: #D97706;">★ ${parseFloat(data.media).toFixed(1)}</strong>
      <span class="text-muted">(${data.total_avaliacoes} avaliação${data.total_avaliacoes > 1 ? 'ões' : ''} liberada${data.total_avaliacoes > 1 ? 's' : ''})</span>
    </div>
    ${recente.comentario ? `<div class="text-secondary" style="font-style: italic; line-height: 1.35;">"${recente.comentario}" — <strong>${recente.avaliador_nome || 'Cliente'}</strong></div>` : ''}
  `;
};

window.UI.openAvaliacoesPublicasModal = async function(idUsuario, nomeUsuario = 'Perfil') {
  let data = null;
  try {
    if (window.API && window.API.getAvaliacoesUsuario) {
      data = await window.API.getAvaliacoesUsuario(idUsuario);
    }
  } catch (e) {}

  if (!data || !data.avaliacoes) {
    const locais = (window.appState.getState().avaliacoes || []).filter(a => a.id_avaliado == idUsuario && a.liberada);
    const media = locais.length > 0
      ? (locais.reduce((s, a) => s + parseFloat(a.nota), 0) / locais.length)
      : 5.0;
    data = { media, total_avaliacoes: locais.length, avaliacoes: locais, top_tags: [] };
  }

  const reviews = data.avaliacoes || [];
  const topTags = data.top_tags || [];

  UI.openModal(`
    <div style="max-height: 82vh; overflow-y: auto; padding-right: 2px;">
      <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 14px;">
        <div>
          <span class="badge badge-emerald" style="font-size: 0.68rem;">RF17 • Avaliações Públicas</span>
          <h3 class="modal-title" style="margin: 4px 0 0 0;">${nomeUsuario}</h3>
        </div>
        <button class="btn-ghost" onclick="UI.closeModal()">✕</button>
      </div>

      <!-- Média Geral -->
      <div style="background: linear-gradient(135deg, rgba(13,148,136,0.08), rgba(16,185,129,0.08)); border: 1px solid var(--border-light); border-radius: var(--radius-md); padding: 14px; text-align: center; margin-bottom: 14px;">
        <div style="font-size: 2rem; font-weight: 800; color: #D97706;">★ ${parseFloat(data.media || 5).toFixed(1)}</div>
        <div class="text-xs text-secondary">${data.total_avaliacoes} avaliação${data.total_avaliacoes === 1 ? '' : 'ões'} verificada${data.total_avaliacoes === 1 ? '' : 's'} (regra de avaliação cega)</div>
        ${topTags.length > 0 ? `
          <div style="display: flex; flex-wrap: wrap; gap: 6px; justify-content: center; margin-top: 10px;">
            ${topTags.map(t => `<span class="badge badge-teal" style="font-size: 0.68rem;">${t.tag} (${t.count})</span>`).join('')}
          </div>
        ` : ''}
      </div>

      <!-- Lista de Comentários -->
      <div style="display: flex; flex-direction: column; gap: 10px; margin-bottom: 16px;">
        ${reviews.map(r => `
          <div class="surface-card" style="padding: 12px;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px;">
              <strong class="text-sm text-primary">${r.avaliador_nome || 'Usuário'}</strong>
              <span style="color: #D97706; font-weight: 800; font-size: 0.85rem;">${'★'.repeat(r.nota)}${'☆'.repeat(5 - r.nota)}</span>
            </div>
            ${(r.tags && r.tags.length > 0) ? `
              <div style="display: flex; flex-wrap: wrap; gap: 4px; margin-bottom: 6px;">
                ${r.tags.map(t => `<span class="badge badge-emerald" style="font-size: 0.65rem; padding: 2px 6px;">${t}</span>`).join('')}
              </div>
            ` : ''}
            ${r.comentario ? `<p class="text-xs text-secondary" style="margin: 0; line-height: 1.45;">"${r.comentario}"</p>` : ''}
          </div>
        `).join('')}

        ${reviews.length === 0 ? `
          <div class="text-center text-xs text-muted" style="padding: 20px;">
            Nenhuma avaliação pública liberada ainda para este perfil.
          </div>
        ` : ''}
      </div>

      <button type="button" class="btn btn-secondary" style="width: 100%;" onclick="UI.closeModal()">Fechar</button>
    </div>
  `);
};

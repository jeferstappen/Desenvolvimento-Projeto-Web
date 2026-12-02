/**
 * GlamGo - Universal Perfil & Configurações View
 * Corresponds to Figura 10 (Visão Geral: Configurações de Perfil de Usuário)
 * RNF02: Destaque proeminente para Modalidade de Atendimento no perfil do Freelancer.
 * RF17: Exibição de nota média e atalho para histórico público de avaliações.
 * RF04/RF05: Exibição de Saldo em Carteira / Cashback no perfil do Cliente.
 */

window.renderPerfilView = function() {
  const state = window.appState.getState();
  const role = state.currentRole || 'cliente';
  const user = state.currentUser || (state.rolesData && state.rolesData[role]) || {
    nome_completo: 'Usuário Convidado',
    email: 'nao.autenticado@aghatacris.com.br',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
    tipo_perfil: 'Cliente',
    badge: 'Membro Novo',
    servicosRealizados: 0
  };

  const isFreelancer = role === 'freelancer';
  const isSalao = role === 'salao';
  const isCliente = role === 'cliente';
  const modalidade = user.modalidade || 'Ambos';

  const modalidadeInfo = modalidade === 'Domicilio'
    ? { icon: '🏠', label: 'Somente em Domicílio', desc: 'Atendimento na residência da cliente' }
    : (modalidade === 'Salao'
      ? { icon: '🏢', label: 'Somente em Salão Parceiro', desc: 'Atendimento em cadeiras/espaços credenciados' }
      : { icon: '🏠🏢', label: 'Domicílio e Salão Parceiro', desc: 'Atende na casa da cliente e em salões parceiros' });

  const avaliacaoMedia = parseFloat(user.avaliacao || 5.0).toFixed(1);
  const saldoCliente = parseFloat(user.saldo || (state.rolesData.cliente && state.rolesData.cliente.saldo) || 0);

  return `
    <div class="view-content-padded animate-fade-in">
      ${window.renderFotoPendenteBanner ? window.renderFotoPendenteBanner() : ''}
      <!-- Profile Header -->
      <div class="profile-header-card">
        <div style="position: relative; display: inline-block;">
          <img src="${user.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150'}" alt="Avatar" class="profile-big-avatar" style="cursor: pointer;" onclick="UI.openUploadAvatarModal && UI.openUploadAvatarModal()" title="Clique para alterar foto de perfil com validação facial" />
          <button style="position: absolute; bottom: 12px; right: 0; background: var(--primary-teal); color: white; border-radius: 50%; width: 28px; height: 28px; display: flex; align-items: center; justify-content: center; box-shadow: var(--shadow-sm); cursor: pointer;" onclick="UI.openUploadAvatarModal && UI.openUploadAvatarModal()" title="Alterar foto de perfil">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"></path><circle cx="12" cy="13" r="4"></circle></svg>
          </button>
        </div>

        <h2 class="text-xl font-extrabold text-primary" style="margin-bottom: 2px;">${user.nome_completo}</h2>
        <p class="text-xs text-muted">${user.email}</p>
        ${user.telefone ? `<p class="text-xs text-secondary" style="margin-top: 2px;">📱 ${user.telefone}</p>` : ''}

        <div class="profile-badges-row">
          <div class="badge badge-teal" style="padding: 6px 12px;">
            ★ Perfil: <strong>${user.tipo_perfil || role.toUpperCase()}</strong>
          </div>
          <div class="badge badge-emerald" style="padding: 6px 12px; cursor: pointer;" onclick="UI.openAvaliacoesPublicasModal && UI.openAvaliacoesPublicasModal(${user.id_usuario || 1}, '${(user.nome_completo || '').replace(/'/g, '')}')">
            ⭐ <strong>${avaliacaoMedia}</strong> • Ver Avaliações
          </div>
        </div>
      </div>

      ${isFreelancer ? `
        <!-- RNF02: Destaque visual da Modalidade de Atendimento no Perfil do Freelancer -->
        <div style="background: linear-gradient(135deg, #0F766E 0%, #059669 100%); color: white; border-radius: var(--radius-md); padding: 16px; margin-bottom: 16px; box-shadow: var(--shadow-md);">
          <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 10px;">
            <div>
              <div style="font-size: 0.68rem; text-transform: uppercase; letter-spacing: 0.7px; opacity: 0.85; font-weight: 700;">
                Modalidade de Atendimento Ativa
              </div>
              <div style="font-size: 1.05rem; font-weight: 800; margin-top: 4px; display: flex; align-items: center; gap: 6px;">
                <span>${modalidadeInfo.icon}</span>
                <span>${modalidadeInfo.label}</span>
              </div>
              <div style="font-size: 0.76rem; opacity: 0.9; margin-top: 3px;">
                ${modalidadeInfo.desc}
              </div>
            </div>
            <button class="btn btn-sm" style="background: rgba(255,255,255,0.2); color: white; border: 1px solid rgba(255,255,255,0.35); font-size: 0.72rem; padding: 6px 10px; white-space: nowrap;" onclick="window.location.hash = '#/perfil/editar'">
              Alterar
            </button>
          </div>
        </div>
      ` : ''}

      ${isCliente ? `
        <!-- Saldo em Carteira / Cashback (RF04 & RF05) -->
        <div style="background: linear-gradient(135deg, #0D9488 0%, #10B981 100%); color: white; border-radius: var(--radius-md); padding: 14px 16px; margin-bottom: 16px; display: flex; justify-content: space-between; align-items: center; box-shadow: var(--shadow-sm);">
          <div>
            <div style="font-size: 0.7rem; text-transform: uppercase; letter-spacing: 0.5px; opacity: 0.9; font-weight: 700;">Saldo em Carteira / Cashback</div>
            <div style="font-size: 1.45rem; font-weight: 800; margin-top: 2px;">R$ ${saldoCliente.toFixed(2)}</div>
            <div style="font-size: 0.7rem; opacity: 0.9;">Utilizável no pagamento de serviços e reembolsos</div>
          </div>
          <span class="badge" style="background: rgba(255,255,255,0.22); color: white; font-size: 0.72rem;">💎 GlamGo Pay</span>
        </div>
      ` : ''}

      <!-- Settings Menu List -->
      <div class="settings-menu-list">
        <div class="settings-menu-item" onclick="window.location.hash = '#/perfil/editar'" style="cursor: pointer;">
          <div class="settings-item-left">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>
            <span>Meus Dados Cadastrais</span>
          </div>
          <span style="color: var(--text-muted);">›</span>
        </div>

        <div class="settings-menu-item" onclick="window.location.hash = '#/perfil/pagamento'" style="cursor: pointer;">
          <div class="settings-item-left">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="1" y="4" width="22" height="16" rx="2" ry="2"></rect><line x1="1" y1="10" x2="23" y2="10"></line></svg>
            <span>Formas de Pagamento</span>
          </div>
          <span style="color: var(--text-muted);">›</span>
        </div>

        <div class="settings-menu-item" onclick="UI.openAvaliacoesPublicasModal && UI.openAvaliacoesPublicasModal(${user.id_usuario || 1}, '${(user.nome_completo || '').replace(/'/g, '')}')" style="cursor: pointer;">
          <div class="settings-item-left">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg>
            <span>Minhas Avaliações (${avaliacaoMedia} ★)</span>
          </div>
          <span style="color: var(--text-muted);">›</span>
        </div>

        <div class="settings-menu-item" onclick="window.location.hash = '#/perfil/suporte'" style="cursor: pointer;">
          <div class="settings-item-left">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"></path><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>
            <span>Ajuda e Suporte</span>
          </div>
          <span style="color: var(--text-muted);">›</span>
        </div>

        <div class="settings-menu-item" onclick="window.openTermosDeUsoModal ? window.openTermosDeUsoModal() : UI.showToast('Termos de Uso alinhados à Lei do Salão Parceiro (Lei 13.352/16)', 'info')">
          <div class="settings-item-left">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line></svg>
            <span>Termos de Uso & Salão Parceiro</span>
          </div>
          <span style="color: var(--text-muted);">›</span>
        </div>
      </div>

      <!-- Logout Action -->
      <button class="btn btn-secondary" style="color: var(--accent-coral); border-color: #FECDD3;" onclick="window.handleLogout()">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path><polyline points="16 17 21 12 16 7"></polyline><line x1="21" y1="12" x2="9" y2="12"></line></svg>
        Sair da Conta
      </button>

      <div class="text-center" style="margin-top: 20px; font-size: 0.75rem; color: var(--text-muted);">
        GlamGo PWA • Versão 3.0
      </div>
    </div>
  `;
};

window.handleLogout = function() {
  if (window.appState && window.appState.logout) {
    window.appState.logout();
  }
  UI.showToast('Você saiu da sua conta.', 'info');
  window.location.hash = '#/login';
};

window.openEditarPerfilModal = function() {
  window.location.hash = '#/perfil/editar';
};

window.closeEditarPerfilModal = function() {
  const modal = document.getElementById('modal-editar-perfil');
  if (modal) modal.remove();
};

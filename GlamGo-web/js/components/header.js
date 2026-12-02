/**
 * AGhataCris - Header Component
 */

window.renderHeader = function() {
  const headerEl = document.getElementById('app-header');
  if (!headerEl) return;

  const state = window.appState.getState();
  const currentRoute = window.location.hash.slice(1) || '/cliente/home';

  // Hide header on Login / Register / Onboarding
  if (currentRoute === '/login' || currentRoute === '/register' || currentRoute === '/register/google' || currentRoute === '/cadastro/foto') {
    headerEl.style.display = 'none';
    return;
  }

  headerEl.style.display = 'flex';

  let centerWidget = '';
  if (state.currentRole === 'freelancer') {
    const curUser = state.currentUser || (state.rolesData && state.rolesData.freelancer) || {};
    const fotoOk = window.isFotoPerfilValidada ? window.isFotoPerfilValidada() : true;
    const isOnline = fotoOk && (curUser.is_online === undefined ? true : Boolean(curUser.is_online));
    centerWidget = `
      <div class="online-status-pill" onclick="window.toggleFreelancerOnlineStatus()" style="cursor: pointer; ${!isOnline ? 'background: #FEF2F2; color: #B91C1C; border-color: #FECACA;' : ''}">
        <span class="status-indicator-dot" style="${!isOnline ? 'background: #EF4444;' : ''}"></span>
        <span>${!fotoOk ? 'Offline (Foto)' : (isOnline ? 'Online' : 'Offline')}</span>
      </div>
    `;
  }

  const userAvatar = (state.currentUser && state.currentUser.avatar) 
    || (state.rolesData[state.currentRole] && state.rolesData[state.currentRole].avatar) 
    || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150';

  headerEl.innerHTML = `
    <div class="brand-title" onclick="window.location.hash = '#/' + window.appState.getState().currentRole + '/home'" style="cursor: pointer; display: flex; align-items: center; gap: 8px;">
      <img src="assets/logo-glamgo.png" alt="GlamGo" style="height: 26px; width: auto; object-fit: contain; display: block;" onerror="this.style.display='none'; this.nextElementSibling.style.display='inline';" />
      <span style="display: none;">GlamGo</span>
      <span class="brand-badge">${state.currentRole}</span>
    </div>

    <div class="header-user-actions">
      ${centerWidget}
      <button class="header-avatar-btn" onclick="window.location.hash = '#/perfil'" title="Meu Perfil">
        <img src="${userAvatar}" alt="Avatar" />
      </button>
    </div>
  `;
};

window.toggleFreelancerOnlineStatus = async function() {
  const state = window.appState.getState();
  const user = state.currentUser || (state.rolesData && state.rolesData.freelancer) || {};
  const userId = user.id_usuario || 2;
  const currentlyOnline = user.is_online === undefined ? true : Boolean(user.is_online);
  const nextOnline = !currentlyOnline;

  // RF29: Bloquear ficar online se a conta não possuir foto de perfil validada
  if (nextOnline && window.verificarFotoValidadaOuBloquear && !window.verificarFotoValidadaOuBloquear('Ficar online no radar')) {
    return;
  }

  try {
    if (window.API && window.API.updateOnlineStatus) {
      await window.API.updateOnlineStatus(userId, nextOnline);
    }
    if (state.currentUser) state.currentUser.is_online = nextOnline ? 1 : 0;
    if (state.rolesData && state.rolesData.freelancer) state.rolesData.freelancer.is_online = nextOnline ? 1 : 0;
    window.appState.saveState();
    window.renderHeader();
    UI.showToast(nextOnline ? 'Você está Online e visível no radar!' : 'Status alterado para Offline.', nextOnline ? 'success' : 'info');
  } catch (err) {
    UI.showToast(err.message || 'Não foi possível alterar status online.', 'error');
  }
};

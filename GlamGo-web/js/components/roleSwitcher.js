/**
 * AGhataCris - Simulator Presentation Toolbar & Role Switcher
 */

window.renderSimulatorToolbar = function() {
  const toolbarEl = document.getElementById('simulator-toolbar');
  if (!toolbarEl) return;

  const state = window.appState.getState();
  const currentHash = window.location.hash || '#/login';
  const isTelaInicial = currentHash === '#/login' || currentHash === '' || currentHash === '#/';

  const liveClockTxt = window.GlamGoClock
    ? `🕒 ${window.GlamGoClock.getTodayBR()} • ${window.GlamGoClock.getCurrentTimeHMS()}`
    : '🕒 Sincronizando...';

  toolbarEl.innerHTML = `
    <div class="toolbar-brand-centered" style="display: flex; align-items: center; gap: 10px; flex-wrap: wrap; justify-content: center;">
      <img src="assets/logo-glamgo-white.png" alt="GlamGo" style="height: 24px; width: auto; object-fit: contain; display: block;" onerror="this.style.display='none'; this.nextElementSibling.style.display='inline';" />
      <span class="toolbar-brand-name" style="display: none;">GlamGo</span>
      <span id="live-system-clock-badge" style="font-size: 0.72rem; font-weight: 700; color: #A7F3D0; background: rgba(16,185,129,0.14); border: 1px solid rgba(16,185,129,0.35); padding: 3px 9px; border-radius: 999px; font-variant-numeric: tabular-nums;">
        ${liveClockTxt}
      </span>
    </div>

    <div class="toolbar-roles-centered">
      <button class="role-btn ${isTelaInicial ? 'active' : ''}" onclick="window.location.hash = '#/login'" title="Tela Inicial (Login)">
        🏠 Tela Inicial
      </button>
      <button class="role-btn ${!isTelaInicial && state.currentRole === 'cliente' ? 'active' : ''}" onclick="window.switchRoleAndNavigate('cliente')" title="Perfil Cliente">
        👤 Cliente
      </button>
      <button class="role-btn ${!isTelaInicial && state.currentRole === 'freelancer' ? 'active' : ''}" onclick="window.switchRoleAndNavigate('freelancer')" title="Perfil Freelancer">
        💇‍♀️ Freelancer
      </button>
      <button class="role-btn ${!isTelaInicial && state.currentRole === 'salao' ? 'active' : ''}" onclick="window.switchRoleAndNavigate('salao')" title="Perfil Salão Parceiro">
        🏢 Salão Parceiro
      </button>
      <button class="role-btn ${!isTelaInicial && state.currentRole === 'admin' ? 'active' : ''}" onclick="window.switchRoleAndNavigate('admin')" title="Perfil Administrador">
        ⚡ Admin
      </button>
    </div>
  `;
};

window.switchRoleAndNavigate = function(role) {
  window.appState.setRole(role);
  window.location.hash = `#/${role}/home`;
  window.UI.showToast(`Perfil alternado para: ${role.toUpperCase()}`, 'info');
};

window.toggleDeviceViewport = function() {
  const sim = document.querySelector('.simulator-container');
  sim.classList.toggle('mode-fullscreen');
  const isFull = sim.classList.contains('mode-fullscreen');
  const btn = document.getElementById('btn-toggle-viewport');
  if (btn) {
    btn.innerHTML = isFull ? '📱 Modo Celular' : '💻 Tela Cheia';
  }
};

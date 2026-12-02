/**
 * AGhataCris - Cliente HTTP REST API Frontend (Sprint 2)
 * Conecta o cliente PWA com os endpoints RESTful do servidor.
 */

const API_BASE = '/api';

window.API = {
  async request(endpoint, options = {}) {
    const url = `${API_BASE}${endpoint}`;
    const defaultHeaders = {
      'Content-Type': 'application/json',
      'Accept': 'application/json'
    };

    try {
      const response = await fetch(url, {
        ...options,
        headers: {
          ...defaultHeaders,
          ...options.headers
        }
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || `Erro HTTP ${response.status}`);
      }
      return data;
    } catch (err) {
      console.warn(`[API Error: ${endpoint}]`, err.message);
      throw err;
    }
  },

  // Auth & Usuários
  async register(userData) {
    return this.request('/auth/register', {
      method: 'POST',
      body: JSON.stringify(userData)
    });
  },

  async login(email, senha) {
    return this.request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, senha })
    });
  },

  // RF30: Google OAuth 2.0 (otimizado para Android e Web)
  async getGoogleAuthConfig() {
    return this.request('/auth/google/config');
  },

  async googleAuth(payload) {
    return this.request('/auth/google', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  async googleCompleteRegister(payload) {
    return this.request('/auth/google/complete', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  async updateOnlineStatus(userId, isOnline) {
    return this.request(`/usuarios/${userId}/status-online`, {
      method: 'PUT',
      body: JSON.stringify({ is_online: Boolean(isOnline) })
    });
  },

  async verifyPassword(email, senha, id_usuario) {
    return this.request('/auth/verificar-senha', {
      method: 'POST',
      body: JSON.stringify({ email, senha, id_usuario })
    });
  },

  async getMe(id) {
    return this.request(`/auth/me?id_usuario=${id || 1}`);
  },

  async updateLocation(userId, latitude, longitude) {
    return this.request(`/usuarios/${userId}/localizacao`, {
      method: 'PUT',
      body: JSON.stringify({ latitude, longitude })
    });
  },

  async listUsers(params = {}) {
    const qs = new URLSearchParams(params).toString();
    return this.request(`/usuarios?${qs}`);
  },

  async updateUser(userId, data) {
    return this.request(`/usuarios/${userId}`, {
      method: 'PUT',
      body: JSON.stringify(data)
    });
  },

  // RNF01: Troca segura de Telefone (via E-mail) ou E-mail (via WhatsApp/SMS)
  async solicitarTrocaContato(userId, { tipo_alteracao, novo_valor, canal }) {
    return this.request(`/usuarios/${userId}/solicitar-troca-contato`, {
      method: 'POST',
      body: JSON.stringify({ tipo_alteracao, novo_valor, canal })
    });
  },

  async confirmarTrocaContato(userId, { tipo_alteracao, codigo, novo_valor }) {
    return this.request(`/usuarios/${userId}/confirmar-troca-contato`, {
      method: 'POST',
      body: JSON.stringify({ tipo_alteracao, codigo, novo_valor })
    });
  },

  // RF24 & RNF09: Upload de foto de perfil após validação facial biométrica
  async uploadAvatar(userId, { imageData, mimeType, biometricValidation }) {
    return this.request(`/usuarios/${userId}/avatar`, {
      method: 'POST',
      body: JSON.stringify({ imageData, mimeType, biometricValidation })
    });
  },

  // Profissionais com cálculo geográfico Haversine (RF03, RF04, RNF01)
  async getNearbyProfessionals(params = {}) {
    const qs = new URLSearchParams(params).toString();
    return this.request(`/profissionais?${qs}`);
  },

  // Espaços Ociosos do Salão Parceiro (RF07, RF08, RF09)
  async listEspacos(params = {}) {
    const qs = new URLSearchParams(params).toString();
    return this.request(`/espacos?${qs}`);
  },

  async createEspaco(espacoData) {
    return this.request('/espacos', {
      method: 'POST',
      body: JSON.stringify(espacoData)
    });
  },

  async reserveEspaco(idEspaco, idFreelancer, options = {}) {
    return this.request(`/espacos/${idEspaco}/reserva`, {
      method: 'PUT',
      body: JSON.stringify({
        id_freelancer: idFreelancer,
        duracao_horas: options.duracao_horas || 1,
        modalidade_espaco: options.modalidade_espaco || 'sem_produtos',
        servico_selecionado: options.servico_selecionado || null,
        preco_hora_override: options.preco_hora_override || null,
        taxa_produtos_fixo: options.taxa_produtos_fixo !== undefined ? options.taxa_produtos_fixo : null
      })
    });
  },

  async toggleEspacoStatus(idEspaco) {
    return this.request(`/espacos/${idEspaco}/status`, {
      method: 'PUT'
    });
  },

  // Atendimentos & Split Payment (RF05, RF06, RF10)
  async listAtendimentos(params = {}) {
    const qs = new URLSearchParams(params).toString();
    return this.request(`/atendimentos?${qs}`);
  },

  async createAtendimento(atendimentoData) {
    return this.request('/atendimentos', {
      method: 'POST',
      body: JSON.stringify(atendimentoData)
    });
  },

  async updateAtendimentoStatus(idAtendimento, status) {
    return this.request(`/atendimentos/${idAtendimento}/status`, {
      method: 'PUT',
      body: JSON.stringify({ status })
    });
  },

  // RF03 & RF13: Finalizar serviço com serviços adicionais e insumos específicos do salão
  async finalizarAtendimento(idAtendimento, servicos_adicionais = [], insumos_salao = []) {
    return this.request(`/atendimentos/${idAtendimento}/finalizar`, {
      method: 'PUT',
      body: JSON.stringify({ servicos_adicionais, insumos_salao })
    });
  },

  // RF05: Pagamento pós-atendimento pelo cliente
  async pagarAtendimento(idAtendimento, metodo_pagamento) {
    return this.request(`/atendimentos/${idAtendimento}/pagar`, {
      method: 'POST',
      body: JSON.stringify({ metodo_pagamento })
    });
  },

  // Horários ocupados para validação de conflito de agendamento
  async getHorariosOcupados(idFreelancer, data) {
    return this.request(`/agendamentos/ocupados?id_freelancer=${idFreelancer}&data=${data}`);
  },

  // Serviços Ofertados (Freelancer & Salão - RF02, RF13)
  async listServicos(idUsuario) {
    const qs = idUsuario ? `?id_usuario=${idUsuario}` : '';
    return this.request(`/servicos${qs}`);
  },

  async createServico(servicoData) {
    return this.request('/servicos', {
      method: 'POST',
      body: JSON.stringify(servicoData)
    });
  },

  async updateServico(idServico, servicoData) {
    return this.request(`/servicos/${idServico}`, {
      method: 'PUT',
      body: JSON.stringify(servicoData)
    });
  },

  async deleteServico(idServico, idUsuario, senha) {
    return this.request(`/servicos/${idServico}`, {
      method: 'DELETE',
      body: JSON.stringify({ id_usuario: idUsuario, senha })
    });
  },

  // Formas de Pagamento (RF12)
  async getPagamentos(idUsuario) {
    return this.request(`/pagamentos?id_usuario=${idUsuario}`);
  },

  async savePagamento(pagamentoData) {
    return this.request('/pagamentos', {
      method: 'POST',
      body: JSON.stringify(pagamentoData)
    });
  },

  async deletePagamento(idPagamento, idUsuario) {
    return this.request(`/pagamentos/${idPagamento}`, {
      method: 'DELETE',
      body: JSON.stringify({ id_usuario: idUsuario })
    });
  },

  // Reembolsos (RF04)
  async listReembolsos(idCliente) {
    return this.request(`/reembolsos?id_cliente=${idCliente}`);
  },

  async solicitarReembolso(dados) {
    return this.request('/reembolsos', {
      method: 'POST',
      body: JSON.stringify(dados)
    });
  },

  // Avaliações Bidirecionais & Avaliação Cega (RF15, RF16, RF17, RF18)
  async criarAvaliacao(dados) {
    return this.request('/avaliacoes', {
      method: 'POST',
      body: JSON.stringify(dados)
    });
  },

  async getAvaliacoesUsuario(idUsuario) {
    return this.request(`/avaliacoes/usuario/${idUsuario}`);
  },

  async getAvaliacoesAtendimento(idAtendimento, viewerId) {
    const qs = viewerId ? `?viewer_id=${viewerId}` : '';
    return this.request(`/avaliacoes/atendimento/${idAtendimento}${qs}`);
  },

  async simular24hAvaliacao(idAtendimento) {
    return this.request(`/avaliacoes/atendimento/${idAtendimento}/simular-24h`, {
      method: 'POST'
    });
  },

  // Ajuda e Suporte: FAQ Dinâmico e Tickets (RF25, RF26, RF27)
  async getSuporteFaq(perfil, busca = '', categoria = '') {
    const params = new URLSearchParams({ perfil: perfil || 'Cliente' });
    if (busca) params.set('q', busca);
    if (categoria && categoria !== 'Todas') params.set('categoria', categoria);
    return this.request(`/suporte/faq?${params.toString()}`);
  },

  async listSuporteTickets(params = {}) {
    const clean = {};
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '' && v !== 'Todos' && v !== 'Todas') {
        clean[k] = v;
      }
    });
    const qs = new URLSearchParams(clean).toString();
    return this.request(`/suporte/tickets${qs ? `?${qs}` : ''}`);
  },

  async createSuporteTicket(dados) {
    return this.request('/suporte/tickets', {
      method: 'POST',
      body: JSON.stringify(dados)
    });
  },

  async addSuporteTicketMessage(idTicket, { id_usuario, mensagem }) {
    return this.request(`/suporte/tickets/${idTicket}/mensagens`, {
      method: 'POST',
      body: JSON.stringify({ id_usuario, mensagem })
    });
  },

  async adminUpdateSuporteTicket(idTicket, dados) {
    return this.request(`/admin/suporte/tickets/${idTicket}`, {
      method: 'PUT',
      body: JSON.stringify(dados)
    });
  },

  // Admin & Métricas
  async getAdminMetricas() {
    return this.request('/admin/metricas');
  },

  async updateAdminTaxa(taxa) {
    return this.request('/admin/taxa', {
      method: 'PUT',
      body: JSON.stringify({ taxa })
    });
  },

  async healthCheck() {
    return this.request('/health');
  },

  async getSystemTime(timezone = 'America/Sao_Paulo') {
    return this.request(`/system/time?timezone=${encodeURIComponent(timezone)}`);
  }
};

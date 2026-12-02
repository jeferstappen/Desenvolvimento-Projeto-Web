/**
 * AGhataCris - Central State Management & REST API Sync (Sprint 2 & 3)
 * Corresponde aos modelos relacionais: usuario, espaco, atendimento, transacao
 */

const STORAGE_KEY = 'aghatacris_state_v6';

const _clockOffsetIso = (delta) => (window.GlamGoClock ? window.GlamGoClock.getOffsetDateIso(delta) : new Date(Date.now() + delta * 86400000).toISOString().slice(0, 10));
const _DATE_TODAY_ISO = _clockOffsetIso(0);
const _DATE_TOMORROW_ISO = _clockOffsetIso(1);
const _DATE_YESTERDAY_ISO = _clockOffsetIso(-1);
const _DATE_PLUS3_ISO = _clockOffsetIso(3);

const defaultState = {
  currentRole: 'cliente', // 'cliente' | 'freelancer' | 'salao' | 'admin'
  currentUser: {
    id_usuario: 1,
    nome_completo: 'Isabela Santos',
    email: 'isabela.santos@email.com',
    telefone: '(11) 98765-4321',
    tipo_perfil: 'Cliente',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
    latitude: -21.249180,
    longitude: -50.315340,
    saldo: 85.00,
    avaliacao: 5.0,
    isOnline: true
  },
  userPasswords: {
    'isabela.santos@email.com': '12345678',
    'mariana.silva@beauty.com': '12345678',
    'contato@studioelegance.com.br': '12345678',
    'admin@aghatacris.com.br': '12345678'
  },
  rolesData: {
    cliente: {
      id_usuario: 1,
      nome_completo: 'Isabela Santos',
      email: 'isabela.santos@email.com',
      telefone: '(11) 98765-4321',
      tipo_perfil: 'Cliente',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
      badge: 'Nível Ouro',
      saldo: 85.00,
      avaliacao: 5.0,
      servicosRealizados: 12
    },
    freelancer: {
      id_usuario: 2,
      nome_completo: 'Mariana Silva',
      email: 'mariana.silva@beauty.com',
      telefone: '(11) 99123-4567',
      cpf: '234.567.890-11',
      tipo_perfil: 'Freelancer',
      especialidade: 'Hair Specialist & Maquiagem',
      modalidade: 'Ambos',
      avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80',
      saldo: 1250.00,
      ganhosHoje: 150.00,
      avaliacao: 4.9,
      isOnline: true,
      reservaAtiva: null
    },
    salao: {
      id_usuario: 3,
      nome_completo: 'Studio Elegance Jardins',
      email: 'contato@studioelegance.com.br',
      telefone: '(11) 3088-4422',
      cnpj: '12.345.678/0001-90',
      tipo_perfil: 'Salao',
      avatar: 'https://images.unsplash.com/photo-1560066984-138dadb4c035?w=150&auto=format&fit=crop&q=80',
      receitaPassivaMes: 850.00,
      avaliacao: 4.9,
      totalEspacos: 4
    },
    admin: {
      id_usuario: 99,
      nome_completo: 'Administrador do Sistema',
      email: 'admin@aghatacris.com.br',
      telefone: '(11) 99999-0000',
      tipo_perfil: 'Administrador',
      avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&auto=format&fit=crop&q=80'
    }
  },
  // Profissionais no Radar de 15km (RF03, RNF01)
  profissionais: [
    {
      id_usuario: 101,
      nome_completo: 'Clara Mendes',
      especialidade: 'Design de Sobrancelhas',
      avaliacao: 4.8,
      distanciaKm: 0.8,
      precoEstimado: 75.00,
      latitude: -21.246800,
      longitude: -50.312800,
      avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&auto=format&fit=crop&q=80',
      isFavorita: true,
      modalidade: 'Ambos'
    },
    {
      id_usuario: 102,
      nome_completo: 'Bia Oliveira',
      especialidade: 'Maquiagem Social',
      avaliacao: 5.0,
      distanciaKm: 1.4,
      precoEstimado: 180.00,
      latitude: -21.252800,
      longitude: -50.313100,
      avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80',
      isFavorita: true,
      modalidade: 'Domicilio'
    },
    {
      id_usuario: 103,
      nome_completo: 'Juliana Costa',
      especialidade: 'Manicure Gel & Nail Art',
      avaliacao: 5.0,
      distanciaKm: 2.1,
      precoEstimado: 85.00,
      latitude: -21.247500,
      longitude: -50.320400,
      avatar: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=150&auto=format&fit=crop&q=80',
      isFavorita: true,
      modalidade: 'Salao'
    },
    {
      id_usuario: 104,
      nome_completo: 'Beatriz Ramos',
      especialidade: 'Hair Stylist & Coloração',
      avaliacao: 5.0,
      distanciaKm: 3.5,
      precoEstimado: 220.00,
      latitude: -21.255400,
      longitude: -50.319800,
      avatar: 'https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?w=150&auto=format&fit=crop&q=80',
      isFavorita: true,
      modalidade: 'Ambos'
    }
  ],
  // Salões Parceiros Credenciados (Lei do Salão Parceiro)
  saloes: [
    {
      id_usuario: 3,
      nome_completo: 'Studio Elegance Jardins',
      especialidade: 'Cabelo, Manicure & Estética',
      endereco: 'R. Pedro Cavalo, 1120 - Portal da Pérola II, Birigui',
      distanciaKm: 0.4,
      avaliacao: 4.9,
      totalEspacos: 4,
      avatar: 'https://images.unsplash.com/photo-1560066984-138dadb4c035?w=300&auto=format&fit=crop&q=80',
      espacosDisponiveis: ['Cadeira de Cabelo (R$ 25/h)', 'Maca de Estética (R$ 30/h)'],
      latitude: -21.251800,
      longitude: -50.314100
    },
    {
      id_usuario: 4,
      nome_completo: 'Belle Époque Paulista',
      especialidade: 'Maquiagem & Penteados Premium',
      endereco: 'Av. Euclides Miragaia, 850 - Centro, Birigui',
      distanciaKm: 1.1,
      avaliacao: 4.8,
      totalEspacos: 3,
      avatar: 'https://images.unsplash.com/photo-1521590832167-7bcbfaa6381f?w=300&auto=format&fit=crop&q=80',
      espacosDisponiveis: ['Bancada de Maquiagem (R$ 20/h)', 'Cadeira de Corte (R$ 35/h)'],
      latitude: -21.256200,
      longitude: -50.321500
    }
  ],
  // Espaços Ociosos em Salões Parceiros (RF07, RF08, RF09)
  espacos: [
    {
      id_espaco: 1,
      id_salao: 3,
      nome_salao: 'Studio Elegance Jardins',
      tipo_espaco: 'Cadeira de Cabelo',
      preco_hora: 25.00,
      preco_hora_sem_produtos: 25.00,
      preco_hora_com_produtos: 38.00,
      status: 'Reservado',
      distanciaKm: 1.2,
      horario_proximo: '14:30',
      foto: 'https://images.unsplash.com/photo-1560066984-138dadb4c035?w=200&auto=format&fit=crop&q=80'
    },
    {
      id_espaco: 2,
      id_salao: 3,
      nome_salao: 'Studio Elegance Jardins',
      tipo_espaco: 'Maca de Estética',
      preco_hora: 30.00,
      preco_hora_sem_produtos: 30.00,
      preco_hora_com_produtos: 45.00,
      status: 'Disponível',
      distanciaKm: 1.2,
      visualizacoes_hoje: 12,
      foto: 'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=200&auto=format&fit=crop&q=80'
    },
    {
      id_espaco: 3,
      id_salao: 4,
      nome_salao: 'Belle Époque Paulista',
      tipo_espaco: 'Bancada de Maquiagem',
      preco_hora: 20.00,
      preco_hora_sem_produtos: 20.00,
      preco_hora_com_produtos: 32.00,
      status: 'Disponível',
      distanciaKm: 2.8,
      visualizacoes_hoje: 8,
      foto: 'https://images.unsplash.com/photo-1521590832167-7bcbfaa6381f?w=200&auto=format&fit=crop&q=80'
    }
  ],
  // Atendimentos e Split Payment (RF06, RF10)
  atendimentos: [
    {
      id_atendimento: 1001,
      id_freelancer: 2,
      id_cliente: 1,
      cliente_nome: 'Isabela Santos',
      cliente_avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120&auto=format&fit=crop&q=80',
      cliente_avaliacao: 5.0,
      freelancer_nome: 'Mariana Silva',
      servico: 'Maquiagem & Penteado',
      tipo: 'Domicílio',
      distanciaKm: 1.2,
      previsaoChegada: '09:30',
      valor_total: 280.00,
      taxa_salao: 0.00,
      taxa_plataforma: 28.00,
      valor_liquido: 252.00,
      status: 'Concluído',
      data: `${_DATE_TODAY_ISO} às 09:30`,
      data_agendamento: _DATE_TODAY_ISO,
      hora_agendamento: '09:30'
    },
    {
      id_atendimento: 1020,
      id_freelancer: 2,
      id_cliente: 105,
      cliente_nome: 'Beatriz Fontes',
      cliente_avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=120&auto=format&fit=crop&q=80',
      cliente_avaliacao: 5.0,
      freelancer_nome: 'Mariana Silva',
      servico: 'Design de Sobrancelhas',
      tipo: 'No Salão',
      salao_nome: 'Studio Elegance Jardins',
      distanciaKm: 1.5,
      previsaoChegada: '14:30',
      valor_total: 75.00,
      taxa_salao: 15.00,
      taxa_plataforma: 7.50,
      valor_liquido: 52.50,
      status: 'Em Andamento',
      data: `${_DATE_TODAY_ISO} às 14:30`,
      data_agendamento: _DATE_TODAY_ISO,
      hora_agendamento: '14:30'
    },
    {
      id_atendimento: 1021,
      id_freelancer: 2,
      id_cliente: 106,
      cliente_nome: 'Camila Rocha',
      cliente_avatar: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=120&auto=format&fit=crop&q=80',
      cliente_avaliacao: 4.9,
      freelancer_nome: 'Mariana Silva',
      servico: 'Corte & Escova Modeladora',
      tipo: 'No Salão',
      salao_nome: 'Studio Elegance Jardins',
      distanciaKm: 1.2,
      previsaoChegada: '16:30',
      valor_total: 130.00,
      taxa_salao: 20.00,
      taxa_plataforma: 13.00,
      valor_liquido: 97.00,
      status: 'Pendente',
      data: `${_DATE_TODAY_ISO} às 16:30`,
      data_agendamento: _DATE_TODAY_ISO,
      hora_agendamento: '16:30'
    },
    {
      id_atendimento: 1022,
      id_freelancer: 2,
      id_cliente: 107,
      cliente_nome: 'Larissa Mendes',
      cliente_avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=120&auto=format&fit=crop&q=80',
      cliente_avaliacao: 5.0,
      freelancer_nome: 'Mariana Silva',
      servico: 'Alongamento de Cílios Fio a Fio',
      tipo: 'Domicílio',
      distanciaKm: 2.1,
      previsaoChegada: '11:00',
      valor_total: 150.00,
      taxa_salao: 0.00,
      taxa_plataforma: 15.00,
      valor_liquido: 135.00,
      status: 'Confirmado',
      data: `${_DATE_TOMORROW_ISO} às 11:00`,
      data_agendamento: _DATE_TOMORROW_ISO,
      hora_agendamento: '11:00'
    },
    {
      id_atendimento: 1023,
      id_freelancer: 2,
      id_cliente: 108,
      cliente_nome: 'Fernanda Lima',
      cliente_avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120&auto=format&fit=crop&q=80',
      cliente_avaliacao: 4.8,
      freelancer_nome: 'Mariana Silva',
      servico: 'Maquiagem Social Glam',
      tipo: 'No Salão',
      salao_nome: 'Studio Elegance Jardins',
      distanciaKm: 1.2,
      previsaoChegada: '15:00',
      valor_total: 190.00,
      taxa_salao: 25.00,
      taxa_plataforma: 19.00,
      valor_liquido: 146.00,
      status: 'Confirmado',
      data: `${_DATE_TOMORROW_ISO} às 15:00`,
      data_agendamento: _DATE_TOMORROW_ISO,
      hora_agendamento: '15:00'
    },
    {
      id_atendimento: 1003,
      id_freelancer: 2,
      id_cliente: 109,
      cliente_nome: 'Juliana Costa',
      cliente_avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=120&auto=format&fit=crop&q=80',
      cliente_avaliacao: 5.0,
      freelancer_nome: 'Mariana Silva',
      servico: 'Manicure Gel & Nail Art',
      tipo: 'Domicílio',
      valor_total: 85.00,
      taxa_salao: 0.00,
      taxa_plataforma: 8.50,
      valor_liquido: 76.50,
      status: 'Concluído',
      data: `${_DATE_YESTERDAY_ISO} às 10:00`,
      data_agendamento: _DATE_YESTERDAY_ISO,
      hora_agendamento: '10:00'
    },
    {
      id_atendimento: 1024,
      id_freelancer: 2,
      id_cliente: 110,
      cliente_nome: 'Amanda Prado',
      cliente_avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=120&auto=format&fit=crop&q=80',
      cliente_avaliacao: 5.0,
      freelancer_nome: 'Mariana Silva',
      servico: 'Corte & Hidratação Profunda',
      tipo: 'No Salão',
      salao_nome: 'Studio Elegance Jardins',
      valor_total: 160.00,
      taxa_salao: 20.00,
      taxa_plataforma: 16.00,
      valor_liquido: 124.00,
      status: 'Confirmado',
      data: `${_DATE_PLUS3_ISO} às 15:30`,
      data_agendamento: _DATE_PLUS3_ISO,
      hora_agendamento: '15:30'
    },
    {
      id_atendimento: 1004,
      id_cliente: 111,
      cliente_nome: 'Ricardo Alves',
      cliente_avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=120&auto=format&fit=crop&q=80',
      cliente_avaliacao: 4.8,
      freelancer_nome: 'Ricardo Alves',
      servico: 'Limpeza de Pele Profunda',
      tipo: 'No Salão',
      valor_total: 210.00,
      taxa_salao: 30.00,
      taxa_plataforma: 21.00,
      valor_liquido: 159.00,
      status: 'Concluído',
      data: `${_DATE_TODAY_ISO} às 16:15`,
      data_agendamento: _DATE_TODAY_ISO,
      hora_agendamento: '16:15'
    }
  ],
  // Formas de Pagamento cadastradas por perfil
  formasPagamento: {
    cliente: {
      tipo: 'cartao_credito',
      numero_mascarado: '•••• •••• •••• 4242',
      titular: 'ISABELA SANTOS',
      validade: '08/29',
      bandeira: 'Mastercard'
    },
    freelancer: {
      tipo: 'pix',
      tipo_chave: 'CPF',
      chave: '234.567.890-11',
      titular: 'Mariana Silva',
      banco: 'Banco Inter (077)',
      agencia: '0001',
      conta: '1234567-8'
    },
    salao: {
      tipo: 'conta_corrente',
      banco: 'Banco Itaú (341)',
      agencia: '0124',
      conta: '48291-5',
      tipo_conta: 'Corrente',
      titular: 'Studio Elegance Jardins EIRELI',
      documento: '12.345.678/0001-90'
    }
  },
  // Catálogo de Serviços Ofertados por Profissional / Salão
  servicosOfertados: [
    { id_servico: 1, id_usuario: 2, nome: 'Chapinha & Escova Modeladora', descricao: 'Alisamento térmico e escova com fixação duradoura e brilho intenso', preco: 80.00, duracao_minutos: 60 },
    { id_servico: 2, id_usuario: 2, nome: 'Maquiagem Social Glam', descricao: 'Produção completa para festas e eventos com cílios inclusos', preco: 150.00, duracao_minutos: 60 },
    { id_servico: 3, id_usuario: 2, nome: 'Penteado Preso ou Semi-preso', descricao: 'Penteados contemporâneos para convidadas e formandas', preco: 120.00, duracao_minutos: 45 },
    { id_servico: 4, id_usuario: 2, nome: 'Corte & Hidratação Profunda', descricao: 'Corte personalizado e nutrição com produtos premium', preco: 110.00, duracao_minutos: 60 },

    { id_servico: 5, id_usuario: 101, nome: 'Design de Sobrancelhas com Henna', descricao: 'Alinhamento com visagismo facial e henna', preco: 75.00, duracao_minutos: 45 },
    { id_servico: 6, id_usuario: 101, nome: 'Micropigmentação Fio a Fio', descricao: 'Técnica hiper-realista para sobrancelhas perfeitas', preco: 280.00, duracao_minutos: 90 },
    { id_servico: 7, id_usuario: 101, nome: 'Depilação Facial Egípcia', descricao: 'Remoção com linha 100% hipoalergênica', preco: 45.00, duracao_minutos: 30 },

    { id_servico: 8, id_usuario: 102, nome: 'Maquiagem Social com Cílios', descricao: 'Make profissional com contorno e iluminação impecáveis', preco: 180.00, duracao_minutos: 60 },
    { id_servico: 9, id_usuario: 102, nome: 'Maquiagem para Noivas / Madrinhas', descricao: 'Técnica blindada à prova d’água e alta durabilidade', preco: 250.00, duracao_minutos: 90 },

    { id_servico: 10, id_usuario: 103, nome: 'Manicure em Gel & Nail Art', descricao: 'Esmaltação em gel de alta durabilidade com decorações', preco: 85.00, duracao_minutos: 60 },
    { id_servico: 11, id_usuario: 103, nome: 'Alongamento de Unhas em Fibra', descricao: 'Estrutura resistente com acabamento fino e natural', preco: 150.00, duracao_minutos: 90 },
    { id_servico: 12, id_usuario: 103, nome: 'Pedicure & Spa dos Pés', descricao: 'Esfoliação, hidratação profunda e cutilagem russa', preco: 70.00, duracao_minutos: 45 },

    { id_servico: 13, id_usuario: 104, nome: 'Hair Stylist & Coloração Global', descricao: 'Coloração profissional com proteção da fibra capilar', preco: 220.00, duracao_minutos: 120 },
    { id_servico: 14, id_usuario: 104, nome: 'Botox Capilar & Reconstrução', descricao: 'Redução de volume, eliminação de frizz e brilho', preco: 160.00, duracao_minutos: 90 },
    { id_servico: 15, id_usuario: 104, nome: 'Escova Modelada com Babyliss', descricao: 'Ondas volumosas estilo capa de revista', preco: 90.00, duracao_minutos: 45 },

    { id_servico: 16, id_usuario: 3, nome: 'Cadeira de Corte & Lavatório', descricao: 'Estação completa com lavatório profissional, secador e iluminação LED (cobrança por hora)', preco: 35.00, duracao_minutos: 60, tipo_cobranca: 'por_hora' },
    { id_servico: 17, id_usuario: 3, nome: 'Maca de Estética & Design', descricao: 'Cabine privativa com maca ergonômica, lupa LED e esterilizador (cobrança por hora)', preco: 30.00, duracao_minutos: 60, tipo_cobranca: 'por_hora' },
    { id_servico: 18, id_usuario: 3, nome: 'Estação de Manicure & Pedicure VIP', descricao: 'Poltrona spa, mesa de gel com cabine UV/LED e apoio completo (cobrança por hora)', preco: 25.00, duracao_minutos: 60, tipo_cobranca: 'por_hora' },
    { id_servico: 19, id_usuario: 3, nome: 'Bancada de Maquiagem & Penteado', descricao: 'Espelho camarim profissional com luz neutra e suporte de pincéis (cobrança por hora)', preco: 28.00, duracao_minutos: 60, tipo_cobranca: 'por_hora' },

    { id_servico: 20, id_usuario: 4, nome: 'Camarim VIP Maquiagem & Noivas', descricao: 'Espaço reservado com iluminação profissional para produções de gala (cobrança por hora)', preco: 45.00, duracao_minutos: 60, tipo_cobranca: 'por_hora' },
    { id_servico: 21, id_usuario: 4, nome: 'Cadeira Hair Stylist & Vapor de Ozônio', descricao: 'Estação premium para tratamentos capilares e coloração (cobrança por hora)', preco: 40.00, duracao_minutos: 60, tipo_cobranca: 'por_hora' },
    { id_servico: 22, id_usuario: 4, nome: 'Bancada Nail Designer Express', descricao: 'Bancada ergonômica equipada para alongamento em gel e fibra (cobrança por hora)', preco: 22.00, duracao_minutos: 60, tipo_cobranca: 'por_hora' }
  ],
  // Avaliações locais (sincronizadas com backend - RF15, RF16, RF17, RF18)
  avaliacoes: [
    {
      id_avaliacao: 1,
      id_atendimento: 1001,
      id_avaliador: 1,
      id_avaliado: 2,
      avaliador_nome: 'Isabela Santos',
      papel_avaliador: 'Cliente',
      papel_avaliado: 'Freelancer',
      nota: 5,
      tags: ['Pontual', 'Excelente acabamento', 'Simpática'],
      comentario: 'Mariana foi maravilhosa! Chegou no horário e a maquiagem com penteado ficou impecável.',
      liberada: true,
      created_at: '2026-10-17 12:00:00'
    },
    {
      id_avaliacao: 2,
      id_atendimento: 1001,
      id_avaliador: 2,
      id_avaliado: 1,
      avaliador_nome: 'Mariana Silva',
      papel_avaliador: 'Freelancer',
      papel_avaliado: 'Cliente',
      nota: 5,
      tags: ['Pontual', 'Educada', 'Comunicação clara'],
      comentario: 'Cliente super pontual e atenciosa!',
      liberada: true,
      created_at: '2026-10-17 12:30:00'
    },
    {
      id_avaliacao: 3,
      id_atendimento: 1002,
      id_avaliador: 1,
      id_avaliado: 3,
      avaliador_nome: 'Isabela Santos',
      papel_avaliador: 'Cliente',
      papel_avaliado: 'Salao',
      nota: 5,
      tags: ['Ambiente limpo', 'Boa estrutura', 'Atendimento cordial'],
      comentario: 'Studio Elegance super limpo, confortável e bem localizado!',
      liberada: true,
      created_at: '2026-10-16 16:00:00'
    }
  ],
  // Reembolsos do cliente (RF04)
  reembolsos: [],
  // Filtros de busca no mapa
  filtros: {
    modalidade: 'todos',
    raioKm: 15,
    busca: ''
  },
  // Taxa de intermediação da plataforma (RF10)
  taxaPlataformaPercentual: 10.0
};

class StateManager {
  constructor() {
    this.state = this.loadState();
    this.listeners = [];
    this.startCountdownTimer();
    this.syncWithBackend();
  }

  loadState() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (!parsed.profissionais || parsed.profissionais.length === 0) {
          parsed.profissionais = JSON.parse(JSON.stringify(defaultState.profissionais));
        }
        if (!parsed.saloes || parsed.saloes.length === 0) {
          parsed.saloes = JSON.parse(JSON.stringify(defaultState.saloes));
        }
        if (parsed.filtros) {
          parsed.filtros.busca = '';
        }
        if (parsed.taxaPlataformaPercentual === undefined) {
          parsed.taxaPlataformaPercentual = 10.0;
        }
        // Migração automática de coordenadas antigas (São Paulo) para IFSP Campus Birigui
        const isLegacySpCoord = (lat, lon) => (
          typeof lat === 'number' && typeof lon === 'number' &&
          lat <= -23.50 && lat >= -23.62 && lon <= -46.55 && lon >= -46.75
        );
        if (parsed.currentUser && isLegacySpCoord(parsed.currentUser.latitude, parsed.currentUser.longitude)) {
          parsed.currentUser.latitude = -21.249180;
          parsed.currentUser.longitude = -50.315340;
        }
        if (Array.isArray(parsed.profissionais) && parsed.profissionais.some(p => isLegacySpCoord(p.latitude, p.longitude))) {
          parsed.profissionais = JSON.parse(JSON.stringify(defaultState.profissionais));
        }
        if (Array.isArray(parsed.saloes) && parsed.saloes.some(s => isLegacySpCoord(s.latitude, s.longitude))) {
          parsed.saloes = JSON.parse(JSON.stringify(defaultState.saloes));
        }
        return parsed;
      }
    } catch (e) {
      console.warn('Erro ao carregar localStorage:', e);
    }
    return JSON.parse(JSON.stringify(defaultState));
  }

  getTaxaPlataformaPercentual() {
    return this.state && this.state.taxaPlataformaPercentual !== undefined ? parseFloat(this.state.taxaPlataformaPercentual) : 10.0;
  }

  setTaxaPlataformaPercentual(taxa) {
    if (!this.state) return;
    this.state.taxaPlataformaPercentual = parseFloat(taxa);
    this.saveState();
    this.notify();
  }

  saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
    } catch (e) {
      console.warn('Erro ao salvar localStorage:', e);
    }
    this.notify();
  }

  logout() {
    this.state.currentUser = null;
    this.state.currentRole = 'cliente';
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (e) {}
    this.saveState();
  }

  async syncWithBackend() {
    if (typeof window === 'undefined' || !window.API) return;
    try {
      const userLat = (this.state.currentUser && this.state.currentUser.latitude) || -21.249180;
      const userLon = (this.state.currentUser && this.state.currentUser.longitude) || -50.315340;

      const [prosRes, espacosRes, atendsRes, saloesRes] = await Promise.all([
        window.API.getNearbyProfessionals({
          latitude: userLat,
          longitude: userLon,
          raio: this.state.filtros.raioKm,
          modalidade: this.state.filtros.modalidade,
          busca: this.state.filtros.busca
        }).catch(() => null),
        window.API.listEspacos({
          latitude: userLat,
          longitude: userLon
        }).catch(() => null),
        window.API.listAtendimentos().catch(() => null),
        window.API.listUsers({ tipo_perfil: 'Salao' }).catch(() => null)
      ]);

      if (prosRes && prosRes.profissionais && prosRes.profissionais.length > 0) {
        this.state.profissionais = prosRes.profissionais.map(p => ({
          ...p,
          precoEstimado: p.preco_estimado || p.precoEstimado || 75.0,
          distanciaKm: p.distanciaKm !== undefined ? p.distanciaKm : 1.0
        }));
      } else if (!this.state.profissionais || this.state.profissionais.length === 0) {
        this.state.profissionais = JSON.parse(JSON.stringify(defaultState.profissionais));
      }

      if (espacosRes && espacosRes.espacos) {
        this.state.espacos = espacosRes.espacos.map(e => ({
          ...e,
          distanciaKm: e.distanciaKm || 1.2
        }));
      }

      if (saloesRes && saloesRes.users && saloesRes.users.length > 0) {
        this.state.saloes = saloesRes.users.map((s, idx) => ({
          id_usuario: s.id_usuario,
          nome_completo: s.nome_completo,
          especialidade: s.especialidade || 'Salão Parceiro Credenciado',
          endereco: idx === 0
            ? 'R. Pedro Cavalo, 1120 - Portal da Pérola II, Birigui'
            : 'Av. Euclides Miragaia, 850 - Centro, Birigui',
          distanciaKm: idx === 0 ? 0.4 : 1.1,
          avaliacao: s.avaliacao || 4.9,
          totalEspacos: 4,
          avatar: s.avatar || 'https://images.unsplash.com/photo-1560066984-138dadb4c035?w=300&auto=format&fit=crop&q=80',
          espacosDisponiveis: ['Cadeira de Cabelo (R$ 25/h)', 'Maca de Estética (R$ 30/h)'],
          latitude: s.latitude || (idx === 0 ? -21.251800 : -21.256200),
          longitude: s.longitude || (idx === 0 ? -50.314100 : -50.321500)
        }));
      }

      if (atendsRes && atendsRes.atendimentos) {
        const dbAtendimentos = atendsRes.atendimentos.map(a => {
          let dataAgendamento = a.data_agendamento;
          let horaAgendamento = a.hora_agendamento;
          if (!dataAgendamento && a.data_atendimento) {
            const m = a.data_atendimento.match(/(\d{4}-\d{2}-\d{2})/);
            if (m) dataAgendamento = m[1];
            if (a.data_atendimento.toLowerCase().includes('hoje')) dataAgendamento = (window.GlamGoClock ? window.GlamGoClock.getTodayIso() : new Date().toISOString().slice(0, 10));
          }
          if (!horaAgendamento && a.data_atendimento) {
            const m = a.data_atendimento.match(/(\d{1,2}:\d{2})/);
            if (m) horaAgendamento = m[1];
          }

          const existingMock = defaultState.atendimentos.find(m => m.id_atendimento === a.id_atendimento);

          return {
            ...a,
            cliente_nome: (existingMock && existingMock.cliente_nome) || a.cliente_nome || 'Cliente',
            cliente_avatar: (existingMock && existingMock.cliente_avatar) || a.cliente_avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120&auto=format&fit=crop&q=80',
            data: a.data_atendimento || a.data,
            data_agendamento: dataAgendamento || (existingMock && existingMock.data_agendamento) || (a.data && a.data.includes('Hoje') ? (window.GlamGoClock ? window.GlamGoClock.getTodayIso() : new Date().toISOString().slice(0, 10)) : null),
            hora_agendamento: horaAgendamento || (existingMock && existingMock.hora_agendamento) || a.previsao_chegada || a.previsaoChegada || '14:30'
          };
        });

        // Mesclar agendamentos do defaultState que não constem no banco para garantir riqueza de dados na agenda
        defaultState.atendimentos.forEach(mockAt => {
          if (!dbAtendimentos.some(a => a.id_atendimento === mockAt.id_atendimento)) {
            dbAtendimentos.push(mockAt);
          }
        });

        this.state.atendimentos = dbAtendimentos;
      }

      // Sincronizar dados financeiros e cadastrais do usuário autenticado a partir do banco
      if (this.state.currentUser && this.state.currentUser.id_usuario) {
        const userRes = await window.API.getMe(this.state.currentUser.id_usuario).catch(() => null);
        if (userRes && userRes.user) {
          const u = userRes.user;
          if (u.saldo !== undefined) this.state.currentUser.saldo = parseFloat(u.saldo);
          if (u.ganhos_hoje !== undefined) this.state.currentUser.ganhosHoje = parseFloat(u.ganhos_hoje);
          if (u.receita_passiva_mes !== undefined) this.state.currentUser.receitaPassivaMes = parseFloat(u.receita_passiva_mes);
          if (u.telefone) this.state.currentUser.telefone = u.telefone;
          if (u.modalidade) this.state.currentUser.modalidade = u.modalidade;
          if (u.avatar) this.state.currentUser.avatar = u.avatar;
          if (u.avaliacao !== undefined) this.state.currentUser.avaliacao = parseFloat(u.avaliacao);

          const role = this.state.currentRole;
          if (this.state.rolesData[role]) {
            if (u.saldo !== undefined) this.state.rolesData[role].saldo = parseFloat(u.saldo);
            if (u.ganhos_hoje !== undefined) this.state.rolesData[role].ganhosHoje = parseFloat(u.ganhos_hoje);
            if (u.receita_passiva_mes !== undefined) this.state.rolesData[role].receitaPassivaMes = parseFloat(u.receita_passiva_mes);
            if (u.telefone) this.state.rolesData[role].telefone = u.telefone;
            if (u.modalidade) this.state.rolesData[role].modalidade = u.modalidade;
            if (u.avatar) this.state.rolesData[role].avatar = u.avatar;
            if (u.avaliacao !== undefined) this.state.rolesData[role].avaliacao = parseFloat(u.avaliacao);
          }
        }
      }

      this.saveState();

      // Se estiver na tela da cliente, re-renderizar para exibir a lista atualizada
      if (typeof window !== 'undefined' && window.router && window.location.hash.includes('/cliente/home')) {
        window.router.renderCurrentRoute();
      }
    } catch (e) {
      console.log('Sync backend offline/fallback ativo:', e.message);
    }
  }

  getState() {
    return this.state;
  }

  setRole(role) {
    if (this.state.rolesData[role]) {
      this.state.currentRole = role;
      this.state.currentUser = { ...this.state.rolesData[role] };
      this.saveState();
      this.syncWithBackend();
    }
  }

  setFilterModalidade(modalidade) {
    this.state.filtros.modalidade = modalidade;
    this.saveState();
    this.syncWithBackend();
  }

  setSearchQuery(query) {
    this.state.filtros.busca = query;
    this.saveState();
    this.syncWithBackend();
  }

  async updateLocation(lat, lon) {
    if (this.state.currentUser) {
      this.state.currentUser.latitude = lat;
      this.state.currentUser.longitude = lon;
    }
    this.saveState();

    if (window.API && this.state.currentUser) {
      try {
        await window.API.updateLocation(this.state.currentUser.id_usuario, lat, lon);
      } catch (e) {
        console.warn('Erro ao sincronizar GPS com backend:', e);
      }
    }
    this.syncWithBackend();
  }

  async adicionarEspaco(novoEspaco) {
    const salaoId = (this.state.currentUser && this.state.currentUser.id_usuario) || 3;
    const salaoNome = (this.state.currentUser && this.state.currentUser.nome_completo) || 'Studio Elegance Jardins';
    const precoBase = parseFloat(novoEspaco.preco_hora_sem_produtos || novoEspaco.preco_hora);
    const precoComProdutos = (novoEspaco.preco_hora_com_produtos !== undefined && novoEspaco.preco_hora_com_produtos !== null && novoEspaco.preco_hora_com_produtos !== '')
      ? parseFloat(novoEspaco.preco_hora_com_produtos)
      : null;

    const espacoLocal = {
      id_espaco: Date.now(),
      id_salao: salaoId,
      nome_salao: salaoNome,
      tipo_espaco: novoEspaco.tipo_espaco,
      preco_hora: precoBase,
      preco_hora_sem_produtos: precoBase,
      preco_hora_com_produtos: precoComProdutos,
      status: 'Disponível',
      distanciaKm: 1.5,
      visualizacoes_hoje: 1,
      foto: novoEspaco.foto || 'https://images.unsplash.com/photo-1560066984-138dadb4c035?w=200&auto=format&fit=crop&q=80'
    };
    this.state.espacos.unshift(espacoLocal);
    this.saveState();

    if (window.API) {
      try {
        const res = await window.API.createEspaco({
          id_salao: salaoId,
          tipo_espaco: novoEspaco.tipo_espaco,
          preco_hora: precoBase,
          preco_hora_sem_produtos: precoBase,
          preco_hora_com_produtos: precoComProdutos,
          foto: novoEspaco.foto
        });
        if (res && res.espaco) {
          espacoLocal.id_espaco = res.espaco.id_espaco;
          espacoLocal.preco_hora_sem_produtos = res.espaco.preco_hora_sem_produtos;
          espacoLocal.preco_hora_com_produtos = res.espaco.preco_hora_com_produtos;
          this.saveState();
        }
      } catch (e) {
        console.warn('Erro ao salvar espaço no backend:', e);
      }
    }
  }

  async toggleEspacoStatus(id_espaco, options = {}) {
    const espaco = this.state.espacos.find(e => e.id_espaco === id_espaco);
    if (espaco) {
      espaco.status = espaco.status === 'Disponível' ? 'Reservado' : 'Disponível';
      if (espaco.status === 'Reservado') {
        const duracaoHoras = parseFloat(options.duracao_horas) || 1;
        const modalidade = options.modalidade_espaco || 'sem_produtos';
        const taxaProdutosFixo = (modalidade === 'com_produtos' && options.taxa_produtos_fixo && parseFloat(options.taxa_produtos_fixo) > 0)
          ? parseFloat(options.taxa_produtos_fixo)
          : 0;
        const precoPadrao = (modalidade === 'com_produtos' && taxaProdutosFixo <= 0 && espaco.preco_hora_com_produtos)
          ? parseFloat(espaco.preco_hora_com_produtos)
          : parseFloat(espaco.preco_hora_sem_produtos || espaco.preco_hora || 0);
        const precoHora = parseFloat(options.preco_hora_override || precoPadrao);
        const servicoNome = options.servico_selecionado || espaco.tipo_espaco;
        espaco.duracao_horas = duracaoHoras;
        espaco.modalidade_reserva = modalidade;
        espaco.servico_selecionado = servicoNome;
        espaco.valor_reserva_total = Math.round(((precoHora * duracaoHoras) + taxaProdutosFixo) * 100) / 100;

        if (this.state.rolesData && this.state.rolesData.freelancer) {
          this.state.rolesData.freelancer.reservaAtiva = {
            id_espaco: espaco.id_espaco,
            nome_salao: espaco.nome_salao,
            servico_selecionado: servicoNome,
            modalidade_espaco: modalidade,
            duracao_horas: duracaoHoras,
            valor_total: espaco.valor_reserva_total,
            tempoRestanteSegundos: 1800
          };
        }
      }
      this.saveState();

      if (window.API) {
        try {
          const proId = (this.state.currentUser && this.state.currentUser.id_usuario) || 2;
          if (espaco.status === 'Reservado') {
            await window.API.reserveEspaco(id_espaco, proId, options);
          } else {
            await window.API.toggleEspacoStatus(id_espaco);
          }
        } catch (e) {
          console.warn('Erro ao atualizar status do espaço no backend:', e);
        }
      }
    }
  }

  async finalizarAtendimentoAtual(servicosAdicionais = [], idAtendimentoAlvo = null, insumosSalao = []) {
    const atual = idAtendimentoAlvo
      ? this.state.atendimentos.find(a => a.id_atendimento == idAtendimentoAlvo)
      : this.state.atendimentos.find(a => a.status === 'Em Andamento');

    if (!atual) return null;

    const extras = Array.isArray(servicosAdicionais) ? servicosAdicionais : [];
    const insumos = Array.isArray(insumosSalao) ? insumosSalao : [];

    if (window.API) {
      try {
        const res = await window.API.finalizarAtendimento(atual.id_atendimento, extras, insumos);
        if (res && res.atendimento) {
          Object.assign(atual, res.atendimento);
          atual.status = 'Concluído';
          atual.status_pagamento = res.atendimento.status_pagamento || 'Pendente';
          await this.syncWithBackend();
          this.saveState();
          return atual;
        }
      } catch (e) {
        console.warn('Erro ao finalizar atendimento no backend, aplicando fallback local:', e);
      }
    }

    // Fallback local com Modalidade 3 (Insumos Específicos do Salão repassados diretamente ao Salão)
    const todosItens = [
      ...extras,
      ...insumos.map(i => ({ ...i, origem: 'salao' }))
    ];
    const valorExtrasFree = todosItens.filter(i => i.origem !== 'salao').reduce((acc, item) => acc + (parseFloat(item.preco) || 0), 0);
    const valorInsumosSalao = todosItens.filter(i => i.origem === 'salao').reduce((acc, item) => acc + (parseFloat(item.preco) || 0), 0);

    const valorOriginal = parseFloat(atual.valor_total || 0);
    const novoTotal = Math.round((valorOriginal + valorExtrasFree + valorInsumosSalao) * 100) / 100;
    const taxaPct = this.getTaxaPlataformaPercentual();
    const taxaPlat = Math.round((valorOriginal + valorExtrasFree) * (taxaPct / 100) * 100) / 100;
    const taxaSalao = Math.round((parseFloat(atual.taxa_salao || 0) + valorInsumosSalao) * 100) / 100;

    atual.valor_total = novoTotal;
    atual.taxa_salao = taxaSalao;
    atual.taxa_plataforma = taxaPlat;
    atual.valor_liquido = Math.round((novoTotal - taxaSalao - taxaPlat) * 100) / 100;
    if (todosItens.length > 0) {
      atual.servico = `${atual.servico} + ${todosItens.map(e => e.origem === 'salao' ? `${e.nome} (Insumo Salão)` : e.nome).join(' + ')}`;
      atual.servicos_adicionais_json = JSON.stringify(todosItens);
    }
    atual.status = 'Concluído';
    atual.status_pagamento = 'Pendente';
    atual.concluido_em = new Date().toISOString();
    this.saveState();
    return atual;
  }

  async pagarAtendimento(idAtendimento, metodoPagamento) {
    const at = this.state.atendimentos.find(a => a.id_atendimento == idAtendimento);
    if (!at) throw new Error('Atendimento não encontrado.');

    if (window.API) {
      try {
        const res = await window.API.pagarAtendimento(idAtendimento, metodoPagamento);
        if (res && res.atendimento) {
          Object.assign(at, res.atendimento);
          if (res.cliente_saldo_atualizado !== undefined) {
            if (this.state.rolesData.cliente) this.state.rolesData.cliente.saldo = parseFloat(res.cliente_saldo_atualizado);
            if (this.state.currentRole === 'cliente' && this.state.currentUser) {
              this.state.currentUser.saldo = parseFloat(res.cliente_saldo_atualizado);
            }
          }
          this.saveState();
          return res;
        }
      } catch (e) {
        if (e.message && e.message.includes('Saldo insuficiente')) throw e;
        console.warn('Erro ao registrar pagamento no backend, usando fallback local:', e);
      }
    }

    const total = parseFloat(at.valor_total || 0);
    let cashback = 0;
    const saldoCliente = parseFloat((this.state.rolesData.cliente && this.state.rolesData.cliente.saldo) || 0);

    if (metodoPagamento === 'saldo_carteira') {
      if (saldoCliente < total) {
        throw new Error(`Saldo insuficiente na carteira (disponível: R$ ${saldoCliente.toFixed(2)}).`);
      }
      this.state.rolesData.cliente.saldo = Math.round((saldoCliente - total) * 100) / 100;
    } else {
      cashback = Math.round(total * 0.02 * 100) / 100;
      this.state.rolesData.cliente.saldo = Math.round((saldoCliente + cashback) * 100) / 100;
    }
    if (this.state.currentRole === 'cliente' && this.state.currentUser) {
      this.state.currentUser.saldo = this.state.rolesData.cliente.saldo;
    }

    at.status_pagamento = 'Pago';
    at.metodo_pagamento = metodoPagamento;
    this.saveState();
    return { atendimento: at, cashback_gerado: cashback, cliente_saldo_atualizado: this.state.rolesData.cliente.saldo };
  }

  async solicitarReembolso({ id_atendimento, valor, destino, dados_destino = {} }) {
    const idCliente = (this.state.rolesData.cliente && this.state.rolesData.cliente.id_usuario) || 1;
    const at = this.state.atendimentos.find(a => a.id_atendimento == id_atendimento);
    let resultData = null;

    if (window.API) {
      try {
        resultData = await window.API.solicitarReembolso({
          id_atendimento,
          id_cliente: idCliente,
          valor,
          destino,
          dados_destino
        });
      } catch (e) {
        console.warn('Reembolso fallback local:', e);
      }
    }

    if (resultData && resultData.cliente_saldo !== undefined) {
      if (this.state.rolesData.cliente) this.state.rolesData.cliente.saldo = parseFloat(resultData.cliente_saldo);
      if (this.state.currentRole === 'cliente' && this.state.currentUser) {
        this.state.currentUser.saldo = parseFloat(resultData.cliente_saldo);
      }
    } else if (destino === 'saldo') {
      const novoSaldo = Math.round(((this.state.rolesData.cliente.saldo || 0) + parseFloat(valor)) * 100) / 100;
      this.state.rolesData.cliente.saldo = novoSaldo;
      if (this.state.currentRole === 'cliente' && this.state.currentUser) {
        this.state.currentUser.saldo = novoSaldo;
      }
    }

    if (at) {
      at.status_pagamento = 'Reembolsado';
      at.reembolso_destino = destino;
    }

    this.state.reembolsos = this.state.reembolsos || [];
    this.state.reembolsos.unshift({
      id_reembolso: (resultData && resultData.reembolso && resultData.reembolso.id_reembolso) || Date.now(),
      id_atendimento,
      id_cliente: idCliente,
      valor: parseFloat(valor),
      destino,
      dados_destino,
      status: destino === 'saldo' ? 'Creditado em Saldo' : 'Processado',
      created_at: new Date().toISOString()
    });
    this.saveState();
    return resultData || { success: true };
  }

  async registrarAvaliacao({ id_atendimento, id_avaliador, id_avaliado, papel_avaliador, papel_avaliado, nota, tags = [], comentario = '' }) {
    let res = null;
    if (window.API) {
      try {
        res = await window.API.criarAvaliacao({
          id_atendimento,
          id_avaliador,
          id_avaliado,
          papel_avaliador,
          papel_avaliado,
          nota,
          tags,
          comentario
        });
      } catch (e) {
        console.warn('Avaliação fallback local:', e);
      }
    }

    this.state.avaliacoes = this.state.avaliacoes || [];
    const avalObj = (res && res.avaliacao) || {
      id_avaliacao: Date.now(),
      id_atendimento,
      id_avaliador,
      id_avaliado,
      papel_avaliador,
      papel_avaliado,
      avaliador_nome: (this.state.currentUser && this.state.currentUser.nome_completo) || 'Usuário',
      nota: parseInt(nota, 10),
      tags,
      comentario,
      liberada: false,
      created_at: new Date().toISOString()
    };

    // Verificar regra cega local caso offline
    if (!res) {
      const contra = this.state.avaliacoes.find(
        a => a.id_atendimento == id_atendimento && a.id_avaliador == id_avaliado && a.id_avaliado == id_avaliador
      );
      if (contra) {
        avalObj.liberada = true;
        contra.liberada = true;
      }
    }

    const idx = this.state.avaliacoes.findIndex(
      a => a.id_atendimento == id_atendimento && a.id_avaliador == id_avaliador && a.id_avaliado == id_avaliado
    );
    if (idx >= 0) this.state.avaliacoes[idx] = avalObj;
    else this.state.avaliacoes.unshift(avalObj);

    this.saveState();
    if (window.API) this.syncWithBackend();
    return res || { success: true, liberada: avalObj.liberada, avaliacao: avalObj };
  }

  async aceitarAtendimento(id_atendimento) {
    const at = this.state.atendimentos.find(a => a.id_atendimento === id_atendimento || a.id_atendimento == id_atendimento);
    if (at) {
      at.status = 'Em Andamento';
      if (window.API) {
        try {
          await window.API.updateAtendimentoStatus(id_atendimento, 'Em Andamento');
        } catch (e) {
          console.warn('Erro ao aceitar atendimento no backend:', e);
        }
      }
      this.saveState();
      this.notify();
      return true;
    }
    return false;
  }

  async recusarAtendimento(id_atendimento) {
    const at = this.state.atendimentos.find(a => a.id_atendimento === id_atendimento || a.id_atendimento == id_atendimento);
    if (at) {
      at.status = 'Recusado';
      if (window.API) {
        try {
          await window.API.updateAtendimentoStatus(id_atendimento, 'Recusado');
        } catch (e) {
          console.warn('Erro ao recusar atendimento no backend:', e);
        }
      }
      this.saveState();
      this.notify();
      return true;
    }
    return false;
  }

  async cancelarAtendimento(id_atendimento) {
    const at = this.state.atendimentos.find(a => a.id_atendimento === id_atendimento || a.id_atendimento == id_atendimento);
    if (at) {
      at.status = 'Cancelado';
      if (window.API) {
        try {
          await window.API.updateAtendimentoStatus(id_atendimento, 'Cancelado');
        } catch (e) {
          console.warn('Erro ao cancelar atendimento no backend:', e);
        }
      }
      this.saveState();
      this.notify();
      return true;
    }
    return false;
  }

  startCountdownTimer() {
    setInterval(() => {
      const reserva = this.state.rolesData &&
                      this.state.rolesData.freelancer &&
                      this.state.rolesData.freelancer.reservaAtiva;
      if (reserva && reserva.tempoRestanteSegundos > 0) {
        reserva.tempoRestanteSegundos--;
        const timerEl = document.getElementById('arrival-countdown');
        if (timerEl) {
          const totalSecs = reserva.tempoRestanteSegundos;
          const mins = Math.floor(totalSecs / 60);
          const secs = totalSecs % 60;
          timerEl.textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
        }
      }
    }, 1000);
  }

  getServicosByUsuario(id_usuario) {
    if (!this.state.servicosOfertados) {
      this.state.servicosOfertados = JSON.parse(JSON.stringify(defaultState.servicosOfertados || []));
      this.saveState();
    }
    return (this.state.servicosOfertados || []).filter(s => s.id_usuario === id_usuario || s.id_usuario == id_usuario);
  }

  async adicionarServico({ id_usuario, nome, descricao, preco, preco_produtos_fixo = 0, duracao_minutos, tipo_cobranca, senha }) {
    if (!this.state.servicosOfertados) this.state.servicosOfertados = [];
    const proId = id_usuario || (this.state.currentUser && this.state.currentUser.id_usuario) || 2;
    const isSalao = this.state.currentRole === 'salao';
    const cobranca = tipo_cobranca || (isSalao ? 'por_hora' : 'fixo');
    const taxaProdutosFixo = (preco_produtos_fixo !== undefined && preco_produtos_fixo !== null && preco_produtos_fixo !== '')
      ? Math.max(0, parseFloat(preco_produtos_fixo) || 0)
      : 0;
    const novo = {
      id_servico: Date.now(),
      id_usuario: proId,
      nome,
      descricao: descricao || '',
      preco: parseFloat(preco),
      preco_produtos_fixo: taxaProdutosFixo,
      duracao_minutos: cobranca === 'por_hora' ? 60 : (parseInt(duracao_minutos, 10) || 60),
      tipo_cobranca: cobranca
    };

    if (window.API) {
      try {
        const res = await window.API.createServico({
          id_usuario: proId,
          nome,
          descricao,
          preco: novo.preco,
          preco_produtos_fixo: novo.preco_produtos_fixo,
          duracao_minutos: novo.duracao_minutos,
          tipo_cobranca: cobranca,
          senha
        });
        if (res && res.servico) {
          novo.id_servico = res.servico.id_servico;
          novo.tipo_cobranca = res.servico.tipo_cobranca || cobranca;
          novo.preco_produtos_fixo = parseFloat(res.servico.preco_produtos_fixo || 0);
        }
      } catch (e) {
        throw e;
      }
    }

    this.state.servicosOfertados.unshift(novo);
    this.saveState();
    return novo;
  }

  async editarServico(id_servico, { id_usuario, nome, descricao, preco, preco_produtos_fixo, duracao_minutos, tipo_cobranca, senha }) {
    if (!this.state.servicosOfertados) {
      this.state.servicosOfertados = JSON.parse(JSON.stringify(defaultState.servicosOfertados || []));
    }
    const proId = id_usuario || (this.state.currentUser && this.state.currentUser.id_usuario) || 2;
    const isSalao = this.state.currentRole === 'salao';
    const cobranca = tipo_cobranca || (isSalao ? 'por_hora' : 'fixo');
    const taxaProdutosFixo = (preco_produtos_fixo !== undefined && preco_produtos_fixo !== null && preco_produtos_fixo !== '')
      ? Math.max(0, parseFloat(preco_produtos_fixo) || 0)
      : 0;

    if (window.API) {
      try {
        await window.API.updateServico(id_servico, {
          id_usuario: proId,
          nome,
          descricao,
          preco: parseFloat(preco),
          preco_produtos_fixo: taxaProdutosFixo,
          duracao_minutos: cobranca === 'por_hora' ? 60 : (parseInt(duracao_minutos, 10) || 60),
          tipo_cobranca: cobranca,
          senha
        });
      } catch (e) {
        // Se o serviço só existe no state local (não no banco), ignorar 404
        if (!e.message || !e.message.includes('não encontrado')) {
          throw e;
        }
      }
    }

    const alvo = this.state.servicosOfertados.find(s => s.id_servico == id_servico);
    if (alvo) {
      alvo.nome = nome;
      alvo.descricao = descricao || '';
      alvo.preco = parseFloat(preco);
      alvo.preco_produtos_fixo = taxaProdutosFixo;
      alvo.duracao_minutos = cobranca === 'por_hora' ? 60 : (parseInt(duracao_minutos, 10) || 60);
      alvo.tipo_cobranca = cobranca;
    }
    this.saveState();
    return alvo;
  }

  async removerServico(id_servico, id_usuario, senha) {
    if (!this.state.servicosOfertados) {
      this.state.servicosOfertados = JSON.parse(JSON.stringify(defaultState.servicosOfertados || []));
    }
    if (window.API) {
      try {
        await window.API.deleteServico(id_servico, id_usuario, senha);
      } catch (e) {
        if (e.message && e.message.includes('Senha incorreta')) throw e;
        console.warn('Erro ao remover serviço no backend:', e);
      }
    }
    this.state.servicosOfertados = this.state.servicosOfertados.filter(s => s.id_servico !== id_servico && s.id_servico != id_servico);
    this.saveState();
    return true;
  }

  async salvarFormaPagamento(role, dados) {
    if (!this.state.formasPagamento) {
      this.state.formasPagamento = JSON.parse(JSON.stringify(defaultState.formasPagamento));
    }
    this.state.formasPagamento[role] = { ...this.state.formasPagamento[role], ...dados };
    this.saveState();

    if (window.API && this.state.currentUser) {
      try {
        await window.API.savePagamento({
          id_usuario: this.state.currentUser.id_usuario,
          tipo: dados.tipo,
          dados: dados
        });
      } catch (e) {
        console.warn('Erro ao salvar pagamento no backend:', e);
      }
    }
  }

  async criarAgendamento(dados) {
    const valorTotal = parseFloat(dados.valor_total);
    const taxaSalao = parseFloat(dados.taxa_salao || 0);
    const taxaPct = this.getTaxaPlataformaPercentual();
    const taxaPlataforma = Math.round(valorTotal * (taxaPct / 100) * 100) / 100;
    const valorLiquido = Math.round((valorTotal - taxaSalao - taxaPlataforma) * 100) / 100;

    const novoAtendimento = {
      id_atendimento: Date.now(),
      id_cliente: dados.id_cliente,
      id_freelancer: dados.id_freelancer,
      cliente_nome: (this.state.currentUser && this.state.currentUser.nome_completo) || 'Cliente',
      freelancer_nome: dados.freelancer_nome,
      servico: dados.servico,
      tipo: dados.tipo || 'No Salão',
      salao_nome: dados.tipo === 'No Salão' ? (dados.salao_nome || 'Studio Elegance Jardins') : null,
      id_salao: dados.id_salao || (dados.tipo === 'No Salão' ? 3 : null),
      valor_total: valorTotal,
      taxa_salao: taxaSalao,
      taxa_plataforma: taxaPlataforma,
      taxa_plataforma_percentual: taxaPct,
      valor_liquido: valorLiquido,
      status: dados.status || 'Pendente',
      data: `${dados.data_agendamento} às ${dados.hora_agendamento}`,
      data_agendamento: dados.data_agendamento,
      hora_agendamento: dados.hora_agendamento,
      duracao_minutos: dados.duracao_minutos,
      distanciaKm: 1.2
    };

    if (window.API) {
      try {
        const res = await window.API.createAtendimento({
          id_cliente: dados.id_cliente,
          id_freelancer: dados.id_freelancer,
          id_espaco: dados.id_espaco || null,
          servico: dados.servico,
          tipo: dados.tipo || 'No Salão',
          status: novoAtendimento.status,
          valor_total: dados.valor_total,
          taxa_salao: dados.taxa_salao || 0,
          distancia_km: 1.2,
          data_agendamento: dados.data_agendamento,
          hora_agendamento: dados.hora_agendamento,
          duracao_minutos: dados.duracao_minutos,
          servicos_adicionais_json: dados.servicos_adicionais
        });
        if (res && res.atendimento) {
          novoAtendimento.id_atendimento = res.atendimento.id_atendimento;
        }
      } catch (e) {
        console.warn('Erro ao registrar agendamento no backend:', e);
      }
    }

    this.state.atendimentos.unshift(novoAtendimento);
    this.saveState();
    this.notify();
    return novoAtendimento;
  }

  toggleFavoritoProfissional(id_usuario) {
    if (!this.state.profissionais) return false;
    const pro = this.state.profissionais.find(p => p.id_usuario === id_usuario);
    if (pro) {
      pro.isFavorita = !pro.isFavorita;
      this.saveState();
      this.notify();
      return pro.isFavorita;
    }
    return false;
  }

  toggleFavoritoSalao(id_usuario) {
    if (!this.state.saloes) {
      this.state.saloes = JSON.parse(JSON.stringify(defaultState.saloes || []));
    }
    const salao = this.state.saloes.find(s => s.id_usuario === id_usuario);
    if (salao) {
      salao.isFavorita = !salao.isFavorita;
      this.saveState();
      this.notify();
      return salao.isFavorita;
    }
    return false;
  }

  subscribe(listener) {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter(l => l !== listener);
    };
  }

  notify() {
    this.listeners.forEach(listener => listener(this.state));
  }
}

window.appState = new StateManager();

window.getSaloesList = function() {
  const state = window.appState.getState();
  if (state.saloes && state.saloes.length > 0) {
    return state.saloes;
  }
  return defaultState.saloes;
};

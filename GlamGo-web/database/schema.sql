-- =============================================================================
-- AGhataCris - Script DDL de Estrutura do Banco de Dados Relacional
-- Modelagem para MySQL e SQLite Relacional
-- =============================================================================

-- Tabela: usuario
-- Centraliza todos os atores da plataforma: Cliente, Freelancer, Salao, Administrador
CREATE TABLE IF NOT EXISTS usuario (
    id_usuario INTEGER PRIMARY KEY AUTOINCREMENT,
    nome_completo VARCHAR(150) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    senha_hash VARCHAR(255) NOT NULL,
    tipo_perfil VARCHAR(50) NOT NULL CHECK(tipo_perfil IN ('Cliente', 'Freelancer', 'Salao', 'Administrador')),
    cpf VARCHAR(14) NULL,
    cnpj VARCHAR(18) NULL,
    telefone VARCHAR(20) NULL,
    avatar VARCHAR(255) DEFAULT 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
    foto_validada INTEGER DEFAULT 0,
    google_id VARCHAR(120) NULL,
    auth_provider VARCHAR(30) DEFAULT 'local',
    cadastro_completo INTEGER DEFAULT 1,
    especialidade VARCHAR(150) NULL,
    avaliacao DECIMAL(2, 1) DEFAULT 5.0,
    preco_estimado DECIMAL(10, 2) DEFAULT 0.00,
    modalidade VARCHAR(50) DEFAULT 'Ambos' CHECK(modalidade IN ('Ambos', 'Domicilio', 'Salao')),
    latitude DECIMAL(10, 8) NOT NULL,
    longitude DECIMAL(11, 8) NOT NULL,
    is_online INTEGER DEFAULT 1,
    saldo DECIMAL(10, 2) DEFAULT 0.00,
    ganhos_hoje DECIMAL(10, 2) DEFAULT 0.00,
    receita_passiva_mes DECIMAL(10, 2) DEFAULT 0.00,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tabela: espaco
-- Registra as infraestruturas físicas anunciadas pelos salões parceiros
CREATE TABLE IF NOT EXISTS espaco (
    id_espaco INTEGER PRIMARY KEY AUTOINCREMENT,
    id_salao INTEGER NOT NULL,
    id_freelancer_reserva INTEGER NULL,
    tipo_espaco VARCHAR(100) NOT NULL,
    preco_hora DECIMAL(10, 2) NOT NULL,
    preco_hora_sem_produtos DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    preco_hora_com_produtos DECIMAL(10, 2) NULL,
    preco_produtos_fixo DECIMAL(10, 2) NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'Disponível' CHECK(status IN ('Disponível', 'Reservado')),
    foto VARCHAR(255) DEFAULT 'https://images.unsplash.com/photo-1560066984-138dadb4c035?w=200&auto=format&fit=crop&q=80',
    visualizacoes_hoje INTEGER DEFAULT 0,
    tempo_reserva_segundos INTEGER DEFAULT 1800,
    duracao_horas REAL DEFAULT 1.0,
    modalidade_reserva VARCHAR(30) DEFAULT 'sem_produtos',
    valor_reserva_total DECIMAL(10, 2) DEFAULT 0.00,
    servico_selecionado VARCHAR(150) NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (id_salao) REFERENCES usuario(id_usuario) ON DELETE CASCADE,
    FOREIGN KEY (id_freelancer_reserva) REFERENCES usuario(id_usuario) ON DELETE SET NULL
);

-- Tabela: atendimento
-- Registra as solicitações de serviço de beleza conectando cliente, freelancer e opcionalmente salão
CREATE TABLE IF NOT EXISTS atendimento (
    id_atendimento INTEGER PRIMARY KEY AUTOINCREMENT,
    id_cliente INTEGER NOT NULL,
    id_freelancer INTEGER NOT NULL,
    id_espaco INTEGER NULL,
    id_salao INTEGER NULL,
    servico VARCHAR(150) NOT NULL,
    tipo VARCHAR(50) NOT NULL DEFAULT 'No Salão' CHECK(tipo IN ('Domicílio', 'No Salão')),
    modalidade_espaco VARCHAR(30) NULL CHECK(modalidade_espaco IS NULL OR modalidade_espaco IN ('sem_produtos', 'com_produtos')),
    status VARCHAR(50) NOT NULL DEFAULT 'Pendente' CHECK(status IN ('Pendente', 'Em Andamento', 'Concluído', 'Cancelado', 'Recusado')),
    distancia_km DECIMAL(5, 2) DEFAULT 1.00,
    previsao_chegada VARCHAR(50) DEFAULT '09:45 AM',
    valor_total DECIMAL(10, 2) NOT NULL,
    taxa_salao DECIMAL(10, 2) DEFAULT 0.00,
    taxa_plataforma DECIMAL(10, 2) DEFAULT 0.00,
    valor_liquido DECIMAL(10, 2) NOT NULL,
    data_atendimento VARCHAR(100) NOT NULL,
    data_agendamento VARCHAR(50) NULL,
    hora_agendamento VARCHAR(50) NULL,
    duracao_minutos INTEGER DEFAULT 30,
    servicos_adicionais_json TEXT NULL,
    status_pagamento VARCHAR(50) DEFAULT 'Pendente' CHECK(status_pagamento IN ('Pendente', 'Pago', 'Reembolsado')),
    metodo_pagamento VARCHAR(50) NULL,
    concluido_em TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (id_cliente) REFERENCES usuario(id_usuario) ON DELETE RESTRICT,
    FOREIGN KEY (id_freelancer) REFERENCES usuario(id_usuario) ON DELETE RESTRICT,
    FOREIGN KEY (id_espaco) REFERENCES espaco(id_espaco) ON DELETE SET NULL
);

-- Tabela: transacao
-- Registra o processamento do rateio financeiro (Split Payment)
CREATE TABLE IF NOT EXISTS transacao (
    id_transacao INTEGER PRIMARY KEY AUTOINCREMENT,
    id_atendimento INTEGER NOT NULL UNIQUE,
    valor_total DECIMAL(10, 2) NOT NULL,
    valor_freelancer DECIMAL(10, 2) NOT NULL,
    taxa_salao DECIMAL(10, 2) NOT NULL,
    taxa_plataforma DECIMAL(10, 2) NOT NULL,
    status_pagamento VARCHAR(50) DEFAULT 'Aprovado' CHECK(status_pagamento IN ('Pendente', 'Aprovado', 'Estornado')),
    data_processamento TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (id_atendimento) REFERENCES atendimento(id_atendimento) ON DELETE CASCADE
);

-- Tabela: configuracao_plataforma
-- Armazena parâmetros administrativos e taxas do sistema
CREATE TABLE IF NOT EXISTS configuracao_plataforma (
    chave VARCHAR(50) PRIMARY KEY,
    valor VARCHAR(100) NOT NULL,
    descricao VARCHAR(255) NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tabela: servico_ofertado
-- Catálogo de procedimentos e serviços ofertados por freelancers e salões
CREATE TABLE IF NOT EXISTS servico_ofertado (
    id_servico INTEGER PRIMARY KEY AUTOINCREMENT,
    id_usuario INTEGER NOT NULL,
    nome VARCHAR(150) NOT NULL,
    descricao TEXT NULL,
    preco DECIMAL(10, 2) NOT NULL,
    preco_produtos_fixo DECIMAL(10, 2) DEFAULT 0.00,
    duracao_minutos INTEGER NOT NULL DEFAULT 60,
    tipo_cobranca VARCHAR(30) DEFAULT 'fixo' CHECK(tipo_cobranca IN ('fixo', 'por_hora')),
    ativo INTEGER DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (id_usuario) REFERENCES usuario(id_usuario) ON DELETE CASCADE
);

-- Tabela: forma_pagamento_usuario
-- Armazena métodos de pagamento (cartão para cliente, PIX/conta para freelancer, conta para salão)
CREATE TABLE IF NOT EXISTS forma_pagamento_usuario (
    id_pagamento INTEGER PRIMARY KEY AUTOINCREMENT,
    id_usuario INTEGER NOT NULL,
    tipo VARCHAR(50) NOT NULL,
    dados_json TEXT NOT NULL,
    is_preferencial INTEGER DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (id_usuario) REFERENCES usuario(id_usuario) ON DELETE CASCADE
);

-- Tabela: avaliacao (RF15, RF16, RF17, RF18 - Avaliação Bidirecional e Cega)
CREATE TABLE IF NOT EXISTS avaliacao (
    id_avaliacao INTEGER PRIMARY KEY AUTOINCREMENT,
    id_atendimento INTEGER NOT NULL,
    id_avaliador INTEGER NOT NULL,
    id_avaliado INTEGER NOT NULL,
    papel_avaliador VARCHAR(50) NOT NULL CHECK(papel_avaliador IN ('Cliente', 'Freelancer', 'Salao')),
    papel_avaliado VARCHAR(50) NOT NULL CHECK(papel_avaliado IN ('Cliente', 'Freelancer', 'Salao')),
    nota INTEGER NOT NULL CHECK(nota BETWEEN 1 AND 5),
    tags_json TEXT NULL,
    comentario TEXT NULL,
    liberada INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(id_atendimento, id_avaliador, id_avaliado),
    FOREIGN KEY (id_atendimento) REFERENCES atendimento(id_atendimento) ON DELETE CASCADE,
    FOREIGN KEY (id_avaliador) REFERENCES usuario(id_usuario) ON DELETE CASCADE,
    FOREIGN KEY (id_avaliado) REFERENCES usuario(id_usuario) ON DELETE CASCADE
);

-- Tabela: reembolso (RF04 - Reembolso via Saldo, PIX ou Conta Bancária)
CREATE TABLE IF NOT EXISTS reembolso (
    id_reembolso INTEGER PRIMARY KEY AUTOINCREMENT,
    id_atendimento INTEGER NOT NULL,
    id_cliente INTEGER NOT NULL,
    valor DECIMAL(10, 2) NOT NULL,
    destino VARCHAR(50) NOT NULL CHECK(destino IN ('saldo', 'pix', 'conta_bancaria')),
    dados_destino_json TEXT NULL,
    status VARCHAR(50) DEFAULT 'Processado',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (id_atendimento) REFERENCES atendimento(id_atendimento) ON DELETE CASCADE,
    FOREIGN KEY (id_cliente) REFERENCES usuario(id_usuario) ON DELETE CASCADE
);

-- Tabela: ticket_suporte (RF26 & RF27 - Chamados de Suporte e Gestão Administrativa)
CREATE TABLE IF NOT EXISTS ticket_suporte (
    id_ticket INTEGER PRIMARY KEY AUTOINCREMENT,
    protocolo VARCHAR(30) NOT NULL UNIQUE,
    id_usuario INTEGER NOT NULL,
    papel_usuario VARCHAR(50) NOT NULL CHECK(papel_usuario IN ('Cliente', 'Freelancer', 'Salao', 'Administrador')),
    categoria VARCHAR(80) NOT NULL,
    assunto VARCHAR(180) NOT NULL,
    descricao TEXT NOT NULL,
    id_atendimento INTEGER NULL,
    status VARCHAR(40) NOT NULL DEFAULT 'Aberto' CHECK(status IN ('Aberto', 'Em Análise', 'Respondido', 'Resolvido', 'Fechado')),
    prioridade VARCHAR(20) NOT NULL DEFAULT 'Normal' CHECK(prioridade IN ('Baixa', 'Normal', 'Alta', 'Urgente')),
    resposta_admin TEXT NULL,
    id_admin_responsavel INTEGER NULL,
    respondido_em TIMESTAMP NULL,
    historico_json TEXT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (id_usuario) REFERENCES usuario(id_usuario) ON DELETE CASCADE,
    FOREIGN KEY (id_atendimento) REFERENCES atendimento(id_atendimento) ON DELETE SET NULL,
    FOREIGN KEY (id_admin_responsavel) REFERENCES usuario(id_usuario) ON DELETE SET NULL
);

-- Índices para otimização de consultas espaciais e relacionais
CREATE INDEX IF NOT EXISTS idx_usuario_perfil ON usuario(tipo_perfil);
CREATE INDEX IF NOT EXISTS idx_usuario_coords ON usuario(latitude, longitude);
CREATE INDEX IF NOT EXISTS idx_espaco_salao ON espaco(id_salao);
CREATE INDEX IF NOT EXISTS idx_espaco_status ON espaco(status);
CREATE INDEX IF NOT EXISTS idx_atendimento_cliente ON atendimento(id_cliente);
CREATE INDEX IF NOT EXISTS idx_atendimento_freelancer ON atendimento(id_freelancer);
CREATE INDEX IF NOT EXISTS idx_atendimento_status ON atendimento(status);
CREATE INDEX IF NOT EXISTS idx_servico_usuario ON servico_ofertado(id_usuario);
CREATE INDEX IF NOT EXISTS idx_avaliacao_avaliado ON avaliacao(id_avaliado);
CREATE INDEX IF NOT EXISTS idx_avaliacao_atendimento ON avaliacao(id_atendimento);
CREATE INDEX IF NOT EXISTS idx_reembolso_cliente ON reembolso(id_cliente);
CREATE INDEX IF NOT EXISTS idx_ticket_usuario ON ticket_suporte(id_usuario);
CREATE INDEX IF NOT EXISTS idx_ticket_status ON ticket_suporte(status);
CREATE INDEX IF NOT EXISTS idx_ticket_categoria ON ticket_suporte(categoria);

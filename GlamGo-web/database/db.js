/**
 * AGhataCris - Conexão e Inicialização do Banco de Dados Relacional
 * Utiliza o driver relacional nativo com suporte a chaves estrangeiras, índices e transações ACID.
 */

const { DatabaseSync } = require('node:sqlite');
const fs = require('fs');
const path = require('path');

const DB_PATH = path.join(__dirname, 'aghatacris.db');
const SCHEMA_PATH = path.join(__dirname, 'schema.sql');
const SEED_PATH = path.join(__dirname, 'seed.sql');

class DatabaseConnection {
  constructor(customPath) {
    this.dbPath = customPath || DB_PATH;
    this.db = null;
    this.init();
  }

  init() {
    try {
      this.db = new DatabaseSync(this.dbPath);
      // Habilitar integridade de chaves estrangeiras e journal WAL para alta concorrência
      this.db.exec('PRAGMA foreign_keys = ON;');
      this.db.exec('PRAGMA journal_mode = WAL;');

      // Executar schema se tabelas não existirem
      if (fs.existsSync(SCHEMA_PATH)) {
        const schemaSql = fs.readFileSync(SCHEMA_PATH, 'utf8');
        this.db.exec(schemaSql);
      }

      // Executar migrações incrementais seguras em bancos existentes
      this.runMigrations();

      // Verificar se tabela usuario possui dados, se não, aplicar seed
      const userCount = this.db.prepare('SELECT COUNT(*) AS count FROM usuario').get();
      if (!userCount || userCount.count === 0) {
        if (fs.existsSync(SEED_PATH)) {
          const seedSql = fs.readFileSync(SEED_PATH, 'utf8');
          this.db.exec(seedSql);
          console.log('✅ Banco de dados relacional inicializado com dados de seed com sucesso.');
        }
      }

      // Garantir dados iniciais de telefone, saldo cliente e avaliações seed em bancos já existentes
      this.seedMissingEnhancements();
    } catch (err) {
      console.error('❌ Erro ao inicializar o banco de dados:', err);
      throw err;
    }
  }

  runMigrations() {
    const ensureColumn = (table, colName, colDef) => {
      const cols = this.db.prepare(`PRAGMA table_info(${table})`).all();
      if (!cols.some(c => c.name === colName)) {
        this.db.exec(`ALTER TABLE ${table} ADD COLUMN ${colName} ${colDef};`);
      }
    };

    // RF01 / RF11 / RF12: Duração, modalidades de produtos (Coworking Seco vs Tudo Incluso) e valor total na reserva
    ensureColumn('espaco', 'duracao_horas', 'REAL DEFAULT 1.0');
    ensureColumn('espaco', 'valor_reserva_total', 'DECIMAL(10, 2) DEFAULT 0.00');
    ensureColumn('espaco', 'servico_selecionado', 'VARCHAR(150) NULL');
    ensureColumn('espaco', 'preco_hora_sem_produtos', 'DECIMAL(10, 2) DEFAULT 0.00');
    ensureColumn('espaco', 'preco_hora_com_produtos', 'DECIMAL(10, 2) NULL');
    ensureColumn('espaco', 'preco_produtos_fixo', 'DECIMAL(10, 2) NULL');
    ensureColumn('espaco', 'modalidade_reserva', "VARCHAR(30) DEFAULT 'sem_produtos'");

    // RF02: Tipo de cobrança por hora para Salão Parceiro + taxa fixa opcional de produtos (não multiplica por hora)
    ensureColumn('servico_ofertado', 'tipo_cobranca', "VARCHAR(30) DEFAULT 'fixo'");
    ensureColumn('servico_ofertado', 'preco_produtos_fixo', 'DECIMAL(10, 2) DEFAULT 0.00');

    // RF03, RF04, RF05, RF11, RF13, RF15, RF18: Pagamento, conclusão, modalidade de espaço e vínculo de salão
    ensureColumn('atendimento', 'id_salao', 'INTEGER NULL');
    ensureColumn('atendimento', 'modalidade_espaco', 'VARCHAR(30) NULL');
    ensureColumn('atendimento', 'status_pagamento', "VARCHAR(50) DEFAULT 'Pendente'");
    ensureColumn('atendimento', 'metodo_pagamento', 'VARCHAR(50) NULL');
    ensureColumn('atendimento', 'concluido_em', 'TIMESTAMP NULL');

    // Sincronizar tarifas base e com produtos nos espaços existentes
    this.db.exec(`
      UPDATE espaco
      SET preco_hora_sem_produtos = preco_hora
      WHERE preco_hora_sem_produtos IS NULL OR preco_hora_sem_produtos = 0;

      UPDATE espaco
      SET preco_hora_com_produtos = ROUND(preco_hora * 1.4, 2)
      WHERE preco_hora_com_produtos IS NULL AND id_espaco <= 4;
    `);

    // RNF01: Telefone em todos os perfis
    ensureColumn('usuario', 'telefone', 'VARCHAR(20) NULL');
    ensureColumn('usuario', 'cpf', 'VARCHAR(14) NULL');
    ensureColumn('usuario', 'cnpj', 'VARCHAR(18) NULL');

    // RF28, RF29 & RF30: Validação de foto de perfil e autenticação Google OAuth 2.0
    const colsUsuarioAntes = this.db.prepare('PRAGMA table_info(usuario)').all();
    const tinhaFotoValidada = colsUsuarioAntes.some(c => c.name === 'foto_validada');
    ensureColumn('usuario', 'foto_validada', 'INTEGER DEFAULT 0');
    ensureColumn('usuario', 'google_id', 'VARCHAR(120) NULL');
    ensureColumn('usuario', 'auth_provider', "VARCHAR(30) DEFAULT 'local'");
    ensureColumn('usuario', 'cadastro_completo', 'INTEGER DEFAULT 1');

    // Retrocompatibilidade: contas seed e pré-existentes na migração inicial permanecem validadas
    if (!tinhaFotoValidada) {
      this.db.exec('UPDATE usuario SET foto_validada = 1 WHERE foto_validada IS NULL OR foto_validada = 0;');
    } else {
      this.db.exec('UPDATE usuario SET foto_validada = 1 WHERE id_usuario IN (1, 2, 3, 4, 99, 101, 102, 103, 104);');
    }

    // Marcar serviços existentes de salões como cobrança por hora (RF02)
    this.db.exec(`
      UPDATE servico_ofertado
      SET tipo_cobranca = 'por_hora'
      WHERE id_usuario IN (SELECT id_usuario FROM usuario WHERE tipo_perfil = 'Salao')
        AND (tipo_cobranca IS NULL OR tipo_cobranca = 'fixo');
    `);
  }

  seedMissingEnhancements() {
    // Popular telefones padrão nos usuários seed se ausentes (RNF01)
    this.db.exec(`
      UPDATE usuario SET telefone = '(11) 98765-4321' WHERE id_usuario = 1 AND (telefone IS NULL OR telefone = '');
      UPDATE usuario SET telefone = '(11) 99123-4567', cpf = COALESCE(cpf, '234.567.890-11') WHERE id_usuario = 2 AND (telefone IS NULL OR telefone = '');
      UPDATE usuario SET telefone = '(11) 3088-4422', cnpj = COALESCE(cnpj, '12.345.678/0001-90') WHERE id_usuario = 3 AND (telefone IS NULL OR telefone = '');
      UPDATE usuario SET telefone = '(11) 3255-9910', cnpj = COALESCE(cnpj, '98.765.432/0001-10') WHERE id_usuario = 4 AND (telefone IS NULL OR telefone = '');
      UPDATE usuario SET telefone = '(11) 99999-0000' WHERE id_usuario = 99 AND (telefone IS NULL OR telefone = '');
      UPDATE usuario SET saldo = 85.00 WHERE id_usuario = 1 AND saldo = 0;
      UPDATE atendimento SET status_pagamento = 'Pago', metodo_pagamento = 'cartao_credito', concluido_em = datetime('now', '-48 hours'), id_salao = 3
        WHERE id_atendimento IN (1002, 1003, 1004) AND concluido_em IS NULL;
    `);

    // Popular avaliações públicas iniciais liberadas (RF15, RF16, RF17, RF18)
    const avalCount = this.db.prepare('SELECT COUNT(*) AS count FROM avaliacao').get();
    if (avalCount && avalCount.count === 0) {
      const hasAtend1002 = this.db.prepare('SELECT id_atendimento FROM atendimento WHERE id_atendimento = 1002').get();
      const hasAtend1003 = this.db.prepare('SELECT id_atendimento FROM atendimento WHERE id_atendimento = 1003').get();
      const hasAtend1004 = this.db.prepare('SELECT id_atendimento FROM atendimento WHERE id_atendimento = 1004').get();

      if (hasAtend1002) {
        this.db.exec(`
          INSERT OR IGNORE INTO avaliacao (id_atendimento, id_avaliador, id_avaliado, papel_avaliador, papel_avaliado, nota, tags_json, comentario, liberada, created_at)
          VALUES
          (1002, 1, 2, 'Cliente', 'Freelancer', 5, '["Pontual","Excelente acabamento","Simpática"]', 'Mariana foi maravilhosa! Chegou no horário e o corte com escova ficou impecável.', 1, datetime('now', '-48 hours')),
          (1002, 2, 1, 'Freelancer', 'Cliente', 5, '["Pontual","Educada","Comunicação clara"]', 'Cliente super pontual e educada, atendimento excelente.', 1, datetime('now', '-47 hours')),
          (1002, 1, 3, 'Cliente', 'Salao', 5, '["Ambiente limpo","Boa estrutura","Atendimento cordial"]', 'Studio Elegance super limpo, confortável e muito bem equipado!', 1, datetime('now', '-48 hours')),
          (1002, 3, 1, 'Salao', 'Cliente', 5, '["Pontual","Respeitou normas do salão","Educada"]', 'Excelente postura no espaço do salão.', 1, datetime('now', '-47 hours'));
        `);
      }
      if (hasAtend1003) {
        this.db.exec(`
          INSERT OR IGNORE INTO avaliacao (id_atendimento, id_avaliador, id_avaliado, papel_avaliador, papel_avaliado, nota, tags_json, comentario, liberada, created_at)
          VALUES
          (1003, 1, 103, 'Cliente', 'Freelancer', 5, '["Higienização impecável","Excelente acabamento"]', 'Unhas perfeitas, acabamento incrível e durou semanas!', 1, datetime('now', '-72 hours')),
          (1003, 103, 1, 'Freelancer', 'Cliente', 5, '["Pontual","Educada"]', 'Ótima cliente!', 1, datetime('now', '-71 hours'));
        `);
      }
      if (hasAtend1004) {
        this.db.exec(`
          INSERT OR IGNORE INTO avaliacao (id_atendimento, id_avaliador, id_avaliado, papel_avaliador, papel_avaliado, nota, tags_json, comentario, liberada, created_at)
          VALUES
          (1004, 1, 101, 'Cliente', 'Freelancer', 5, '["Pontual","Superou expectativas"]', 'Limpeza de pele super cuidadosa e relaxante, recomendo muito!', 1, datetime('now', '-96 hours')),
          (1004, 101, 1, 'Freelancer', 'Cliente', 5, '["Pontual","Comunicação clara"]', 'Cliente exemplar!', 1, datetime('now', '-95 hours'));
        `);
      }
    }

    // Popular chamados de suporte iniciais realistas (RF26 & RF27)
    const ticketCount = this.db.prepare('SELECT COUNT(*) AS count FROM ticket_suporte').get();
    if (ticketCount && ticketCount.count === 0) {
      const hasAtend1002 = this.db.prepare('SELECT id_atendimento FROM atendimento WHERE id_atendimento = 1002').get();
      const hasU1 = this.db.prepare('SELECT id_usuario FROM usuario WHERE id_usuario = 1').get();
      const hasU2 = this.db.prepare('SELECT id_usuario FROM usuario WHERE id_usuario = 2').get();
      const hasU3 = this.db.prepare('SELECT id_usuario FROM usuario WHERE id_usuario = 3').get();
      const hasAdmin = this.db.prepare('SELECT id_usuario FROM usuario WHERE id_usuario = 99').get();

      const insertTicket = this.db.prepare(`
        INSERT OR IGNORE INTO ticket_suporte (
          protocolo, id_usuario, papel_usuario, categoria, assunto, descricao,
          id_atendimento, status, prioridade, resposta_admin, id_admin_responsavel,
          respondido_em, historico_json, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);

      if (hasU1) {
        const hist1 = JSON.stringify([
          {
            tipo: 'abertura',
            autor_nome: 'Camila Ferreira',
            autor_papel: 'Cliente',
            mensagem: 'Gostaria de confirmar se o cashback de 2% deste atendimento já foi creditado no meu saldo GlamGo Pay.',
            status: 'Aberto',
            data: new Date(Date.now() - 4 * 3600 * 1000).toISOString()
          }
        ]);
        insertTicket.run(
          'GG-SUP-2026-1001',
          1,
          'Cliente',
          'Pagamento / Cobrança',
          'Dúvida sobre cashback do atendimento concluído',
          'Gostaria de confirmar se o cashback de 2% deste atendimento já foi creditado no meu saldo GlamGo Pay.',
          hasAtend1002 ? 1002 : null,
          'Aberto',
          'Normal',
          null,
          null,
          null,
          hist1,
          new Date(Date.now() - 4 * 3600 * 1000).toISOString(),
          new Date(Date.now() - 4 * 3600 * 1000).toISOString()
        );
      }

      if (hasU2) {
        const hist2 = JSON.stringify([
          {
            tipo: 'abertura',
            autor_nome: 'Mariana Silva',
            autor_papel: 'Freelancer',
            mensagem: 'Preciso alterar minha chave PIX principal para receber o Split Payment na conta PJ.',
            status: 'Aberto',
            data: new Date(Date.now() - 18 * 3600 * 1000).toISOString()
          },
          {
            tipo: 'status',
            autor_nome: 'Administrador GlamGo',
            autor_papel: 'Administrador',
            mensagem: 'Chamado recebido pela equipe financeira. Estamos validando os dados da sua conta.',
            status: 'Em Análise',
            data: new Date(Date.now() - 12 * 3600 * 1000).toISOString()
          }
        ]);
        insertTicket.run(
          'GG-SUP-2026-1002',
          2,
          'Freelancer',
          'Pagamento / Cobrança',
          'Atualização de chave PIX para repasse Split Payment',
          'Preciso alterar minha chave PIX principal para receber o Split Payment na conta PJ.',
          hasAtend1002 ? 1002 : null,
          'Em Análise',
          'Alta',
          'Chamado recebido pela equipe financeira. Estamos validando os dados da sua conta.',
          hasAdmin ? 99 : null,
          new Date(Date.now() - 12 * 3600 * 1000).toISOString(),
          hist2,
          new Date(Date.now() - 18 * 3600 * 1000).toISOString(),
          new Date(Date.now() - 12 * 3600 * 1000).toISOString()
        );
      }

      if (hasU3) {
        const hist3 = JSON.stringify([
          {
            tipo: 'abertura',
            autor_nome: 'Studio Elegance Jardins',
            autor_papel: 'Salao',
            mensagem: 'Como configurar corretamente a tarifa com produtos básicos para a cadeira de coloração?',
            status: 'Aberto',
            data: new Date(Date.now() - 48 * 3600 * 1000).toISOString()
          },
          {
            tipo: 'resposta_admin',
            autor_nome: 'Administrador GlamGo',
            autor_papel: 'Administrador',
            mensagem: 'Olá! Na aba Espaços do Salão, basta preencher o campo "Tarifa Com Produtos Básicos (R$/h)" com valor maior ou igual à tarifa base (Coworking Seco). Insumos extras de alto custo podem ser lançados separadamente na finalização com repasse 100% ao salão.',
            status: 'Resolvido',
            data: new Date(Date.now() - 36 * 3600 * 1000).toISOString()
          }
        ]);
        insertTicket.run(
          'GG-SUP-2026-1003',
          3,
          'Salao',
          'Espaço / Salão Parceiro',
          'Configuração da tarifa com produtos básicos',
          'Como configurar corretamente a tarifa com produtos básicos para a cadeira de coloração?',
          null,
          'Resolvido',
          'Normal',
          'Olá! Na aba Espaços do Salão, basta preencher o campo "Tarifa Com Produtos Básicos (R$/h)" com valor maior ou igual à tarifa base (Coworking Seco). Insumos extras de alto custo podem ser lançados separadamente na finalização com repasse 100% ao salão.',
          hasAdmin ? 99 : null,
          new Date(Date.now() - 36 * 3600 * 1000).toISOString(),
          hist3,
          new Date(Date.now() - 48 * 3600 * 1000).toISOString(),
          new Date(Date.now() - 36 * 3600 * 1000).toISOString()
        );
      }
    }

    // Migração idempotente de coordenadas legadas (São Paulo -> IFSP Campus Birigui, R. Pedro Cavalo, 709)
    const biriguiCoordMap = [
      { id: 1, lat: -21.249180, lon: -50.315340 },
      { id: 2, lat: -21.251200, lon: -50.317500 },
      { id: 3, lat: -21.251800, lon: -50.314100 },
      { id: 4, lat: -21.256200, lon: -50.321500 },
      { id: 99, lat: -21.249180, lon: -50.315340 },
      { id: 101, lat: -21.246800, lon: -50.312800 },
      { id: 102, lat: -21.252800, lon: -50.313100 },
      { id: 103, lat: -21.247500, lon: -50.320400 },
      { id: 104, lat: -21.255400, lon: -50.319800 }
    ];
    const updateSeedCoord = this.db.prepare(`
      UPDATE usuario
      SET latitude = ?, longitude = ?
      WHERE id_usuario = ?
        AND latitude BETWEEN -23.62 AND -23.50
        AND longitude BETWEEN -46.75 AND -46.55
    `);
    for (const item of biriguiCoordMap) {
      updateSeedCoord.run(item.lat, item.lon, item.id);
    }
    this.db.prepare(`
      UPDATE usuario
      SET latitude = -21.249180, longitude = -50.315340
      WHERE latitude BETWEEN -23.62 AND -23.50
        AND longitude BETWEEN -46.75 AND -46.55
    `).run();
  }

  query(sql, params = []) {
    try {
      const stmt = this.db.prepare(sql);
      return stmt.all(...params);
    } catch (err) {
      console.error(`Erro na consulta SQL: "${sql}"`, err);
      throw err;
    }
  }

  queryOne(sql, params = []) {
    try {
      const stmt = this.db.prepare(sql);
      return stmt.get(...params) || null;
    } catch (err) {
      console.error(`Erro na consulta SQL One: "${sql}"`, err);
      throw err;
    }
  }

  run(sql, params = []) {
    try {
      const stmt = this.db.prepare(sql);
      return stmt.run(...params);
    } catch (err) {
      console.error(`Erro na execução SQL: "${sql}"`, err);
      throw err;
    }
  }

  exec(sql) {
    return this.db.exec(sql);
  }

  close() {
    if (this.db) {
      this.db.close();
      this.db = null;
    }
  }
}

// Singleton de conexão global
const dbInstance = new DatabaseConnection();

module.exports = {
  db: dbInstance,
  DatabaseConnection
};

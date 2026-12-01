/**
 * AGhataCris - Entidade e Repositório: Atendimento (RF05, RF06, RF10)
 * Gerencia ciclo de vida dos chamados sob demanda e aciona o Split Payment.
 */

const { db } = require('../../database/db');
const UsuarioModel = require('./UsuarioModel');
const EspacoModel = require('./EspacoModel');
const TransacaoModel = require('./TransacaoModel');
const config = require('../config');

class AtendimentoModel {
  /**
   * Cliente solicita pronto atendimento para uma profissional específica (RF05)
   */
  static create({
    id_cliente,
    id_freelancer,
    id_espaco = null,
    id_salao = null,
    servico,
    tipo = 'No Salão',
    modalidade_espaco = null,
    status = 'Pendente',
    valor_total,
    taxa_salao = 0.0,
    distancia_km = 1.2,
    previsao_chegada = '09:45 AM',
    data_agendamento = null,
    hora_agendamento = null,
    duracao_minutos = 60,
    servicos_adicionais_json = null
  }) {
    const total = parseFloat(valor_total);
    const taxaSalao = parseFloat(taxa_salao) || 0.0;
    const statusAtendimento = status || 'Pendente';

    let salaoIdEfetivo = id_salao || null;
    let modalidadeEspacoFinal = modalidade_espaco || null;
    if (id_espaco) {
      const esp = EspacoModel.findById(id_espaco);
      if (esp) {
        if (!salaoIdEfetivo && esp.id_salao) salaoIdEfetivo = esp.id_salao;
        if (!modalidadeEspacoFinal && esp.modalidade_reserva) modalidadeEspacoFinal = esp.modalidade_reserva;
      }
    }
    if (!salaoIdEfetivo && tipo === 'No Salão') {
      const prestador = UsuarioModel.findById(id_freelancer);
      salaoIdEfetivo = (prestador && prestador.tipo_perfil === 'Salao') ? prestador.id_usuario : 3;
    }
    if (!modalidadeEspacoFinal && tipo === 'No Salão') {
      modalidadeEspacoFinal = 'sem_produtos';
    }
    
    // Obter taxa da plataforma configurada (default 10%)
    const configRow = db.queryOne("SELECT valor FROM configuracao_plataforma WHERE chave = 'taxa_plataforma_percentual'");
    const taxaPercent = configRow ? parseFloat(configRow.valor) : config.DEFAULT_PLATFORM_FEE_PERCENT;
    
    const taxaPlataforma = Math.round(total * (taxaPercent / 100) * 100) / 100;
    const valorLiquido = Math.round((total - taxaSalao - taxaPlataforma) * 100) / 100;

    const dataFormatada = hora_agendamento && data_agendamento
      ? `${data_agendamento} às ${hora_agendamento}`
      : new Date().toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });

    const sql = `
      INSERT INTO atendimento (
        id_cliente, id_freelancer, id_espaco, id_salao, servico, tipo, modalidade_espaco,
        status, distancia_km, previsao_chegada, valor_total,
        taxa_salao, taxa_plataforma, valor_liquido, data_atendimento,
        data_agendamento, hora_agendamento, duracao_minutos, servicos_adicionais_json,
        status_pagamento
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pendente')
    `;

    const result = db.run(sql, [
      id_cliente,
      id_freelancer,
      id_espaco,
      salaoIdEfetivo,
      servico,
      tipo,
      modalidadeEspacoFinal,
      statusAtendimento,
      distancia_km,
      previsao_chegada,
      total,
      taxaSalao,
      taxaPlataforma,
      valorLiquido,
      dataFormatada,
      data_agendamento,
      hora_agendamento,
      duracao_minutos,
      typeof servicos_adicionais_json === 'string' ? servicos_adicionais_json : JSON.stringify(servicos_adicionais_json || [])
    ]);

    return this.findById(result.lastInsertRowid);
  }

  static getHorariosOcupados(id_freelancer, data) {
    // Buscar agendamentos na data especificada para a freelancer/salão
    // com status pendente, em andamento ou concluído
    const sql = `
      SELECT hora_agendamento, duracao_minutos, servico, data_atendimento
      FROM atendimento
      WHERE id_freelancer = ?
        AND (data_agendamento = ? OR data_atendimento LIKE ?)
        AND status IN ('Em Andamento', 'Agendado', 'Pendente')
    `;
    const rows = db.query(sql, [id_freelancer, data, `%${data}%`]);
    return rows.map(r => ({
      hora: r.hora_agendamento || '14:30',
      duracao: r.duracao_minutos || 60,
      servico: r.servico
    }));
  }

  static findById(id) {
    const sql = `
      SELECT 
        a.*,
        c.nome_completo AS cliente_nome,
        c.avatar AS cliente_avatar,
        c.avaliacao AS cliente_avaliacao,
        f.nome_completo AS freelancer_nome,
        f.avatar AS freelancer_avatar,
        f.especialidade AS freelancer_especialidade,
        f.avaliacao AS freelancer_avaliacao,
        e.tipo_espaco,
        COALESCE(a.id_salao, e.id_salao) AS id_salao,
        COALESCE(s2.nome_completo, s.nome_completo) AS salao_nome
      FROM atendimento a
      JOIN usuario c ON a.id_cliente = c.id_usuario
      JOIN usuario f ON a.id_freelancer = f.id_usuario
      LEFT JOIN espaco e ON a.id_espaco = e.id_espaco
      LEFT JOIN usuario s ON e.id_salao = s.id_usuario
      LEFT JOIN usuario s2 ON a.id_salao = s2.id_usuario
      WHERE a.id_atendimento = ?
    `;
    return db.queryOne(sql, [id]);
  }

  static findAll({ id_cliente, id_freelancer, status } = {}) {
    let sql = `
      SELECT 
        a.*,
        c.nome_completo AS cliente_nome,
        c.avatar AS cliente_avatar,
        c.avaliacao AS cliente_avaliacao,
        f.nome_completo AS freelancer_nome,
        f.avatar AS freelancer_avatar,
        f.especialidade AS freelancer_especialidade,
        f.avaliacao AS freelancer_avaliacao,
        e.tipo_espaco,
        COALESCE(a.id_salao, e.id_salao) AS id_salao,
        COALESCE(s2.nome_completo, s.nome_completo) AS salao_nome
      FROM atendimento a
      JOIN usuario c ON a.id_cliente = c.id_usuario
      JOIN usuario f ON a.id_freelancer = f.id_usuario
      LEFT JOIN espaco e ON a.id_espaco = e.id_espaco
      LEFT JOIN usuario s ON e.id_salao = s.id_usuario
      LEFT JOIN usuario s2 ON a.id_salao = s2.id_usuario
      WHERE 1=1
    `;
    const params = [];

    if (id_cliente) {
      sql += ' AND a.id_cliente = ?';
      params.push(id_cliente);
    }

    if (id_freelancer) {
      sql += ' AND a.id_freelancer = ?';
      params.push(id_freelancer);
    }

    if (status) {
      sql += ' AND a.status = ?';
      params.push(status);
    }

    sql += ' ORDER BY a.id_atendimento DESC';
    return db.query(sql, params);
  }

  /**
   * RF03 & RF13 (Modalidade 3 - Insumos Específicos do Salão):
   * Permite adicionar serviços extras da freelancer E insumos específicos do salão antes de encerrar.
   * Insumos específicos do salão (origem === 'salao') são somados e repassados DIRETAMENTE ao salão no Split Payment!
   */
  static finalizarComAdicionais(id, { servicos_adicionais = [], insumos_salao = [] } = {}) {
    const atendimento = this.findById(id);
    if (!atendimento) throw new Error('Atendimento não encontrado');

    const listaGeral = Array.isArray(servicos_adicionais) ? servicos_adicionais : [];
    const listaInsumosExplicitos = Array.isArray(insumos_salao)
      ? insumos_salao.map(item => ({ ...item, origem: 'salao', tipo_item: 'insumo_salao' }))
      : [];

    const todosNovosItens = [...listaGeral, ...listaInsumosExplicitos].map(item => ({
      nome: item.nome,
      preco: parseFloat(item.preco) || 0,
      origem: item.origem === 'salao' || item.tipo_item === 'insumo_salao' ? 'salao' : 'freelancer',
      adicionado_pos_termino: true
    }));

    const valorExtrasFreelancer = todosNovosItens
      .filter(i => i.origem !== 'salao')
      .reduce((acc, item) => acc + item.preco, 0);

    const valorInsumosSalao = todosNovosItens
      .filter(i => i.origem === 'salao')
      .reduce((acc, item) => acc + item.preco, 0);

    const valorOriginal = parseFloat(atendimento.valor_total || 0);
    const novoValorTotal = Math.round((valorOriginal + valorExtrasFreelancer + valorInsumosSalao) * 100) / 100;
    const taxaSalaoOriginal = parseFloat(atendimento.taxa_salao || 0);
    // Modalidade 3: Valor dos insumos específicos do salão somado e repassado diretamente ao salão
    const novaTaxaSalao = Math.round((taxaSalaoOriginal + valorInsumosSalao) * 100) / 100;

    const configRow = db.queryOne("SELECT valor FROM configuracao_plataforma WHERE chave = 'taxa_plataforma_percentual'");
    const taxaPercent = configRow ? parseFloat(configRow.valor) : config.DEFAULT_PLATFORM_FEE_PERCENT;

    // Taxa da plataforma incide sobre os serviços (valor original + extras freelancer), preservando 100% do repasse do insumo ao salão
    const baseServicos = valorOriginal + valorExtrasFreelancer;
    const novaTaxaPlataforma = Math.round(baseServicos * (taxaPercent / 100) * 100) / 100;
    const novoValorLiquido = Math.round((novoValorTotal - novaTaxaSalao - novaTaxaPlataforma) * 100) / 100;

    // Preservar adicionais já existentes e anexar os novos
    let existentes = [];
    try {
      existentes = atendimento.servicos_adicionais_json ? JSON.parse(atendimento.servicos_adicionais_json) : [];
      if (!Array.isArray(existentes)) existentes = [];
    } catch (e) {
      existentes = [];
    }

    const todosAdicionais = [...existentes, ...todosNovosItens];

    const novoServicoTexto = todosNovosItens.length > 0
      ? `${atendimento.servico} + ${todosNovosItens.map(a => a.origem === 'salao' ? `${a.nome} (Insumo Salão)` : a.nome).join(' + ')}`
      : atendimento.servico;

    db.run(
      `UPDATE atendimento
       SET servico = ?,
           valor_total = ?,
           taxa_salao = ?,
           taxa_plataforma = ?,
           valor_liquido = ?,
           servicos_adicionais_json = ?,
           status_pagamento = COALESCE(status_pagamento, 'Pendente'),
           concluido_em = CURRENT_TIMESTAMP
       WHERE id_atendimento = ?`,
      [novoServicoTexto, novoValorTotal, novaTaxaSalao, novaTaxaPlataforma, novoValorLiquido, JSON.stringify(todosAdicionais), id]
    );

    return this.updateStatus(id, 'Concluído');
  }

  /**
   * RF05: Cliente escolhe a forma de pagamento após o freelancer terminar o serviço
   * Opções: pix, cartao_credito, cartao_debito, apple_pay, google_pay, saldo_carteira
   */
  static registrarPagamento(id, { metodo_pagamento }) {
    const metodosValidos = ['pix', 'cartao_credito', 'cartao_debito', 'apple_pay', 'google_pay', 'saldo_carteira'];
    if (!metodosValidos.includes(metodo_pagamento)) {
      throw new Error(`Método de pagamento inválido: ${metodo_pagamento}.`);
    }

    const atendimento = this.findById(id);
    if (!atendimento) throw new Error('Atendimento não encontrado');
    if (atendimento.status_pagamento === 'Pago') {
      return { atendimento, cashback_gerado: 0 };
    }

    const valorTotal = parseFloat(atendimento.valor_total || 0);
    let cashbackGerado = 0;

    if (metodo_pagamento === 'saldo_carteira') {
      const cliente = UsuarioModel.findById(atendimento.id_cliente);
      const saldoAtual = parseFloat((cliente && cliente.saldo) || 0);
      if (saldoAtual < valorTotal) {
        throw new Error(`Saldo insuficiente na carteira (disponível: R$ ${saldoAtual.toFixed(2)}, necessário: R$ ${valorTotal.toFixed(2)}).`);
      }
      UsuarioModel.updateFinances(atendimento.id_cliente, { saldoIncrement: -valorTotal });
    } else {
      // Cashback de 2% creditado na carteira da cliente ao pagar via outros métodos
      cashbackGerado = Math.round(valorTotal * 0.02 * 100) / 100;
      if (cashbackGerado > 0) {
        UsuarioModel.updateFinances(atendimento.id_cliente, { saldoIncrement: cashbackGerado });
      }
    }

    db.run(
      `UPDATE atendimento
       SET status_pagamento = 'Pago',
           metodo_pagamento = ?
       WHERE id_atendimento = ?`,
      [metodo_pagamento, id]
    );

    const transacao = TransacaoModel.findByAtendimentoId(id);
    if (transacao) {
      db.run("UPDATE transacao SET status_pagamento = 'Aprovado' WHERE id_atendimento = ?", [id]);
    }

    return {
      atendimento: this.findById(id),
      cashback_gerado: cashbackGerado,
      cliente_saldo_atualizado: UsuarioModel.findById(atendimento.id_cliente)?.saldo || 0
    };
  }

  /**
   * Atualiza status do atendimento e aciona Split Payment se Concluído (RF06, RF10)
   */
  static updateStatus(id, newStatus) {
    const atendimento = this.findById(id);
    if (!atendimento) throw new Error('Atendimento não encontrado');

    if (newStatus === 'Concluído') {
      db.run(
        "UPDATE atendimento SET status = ?, concluido_em = COALESCE(concluido_em, CURRENT_TIMESTAMP) WHERE id_atendimento = ?",
        [newStatus, id]
      );
    } else {
      db.run('UPDATE atendimento SET status = ? WHERE id_atendimento = ?', [newStatus, id]);
    }

    // Se o atendimento foi concluído, processar a divisão financeira (Split Payment)
    if (newStatus === 'Concluído') {
      // 1. Criar registro na tabela transacao
      const transacaoExistente = TransacaoModel.findByAtendimentoId(id);
      if (!transacaoExistente) {
        TransacaoModel.create({
          id_atendimento: id,
          valor_total: atendimento.valor_total,
          valor_freelancer: atendimento.valor_liquido,
          taxa_salao: atendimento.taxa_salao,
          taxa_plataforma: atendimento.taxa_plataforma,
          status_pagamento: 'Aprovado'
        });

        // 2. Creditar valor líquido na carteira da freelancer (RF10) - somente uma vez
        UsuarioModel.updateFinances(atendimento.id_freelancer, {
          saldoIncrement: atendimento.valor_liquido,
          ganhosHojeIncrement: atendimento.valor_liquido
        });

        // 3. Se houver taxa de salão e espaço alocado, creditar na receita passiva do salão
        const idSalao = atendimento.id_espaco
          ? (EspacoModel.findById(atendimento.id_espaco)?.id_salao || atendimento.id_salao)
          : atendimento.id_salao;
        if (idSalao && atendimento.taxa_salao > 0) {
          UsuarioModel.updateFinances(idSalao, {
            receitaPassivaIncrement: atendimento.taxa_salao
          });
        }
      }
    }

    return this.findById(id);
  }
}

module.exports = AtendimentoModel;

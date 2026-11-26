/**
 * GlamGo - Entidade e Repositório: Reembolso (RF04)
 * Permite ao cliente escolher reembolso como Saldo na conta, PIX ou Conta Bancária.
 */

const { db } = require('../../database/db');
const UsuarioModel = require('./UsuarioModel');

class ReembolsoModel {
  static create({ id_atendimento, id_cliente, valor, destino, dados_destino = {} }) {
    const destinosValidos = ['saldo', 'pix', 'conta_bancaria'];
    if (!destinosValidos.includes(destino)) {
      throw new Error('Destino de reembolso inválido. Escolha saldo, pix ou conta_bancaria.');
    }

    const valorNum = parseFloat(valor);
    if (isNaN(valorNum) || valorNum <= 0) {
      throw new Error('Valor de reembolso deve ser maior que zero.');
    }

    const status = destino === 'saldo' ? 'Creditado em Saldo' : 'Processado';
    const serializedDados = typeof dados_destino === 'string'
      ? dados_destino
      : JSON.stringify(dados_destino || {});

    const result = db.run(
      `INSERT INTO reembolso (id_atendimento, id_cliente, valor, destino, dados_destino_json, status)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [id_atendimento, id_cliente, valorNum, destino, serializedDados, status]
    );

    // Se o cliente escolheu deixar como saldo na conta (RF04), credita imediatamente na carteira
    if (destino === 'saldo') {
      UsuarioModel.updateFinances(id_cliente, { saldoIncrement: valorNum });
    }

    // Atualizar status de pagamento do atendimento e transação se existir
    db.run(
      "UPDATE atendimento SET status_pagamento = 'Reembolsado', status = CASE WHEN status IN ('Pendente', 'Em Andamento') THEN 'Cancelado' ELSE status END WHERE id_atendimento = ?",
      [id_atendimento]
    );
    db.run(
      "UPDATE transacao SET status_pagamento = 'Estornado' WHERE id_atendimento = ?",
      [id_atendimento]
    );

    return this.findById(result.lastInsertRowid);
  }

  static _formatRow(row) {
    if (!row) return null;
    let dados_destino = {};
    try {
      dados_destino = row.dados_destino_json ? JSON.parse(row.dados_destino_json) : {};
    } catch (e) {
      dados_destino = {};
    }
    return { ...row, dados_destino };
  }

  static findById(id) {
    return this._formatRow(db.queryOne('SELECT * FROM reembolso WHERE id_reembolso = ?', [id]));
  }

  static findByCliente(id_cliente) {
    return db.query(
      `SELECT r.*, a.servico, a.data_atendimento
       FROM reembolso r
       LEFT JOIN atendimento a ON r.id_atendimento = a.id_atendimento
       WHERE r.id_cliente = ?
       ORDER BY r.id_reembolso DESC`,
      [id_cliente]
    ).map(r => this._formatRow(r));
  }

  static findByAtendimento(id_atendimento) {
    return this._formatRow(
      db.queryOne('SELECT * FROM reembolso WHERE id_atendimento = ? ORDER BY id_reembolso DESC', [id_atendimento])
    );
  }
}

module.exports = ReembolsoModel;

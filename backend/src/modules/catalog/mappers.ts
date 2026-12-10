import { moneyFromDb, moneyToDb } from '../../shared/money.js'
import {
  canaisVenda,
  cartoes,
  contasCompra,
  produtos,
} from '../../shared/database/schema/index.js'

export function mapContaCompra(row: typeof contasCompra.$inferSelect) {
  return {
    id: row.id,
    nome: row.nome,
    emprestimoConsigoMesmo: row.emprestimoConsigoMesmo,
    ativo: row.ativo,
  }
}

export function mapCanalVenda(row: typeof canaisVenda.$inferSelect) {
  return {
    id: row.id,
    nome: row.nome,
    ativo: row.ativo,
  }
}

export function mapCartao(row: typeof cartoes.$inferSelect) {
  return {
    id: row.id,
    titular: row.titular,
    instituicao: row.instituicao,
    tipo: row.tipo,
    diaFechamento: row.diaFechamento,
    diaVencimento: row.diaVencimento,
    status: row.status,
  }
}

export function mapProduto(row: typeof produtos.$inferSelect) {
  return {
    id: row.id,
    nome: row.nome,
    sku: row.sku ?? undefined,
    link: row.link ?? undefined,
    precoAlvo: row.precoAlvo != null ? moneyFromDb(row.precoAlvo) : undefined,
    ativo: row.ativo,
  }
}

export { moneyToDb }
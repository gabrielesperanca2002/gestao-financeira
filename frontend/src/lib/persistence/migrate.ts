import { temEntradaCompraParaCompra } from '@/lib/domain/estoque'
import type {
  ErpStoreData,
  ErpStoreDataV1,
  ErpStoreDataV2,
  FaturaPaga,
  LoteCusto,
  MovimentacaoEstoque,
} from '@/lib/persistence/types'

function newMovId(): string {
  return crypto.randomUUID()
}

function faturaValorPaga(
  v2: ErpStoreDataV2,
  cartaoId: string,
  competencia: string,
): number {
  return v2.parcelas
    .filter(
      (p) =>
        p.cartaoId === cartaoId &&
        p.competencia === competencia &&
        p.status === 'paga',
    )
    .reduce((acc, p) => acc + p.valor, 0)
}

/** Converte snapshot v2 para v3 (faturas datadas, arrays novos). */
export function migrateV2ToV3(
  v2: ErpStoreDataV2,
  migrationDate = new Date().toISOString().slice(0, 10),
): ErpStoreData {
  const faturasPagas: FaturaPaga[] = v2.faturasPagas.map((chave) => ({
    cartaoId: chave.cartaoId,
    competencia: chave.competencia,
    dataPagamento: migrationDate,
    valorTotal: faturaValorPaga(v2, chave.cartaoId, chave.competencia),
  }))

  return {
    version: 3,
    contasCompra: v2.contasCompra,
    canaisVenda: v2.canaisVenda,
    cartoes: v2.cartoes,
    produtos: v2.produtos,
    lotesCusto: v2.lotesCusto,
    compras: v2.compras,
    parcelas: v2.parcelas,
    faturasPagas,
    adiantamentos: v2.adiantamentos,
    emprestimosSelf: v2.emprestimosSelf,
    obrigacoes: v2.obrigacoes,
    recebiveis: v2.recebiveis,
    reembolsos: v2.reembolsos,
    movimentacoesEstoque: v2.movimentacoesEstoque ?? [],
    vendas: v2.vendas ?? [],
    despesasOperacionais: [],
    auditoria: [],
    conciliacoes: [],
  }
}

/** Converte snapshot v1 para v2 e faz backfill de entradas para compras ja em estoque. */
export function migrateV1ToV2(v1: ErpStoreDataV1): ErpStoreDataV2 {
  const lotesCusto: LoteCusto[] = v1.lotesCusto.map((l) => ({
    ...l,
    quantidadeRestante: 0,
  }))

  const movimentacoesEstoque: MovimentacaoEstoque[] = []

  const data: ErpStoreDataV2 = {
    version: 2,
    contasCompra: v1.contasCompra,
    canaisVenda: v1.canaisVenda,
    cartoes: v1.cartoes,
    produtos: v1.produtos,
    lotesCusto,
    compras: v1.compras,
    parcelas: v1.parcelas,
    faturasPagas: v1.faturasPagas,
    adiantamentos: v1.adiantamentos,
    emprestimosSelf: v1.emprestimosSelf,
    obrigacoes: v1.obrigacoes,
    recebiveis: v1.recebiveis,
    reembolsos: v1.reembolsos,
    movimentacoesEstoque,
    vendas: [],
  }

  for (const compra of data.compras) {
    if (compra.status !== 'em_estoque') continue
    if (!compra.produtoId) continue
    if (temEntradaCompraParaCompra(movimentacoesEstoque, compra.id)) continue

    const lote = data.lotesCusto.find((l) => l.compraId === compra.id)
    if (!lote) continue

    movimentacoesEstoque.push({
      id: newMovId(),
      produtoId: compra.produtoId,
      tipo: 'entrada_compra',
      quantidade: compra.quantidade,
      data: compra.data,
      compraId: compra.id,
    })
    lote.quantidadeRestante = compra.quantidade
  }

  return data
}

/** Cadeia v1 → v3 para testes e carga unica. */
export function migrateV1ToV3(v1: ErpStoreDataV1): ErpStoreData {
  return migrateV2ToV3(migrateV1ToV2(v1))
}
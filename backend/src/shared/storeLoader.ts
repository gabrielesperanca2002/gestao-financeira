import type { AppDatabase } from './database/db.js'
import {
  adiantamentos,
  canaisVenda,
  cartoes,
  compraCustosExtras,
  compras,
  conciliacaoImportacoes,
  conciliacaoItens,
  contasCompra,
  despesasOperacionais,
  emprestimosSelf,
  faturasPagas,
  lotesCusto,
  movimentacoesEstoque,
  obrigacoes,
  parcelas,
  produtos,
  recebiveis,
  reembolsos,
  auditoriaEntradas,
  vendaItemAlocacoes,
  vendaItens,
  vendas,
} from './database/schema/index.js'
import { moneyFromDb } from './money.js'

export type ErpStoreSnapshot = {
  version: 3
  contasCompra: {
    id: string
    nome: string
    emprestimoConsigoMesmo: boolean
    ativo: boolean
  }[]
  canaisVenda: { id: string; nome: string; ativo: boolean }[]
  cartoes: {
    id: string
    titular: string
    instituicao: string
    tipo: 'pessoal' | 'empresarial'
    diaFechamento: number
    diaVencimento: number
    status: 'ativo' | 'inativo'
  }[]
  produtos: {
    id: string
    nome: string
    sku?: string
    link?: string
    precoAlvo?: number
    ativo: boolean
  }[]
  lotesCusto: {
    id: string
    produtoId: string
    compraId: string
    data: string
    quantidade: number
    quantidadeRestante: number
    custoUnitario: number
    custoTotal: number
  }[]
  compras: {
    id: string
    fornecedor: string
    data: string
    produtoNome: string
    produtoId?: string
    quantidade: number
    valorUnitario: number
    lucroInformado?: number
    localRevenda?: string
    custosExtras: { descricao: string; valor: number }[]
    total: number
    formaPagamento: string
    cartaoId?: string
    contaCompraId?: string
    numeroParcelas: number
    pagamentoPessoal: boolean
    status: string
  }[]
  parcelas: {
    id: string
    compraId: string
    cartaoId: string
    indice: number
    totalParcelas: number
    valor: number
    competencia: string
    status: 'pendente' | 'paga'
    produtoResumo: string
  }[]
  faturasPagas: {
    cartaoId: string
    competencia: string
    dataPagamento: string
    valorTotal: number
  }[]
  adiantamentos: {
    id: string
    compraId: string
    valor: number
    valorLiquidado: number
    status: string
    descricao: string
    liquidadoEm?: string
  }[]
  emprestimosSelf: {
    id: string
    compraId: string
    contaCompraId: string
    valor: number
    valorDevolvido: number
    status: string
    descricao: string
    liquidadoEm?: string
  }[]
  obrigacoes: {
    id: string
    origem: string
    referenciaId?: string
    descricao: string
    valor: number
    vencimento: string
    status: string
  }[]
  recebiveis: {
    id: string
    origem: string
    referencia?: string
    valor: number
    dataPrevista: string
    dataRecebida?: string
    status: string
  }[]
  reembolsos: {
    id: string
    adiantamentoId: string
    compraId: string
    valor: number
    status: string
  }[]
  movimentacoesEstoque: {
    id: string
    produtoId: string
    tipo: string
    quantidade: number
    data: string
    compraId?: string
    vendaId?: string
    observacao?: string
  }[]
  vendas: {
    id: string
    data: string
    canal: string
    itens: {
      produtoId: string
      quantidade: number
      precoUnitario: number
      cmvTotal?: number
      alocacoesFifo?: { loteId: string; quantidade: number }[]
    }[]
    taxas?: number
    valorTotal: number
    status: string
  }[]
  despesasOperacionais: {
    id: string
    descricao: string
    categoria: string
    valor: number
    dataCompetencia: string
    dataPagamento?: string
    status: string
    observacao?: string
  }[]
  auditoria: {
    id: string
    quando: string
    entidade: string
    entidadeId: string
    acao: string
    campos: { campo: string; antes?: string; depois?: string }[]
  }[]
  conciliacoes: {
    id: string
    nomeArquivo: string
    importadoEm: string
    itens: {
      id: string
      importacaoId: string
      dataExtrato: string
      valor: number
      descricaoExtrato: string
      status: string
      movimentoCaixaId?: string
      motivoIgnorado?: string
    }[]
  }[]
}

export async function loadErpStoreSnapshot(db: AppDatabase): Promise<ErpStoreSnapshot> {
  const comprasRows = await db.select().from(compras)
  const custosAll = await db.select().from(compraCustosExtras)
  const custosByCompra = new Map<string, { descricao: string; valor: number }[]>()
  for (const c of custosAll) {
    const list = custosByCompra.get(c.compraId) ?? []
    list.push({ descricao: c.descricao, valor: moneyFromDb(c.valor) })
    custosByCompra.set(c.compraId, list)
  }

  const vendaRows = await db.select().from(vendas)
  const itensAll = await db.select().from(vendaItens)
  const alocAll = await db.select().from(vendaItemAlocacoes)
  const vendasMapped = []
  for (const v of vendaRows) {
    const itens = itensAll.filter((i) => i.vendaId === v.id)
    vendasMapped.push({
      id: v.id,
      data: v.data,
      canal: v.canal,
      taxas: v.taxas != null ? moneyFromDb(v.taxas) : undefined,
      valorTotal: moneyFromDb(v.valorTotal),
      status: v.status,
      itens: itens.map((item) => {
        const alocs = alocAll.filter((a) => a.vendaItemId === item.id)
        return {
          produtoId: item.produtoId,
          quantidade: item.quantidade,
          precoUnitario: moneyFromDb(item.precoUnitario),
          cmvTotal:
            item.cmvTotal != null ? moneyFromDb(item.cmvTotal) : undefined,
          alocacoesFifo:
            alocs.length > 0
              ? alocs.map((a) => ({ loteId: a.loteId, quantidade: a.quantidade }))
              : undefined,
        }
      }),
    })
  }

  const importRows = await db.select().from(conciliacaoImportacoes)
  const itensConc = await db.select().from(conciliacaoItens)
  const conciliacoes = importRows.map((imp) => ({
    id: imp.id,
    nomeArquivo: imp.nomeArquivo,
    importadoEm: imp.importadoEm,
    itens: itensConc
      .filter((i) => i.importacaoId === imp.id)
      .map((i) => ({
        id: i.id,
        importacaoId: i.importacaoId,
        dataExtrato: i.dataExtrato,
        valor: moneyFromDb(i.valor),
        descricaoExtrato: i.descricaoExtrato,
        status: i.status,
        movimentoCaixaId: i.movimentoCaixaId ?? undefined,
        motivoIgnorado: i.motivoIgnorado ?? undefined,
      })),
  }))

  const auditRows = await db.select().from(auditoriaEntradas)

  return {
    version: 3,
    contasCompra: (await db.select().from(contasCompra)).map((r) => ({
      id: r.id,
      nome: r.nome,
      emprestimoConsigoMesmo: r.emprestimoConsigoMesmo,
      ativo: r.ativo,
    })),
    canaisVenda: (await db.select().from(canaisVenda)).map((r) => ({
      id: r.id,
      nome: r.nome,
      ativo: r.ativo,
    })),
    cartoes: (await db.select().from(cartoes)).map((r) => ({
      id: r.id,
      titular: r.titular,
      instituicao: r.instituicao,
      tipo: r.tipo,
      diaFechamento: r.diaFechamento,
      diaVencimento: r.diaVencimento,
      status: r.status,
    })),
    produtos: (await db.select().from(produtos)).map((r) => ({
      id: r.id,
      nome: r.nome,
      sku: r.sku ?? undefined,
      link: r.link ?? undefined,
      precoAlvo: r.precoAlvo != null ? moneyFromDb(r.precoAlvo) : undefined,
      ativo: r.ativo,
    })),
    lotesCusto: (await db.select().from(lotesCusto)).map((r) => ({
      id: r.id,
      produtoId: r.produtoId,
      compraId: r.compraId,
      data: r.data,
      quantidade: r.quantidade,
      quantidadeRestante: r.quantidadeRestante,
      custoUnitario: moneyFromDb(r.custoUnitario),
      custoTotal: moneyFromDb(r.custoTotal),
    })),
    compras: comprasRows.map((r) => ({
      id: r.id,
      fornecedor: r.fornecedor,
      data: r.data,
      produtoNome: r.produtoNome,
      produtoId: r.produtoId ?? undefined,
      quantidade: r.quantidade,
      valorUnitario: moneyFromDb(r.valorUnitario),
      lucroInformado:
        r.lucroInformado != null ? moneyFromDb(r.lucroInformado) : undefined,
      localRevenda: r.localRevenda ?? undefined,
      custosExtras: custosByCompra.get(r.id) ?? [],
      total: moneyFromDb(r.total),
      formaPagamento: r.formaPagamento,
      cartaoId: r.cartaoId ?? undefined,
      contaCompraId: r.contaCompraId ?? undefined,
      numeroParcelas: r.numeroParcelas,
      pagamentoPessoal: r.pagamentoPessoal,
      status: r.status,
    })),
    parcelas: (await db.select().from(parcelas)).map((p) => ({
      id: p.id,
      compraId: p.compraId,
      cartaoId: p.cartaoId,
      indice: p.indice,
      totalParcelas: p.totalParcelas,
      valor: moneyFromDb(p.valor),
      competencia: p.competencia,
      status: p.status,
      produtoResumo: p.produtoResumo,
    })),
    faturasPagas: (await db.select().from(faturasPagas)).map((f) => ({
      cartaoId: f.cartaoId,
      competencia: f.competencia,
      dataPagamento: f.dataPagamento,
      valorTotal: moneyFromDb(f.valorTotal),
    })),
    adiantamentos: (await db.select().from(adiantamentos)).map((a) => ({
      id: a.id,
      compraId: a.compraId,
      valor: moneyFromDb(a.valor),
      valorLiquidado: moneyFromDb(a.valorLiquidado),
      status: a.status,
      descricao: a.descricao,
      liquidadoEm: a.liquidadoEm ?? undefined,
    })),
    emprestimosSelf: (await db.select().from(emprestimosSelf)).map((e) => ({
      id: e.id,
      compraId: e.compraId,
      contaCompraId: e.contaCompraId,
      valor: moneyFromDb(e.valor),
      valorDevolvido: moneyFromDb(e.valorDevolvido),
      status: e.status,
      descricao: e.descricao,
      liquidadoEm: e.liquidadoEm ?? undefined,
    })),
    obrigacoes: (await db.select().from(obrigacoes)).map((o) => ({
      id: o.id,
      origem: o.origem,
      referenciaId: o.referenciaId ?? undefined,
      descricao: o.descricao,
      valor: moneyFromDb(o.valor),
      vencimento: o.vencimento,
      status: o.status,
    })),
    recebiveis: (await db.select().from(recebiveis)).map((r) => ({
      id: r.id,
      origem: r.origem,
      referencia: r.referencia ?? undefined,
      valor: moneyFromDb(r.valor),
      dataPrevista: r.dataPrevista,
      dataRecebida: r.dataRecebida ?? undefined,
      status: r.status,
    })),
    reembolsos: (await db.select().from(reembolsos)).map((r) => ({
      id: r.id,
      adiantamentoId: r.adiantamentoId,
      compraId: r.compraId,
      valor: moneyFromDb(r.valor),
      status: r.status,
    })),
    movimentacoesEstoque: (await db.select().from(movimentacoesEstoque)).map(
      (m) => ({
        id: m.id,
        produtoId: m.produtoId,
        tipo: m.tipo,
        quantidade: m.quantidade,
        data: m.data,
        compraId: m.compraId ?? undefined,
        vendaId: m.vendaId ?? undefined,
        observacao: m.observacao ?? undefined,
      }),
    ),
    vendas: vendasMapped,
    despesasOperacionais: (await db.select().from(despesasOperacionais)).map(
      (d) => ({
        id: d.id,
        descricao: d.descricao,
        categoria: d.categoria,
        valor: moneyFromDb(d.valor),
        dataCompetencia: d.dataCompetencia,
        dataPagamento: d.dataPagamento ?? undefined,
        status: d.status,
        observacao: d.observacao ?? undefined,
      }),
    ),
    auditoria: auditRows.map((a) => ({
      id: a.id,
      quando: a.quando.toISOString(),
      entidade: a.entidade,
      entidadeId: a.entidadeId,
      acao: a.acao,
      campos: a.campos,
    })),
    conciliacoes,
  }
}
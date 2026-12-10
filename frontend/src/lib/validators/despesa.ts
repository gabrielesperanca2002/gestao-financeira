import { z } from 'zod'

export const despesaFormSchema = z
  .object({
    descricao: z.string().min(1, 'Descricao obrigatoria'),
    categoria: z.string().min(1, 'Categoria obrigatoria'),
    valor: z.number().positive('Valor deve ser maior que zero'),
    dataCompetencia: z.string().min(1, 'Informe a competencia'),
    status: z.enum(['pendente', 'paga', 'cancelada']),
    dataPagamento: z.string().optional(),
    observacao: z.string().optional(),
  })
  .superRefine((data, ctx) => {
    const texto = `${data.descricao} ${data.observacao ?? ''}`.toLowerCase()
    if (texto.includes('compra id') || texto.includes('lote id')) {
      ctx.addIssue({
        code: 'custom',
        message:
          'Despesa operacional nao pode referenciar compra ou lote (CMV). Registre a compra em Operacao.',
        path: ['descricao'],
      })
    }
    if (data.status === 'paga' && !data.dataPagamento) {
      ctx.addIssue({
        code: 'custom',
        message: 'Informe a data de pagamento para marcar como paga',
        path: ['dataPagamento'],
      })
    }
  })

export type DespesaFormValues = z.infer<typeof despesaFormSchema>
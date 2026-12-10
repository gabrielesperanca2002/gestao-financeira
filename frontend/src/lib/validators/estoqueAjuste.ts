import { z } from 'zod'

export const estoqueAjusteSchema = z
  .object({
    produtoId: z.string().min(1, 'Selecione um produto'),
    tipo: z.enum(['entrada_ajuste', 'saida_ajuste', 'perda']),
    quantidade: z
      .number()
      .int('Quantidade inteira')
      .min(1, 'Minimo 1 unidade'),
    data: z.string().min(1),
    observacao: z.string().optional(),
    saldoAtual: z.number().optional(),
  })
  .superRefine((val, ctx) => {
    if (val.tipo === 'saida_ajuste' || val.tipo === 'perda') {
      const saldo = val.saldoAtual ?? 0
      if (val.quantidade > saldo) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Saldo insuficiente (disponivel: ${saldo})`,
          path: ['quantidade'],
        })
      }
    }
  })

export type EstoqueAjusteFormValues = z.infer<typeof estoqueAjusteSchema>
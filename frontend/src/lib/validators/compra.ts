import { z } from 'zod'

const custoExtraLinhaSchema = z.object({
  descricao: z.string().min(1, 'Informe a descricao'),
  valor: z.number().nonnegative('Valor nao pode ser negativo'),
})

function optionalMoney(value: unknown): number | undefined {
  if (value === '' || value === null || value === undefined) return undefined
  if (typeof value === 'number' && Number.isNaN(value)) return undefined
  const n = typeof value === 'number' ? value : Number(value)
  if (Number.isNaN(n)) return undefined
  return n
}

export const compraFormSchema = z
  .object({
    fornecedor: z.string().min(1, 'Fornecedor e obrigatorio'),
    data: z.string().min(1, 'Informe a data'),
    produto: z.string().min(1, 'Produto e obrigatorio'),
    quantidade: z.number().positive('Quantidade deve ser maior que zero'),
    valorUnitario: z.number().positive('Valor deve ser maior que zero'),
    lucroInformado: z
      .preprocess(
        optionalMoney,
        z.number().nonnegative('Lucro nao pode ser negativo').optional(),
      ),
    localRevenda: z.string().optional(),
    pagamentoPessoal: z.boolean().optional(),
    custosExtras: z.array(custoExtraLinhaSchema),
    formaPagamento: z.enum(['pix', 'cartao', 'boleto', 'conta']),
    cartaoId: z.string().optional(),
    contaCompraId: z.string().optional(),
    numeroParcelas: z
      .number()
      .int('Parcelas inteiras')
      .min(1, 'Minimo 1 parcela')
      .max(24, 'Maximo 24 parcelas'),
  })
  .superRefine((data, ctx) => {
    if (data.formaPagamento === 'cartao' && !data.cartaoId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Selecione um cartao cadastrado',
        path: ['cartaoId'],
      })
    }
    if (data.formaPagamento === 'conta' && !data.contaCompraId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Selecione uma conta de compra',
        path: ['contaCompraId'],
      })
    }
  })

/** Saida do schema (apos preprocess); evita incompatibilidade com zodResolver. */
export type CompraFormValues = z.output<typeof compraFormSchema>

export function compraTotalFromForm(values: CompraFormValues): number {
  const subtotal = values.quantidade * values.valorUnitario
  const extras = values.custosExtras.reduce((acc, linha) => acc + linha.valor, 0)
  return Math.round((subtotal + extras) * 100) / 100
}
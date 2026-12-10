import { z } from 'zod'

export const vendaItemSchema = z.object({
  produtoId: z.string().min(1, 'Selecione um produto'),
  quantidade: z
    .number()
    .int('Quantidade inteira')
    .min(1, 'Minimo 1 unidade'),
  precoUnitario: z.number().min(0, 'Preco invalido'),
})

export const vendaFormSchema = z.object({
  data: z.string().min(1, 'Informe a data'),
  canal: z.string().trim().min(1, 'Informe o canal'),
  taxas: z.number().min(0).optional(),
  itens: z.array(vendaItemSchema).min(1, 'Adicione pelo menos um item'),
})

export type VendaFormValues = z.infer<typeof vendaFormSchema>
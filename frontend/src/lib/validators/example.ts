import { z } from 'zod'

export const exampleAmountSchema = z.object({
  label: z.string().min(1, 'Informe um nome'),
  valor: z.number().positive('Valor deve ser maior que zero'),
})

export type ExampleAmountForm = z.infer<typeof exampleAmountSchema>
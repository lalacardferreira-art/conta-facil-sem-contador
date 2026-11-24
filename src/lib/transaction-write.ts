import { z } from "zod";

export const transactionWriteSchema = z.object({
  type: z.enum(["receita", "despesa"]),
  description: z
    .string()
    .trim()
    .min(1, "Escreva uma descrição curta")
    .max(140, "Use no máximo 140 caracteres"),
  amount: z
    .number({ invalid_type_error: "Informe o valor" })
    .positive("O valor precisa ser maior que zero")
    .max(999_999_999, "Valor muito alto"),
  category: z.string().min(1, "Escolha uma categoria").max(60),
  occurred_on: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Escolha uma data"),
});

export const transactionSaveInputSchema = transactionWriteSchema.extend({
  id: z.string().uuid().optional(),
});

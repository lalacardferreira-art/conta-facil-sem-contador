import { z } from "zod";
import type { TxType } from "./finance";

export const INCOME_CATEGORIES = ["Vendas", "Serviços", "Outras receitas"] as const;
export const EXPENSE_CATEGORIES = [
  "Mercadorias e fornecedores",
  "Aluguel",
  "Salários e pró-labore",
  "Impostos e taxas",
  "Contas (luz, água, internet)",
  "Marketing",
  "Transporte",
  "Material e equipamentos",
  "Tarifas bancárias",
  "Outros",
] as const;

export const categoriesFor = (type: TxType): readonly string[] =>
  type === "receita" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Data inválida")
  .refine((value) => {
    const [year, month, day] = value.split("-").map(Number);
    const date = new Date(Date.UTC(year ?? 0, (month ?? 1) - 1, day ?? 1));
    return (
      date.getUTCFullYear() === year &&
      date.getUTCMonth() === (month ?? 0) - 1 &&
      date.getUTCDate() === day
    );
  }, "Data inválida");

export const smartEntryInputSchema = z.object({
  text: z.string().trim().min(3, "Descreva a entrada ou saída").max(500, "Use até 500 caracteres"),
  today: isoDate,
});

export const transactionSuggestionSchema = z
  .object({
    type: z.enum(["receita", "despesa"]),
    amount: z.number().positive().max(999_999_999).nullable(),
    description: z.string().trim().min(1).max(140),
    category: z.string().trim().min(1).max(60),
    occurred_on: isoDate,
    impact: z.string().trim().min(1).max(400),
  })
  .superRefine((suggestion, ctx) => {
    if (!categoriesFor(suggestion.type).includes(suggestion.category)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["category"],
        message: "Categoria incompatível com o tipo",
      });
    }
  });

export type TransactionSuggestion = z.infer<typeof transactionSuggestionSchema>;

export type SmartEntryResponse =
  { ok: true; suggestion: TransactionSuggestion } | { ok: false; message: string };

export function parseTransactionSuggestion(raw: string): TransactionSuggestion | null {
  try {
    const parsed = transactionSuggestionSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export const transactionSuggestionJsonSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    type: { type: "string", enum: ["receita", "despesa"] },
    amount: {
      anyOf: [{ type: "number", exclusiveMinimum: 0, maximum: 999999999 }, { type: "null" }],
    },
    description: { type: "string", minLength: 1, maxLength: 140 },
    category: {
      type: "string",
      enum: [...INCOME_CATEGORIES, ...EXPENSE_CATEGORIES],
    },
    occurred_on: { type: "string", pattern: "^\\d{4}-\\d{2}-\\d{2}$" },
    impact: { type: "string", minLength: 1, maxLength: 400 },
  },
  required: ["type", "amount", "description", "category", "occurred_on", "impact"],
} as const;

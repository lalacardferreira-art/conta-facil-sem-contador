import { createContext, useContext } from "react";
import type { Transaction, TxType } from "@/lib/finance";
import type { TransactionSuggestion } from "@/lib/smart-entry";

export interface TxDialogApi {
  openNew: (type?: TxType, suggestion?: TransactionSuggestion | null) => void;
  openEdit: (tx: Transaction) => void;
  openSmart: () => void;
}

export const TxDialogContext = createContext<TxDialogApi | null>(null);

export function useTxDialog() {
  const ctx = useContext(TxDialogContext);
  if (!ctx) throw new Error("useTxDialog must be used inside the app shell");
  return ctx;
}

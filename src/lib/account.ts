export const DELETE_ACCOUNT_CONFIRMATION = "EXCLUIR";

export function isRecoveryHash(hash: string): boolean {
  const params = new URLSearchParams(hash.startsWith("#") ? hash.slice(1) : hash);
  return params.get("type") === "recovery";
}

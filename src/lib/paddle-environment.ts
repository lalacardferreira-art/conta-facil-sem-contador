export type PaddleEnv = "sandbox" | "live";

/** Live is the safe fallback when a token is missing or malformed. */
export function environmentFromClientToken(token: string | undefined): PaddleEnv {
  return token?.startsWith("test_") ? "sandbox" : "live";
}

export function getPaddleEnvironment(): PaddleEnv {
  return environmentFromClientToken(import.meta.env["VITE_PAYMENTS_CLIENT_TOKEN"] as
    | string
    | undefined);
}

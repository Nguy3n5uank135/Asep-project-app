export type Result = { ok: boolean; error?: string };

export const fail = (error: string): Result => ({ ok: false, error });
export const done = (): Result => ({ ok: true });

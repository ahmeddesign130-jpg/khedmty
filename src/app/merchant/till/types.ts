/** Shared shapes for the counter sale, kept out of the "use server" module:
    that file may export async functions only. */
export type CounterSaleLine = { productId: string; quantity: number };
export type CounterSaleResult = { ok: boolean; message: string; orderNo?: string };

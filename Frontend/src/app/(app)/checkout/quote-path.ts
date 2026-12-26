export type Order = { plan: "pro" | "business" | null; addOns: string[]; code: string };
export const quotePath = ({ plan, addOns, code }: Order) => `/billing/quote?${new URLSearchParams({ plan: plan ?? "none", addOns: addOns.join(","), code })}`;

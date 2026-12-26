export const rs = (n: number) => `Rs ${n.toLocaleString("en-IN")}`;
export const day = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });

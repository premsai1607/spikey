/** "Acme Logistics" becomes "acme-logistics". Empty when the name cannot be used in a web address. */
export function slugOf(name) {
  const slug = name.toLowerCase().normalize("NFKD").replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "");
  return slug === "compare" ? "" : slug;
}

export function formatTL(price: number | null | undefined): string {
  if (price === null || price === undefined) return "Fiyat bilgisi için sorunuz";
  const n = Number(price);
  if (isNaN(n)) return "Fiyat bilgisi için sorunuz";
  const rounded = Math.round(n);
  const s = rounded.toLocaleString("tr-TR");
  return `${s} TL`;
}

export function storagePublicUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  if (path.startsWith("http") || path.startsWith("/")) return path;
  const base = import.meta.env.VITE_SUPABASE_URL;
  if (!base) return null;
  return `${base}/storage/v1/object/public/product-images/${path}`;
}

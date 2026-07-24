import { useSyncExternalStore } from "react";

export type Lang = "tr" | "en";
let current: Lang = "tr";
const listeners = new Set<() => void>();

if (typeof window !== "undefined") {
  const saved = localStorage.getItem("hanlaronu.lang");
  if (saved === "en" || saved === "tr") current = saved;
}

export function setLang(l: Lang) {
  current = l;
  if (typeof window !== "undefined") localStorage.setItem("hanlaronu.lang", l);
  listeners.forEach((f) => f());
}

export function useLang(): Lang {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => current,
    () => "tr" as Lang,
  );
}

const dict = {
  open: { tr: "Açık", en: "Open" },
  closed: { tr: "Kapalı", en: "Closed" },
  search: { tr: "Ara", en: "Search" },
  searchPlaceholder: { tr: "Menüde ara...", en: "Search menu..." },
  call: { tr: "Ara", en: "Call" },
  location: { tr: "Konum", en: "Location" },
  unavailable: { tr: "Bugün mevcut değil", en: "Not available today" },
  featured: { tr: "En Çok Tercih Edilenler", en: "Most Popular" },
  daily: { tr: "Günün Menüsü", en: "Daily Menu" },
  regional: { tr: "Beypazarı'na Özel", en: "Beypazarı Specials" },
  breakfast: { tr: "Kahvaltı Önerileri", en: "Breakfast Recommendations" },
  ingredients: { tr: "İçindekiler", en: "Ingredients" },
  allergens: { tr: "Alerjenler", en: "Allergens" },
  portion: { tr: "Porsiyon", en: "Portion" },
  close: { tr: "Kapat", en: "Close" },
  vegetarian: { tr: "Vejetaryen", en: "Vegetarian" },
  spicy: { tr: "Acılı", en: "Spicy" },
  popular: { tr: "Çok Tercih Edilen", en: "Popular" },
  new: { tr: "Yeni", en: "New" },
  afiyet: { tr: "Afiyet olsun", en: "Enjoy your meal" },
  hours: { tr: "Çalışma Saatleri", en: "Opening Hours" },
  filterAll: { tr: "Tümü", en: "All" },
  filterAvailable: { tr: "Mevcut", en: "Available" },
  filterFeatured: { tr: "Öne Çıkan", en: "Featured" },
  filterVeg: { tr: "Vejetaryen", en: "Vegetarian" },
  filterSpicy: { tr: "Acılı", en: "Spicy" },
  noResults: { tr: "Ürün bulunamadı", en: "No products found" },
  discover: { tr: "Geleneksel Beypazarı lezzetlerini keşfedin.", en: "Discover traditional Beypazarı flavors." },
  scanQr: { tr: "Menüyü görüntülemek için QR kodu okutun", en: "Scan the QR code to view the menu" },
  addToCart: { tr: "Sepete Ekle", en: "Add to Cart" },
  addedToCart: { tr: "Sepete eklendi", en: "Added to cart" },
  viewCart: { tr: "Sepeti Gör", en: "View Cart" },
  cart: { tr: "Sepet", en: "Cart" },
  cartEmpty: { tr: "Sepet boş", en: "Cart is empty" },
  cartTotal: { tr: "Toplam", en: "Total" },
  itemCount: { tr: "ürün", en: "items" },
  clearCart: { tr: "Sepeti Temizle", en: "Clear Cart" },
  continueMenu: { tr: "Menüye Devam Et", en: "Continue Menu" },
  cartHint: { tr: "Seçtiğiniz ürünleri buradan düzenleyebilirsiniz.", en: "You can adjust your selected items here." },
};

export function useT() {
  const lang = useLang();
  return (key: keyof typeof dict) => dict[key]?.[lang] ?? key;
}

export function pickLang<T>(tr: T | null | undefined, en: T | null | undefined, lang: Lang): T | null {
  if (lang === "en") return (en ?? tr ?? null) as T | null;
  return (tr ?? en ?? null) as T | null;
}

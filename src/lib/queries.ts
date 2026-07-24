import { supabase } from "@/integrations/supabase/client";
import {
  RESTAURANT_ID,
  categories as localCategories,
  dailyMenu as localDailyMenu,
  products as localProducts,
  restaurant as localRestaurant,
  type Category,
  type DailyMenu,
  type Product,
  type Restaurant,
} from "@/data/menu";

export { RESTAURANT_ID };
export {
  localCategories,
  localDailyMenu,
  localProducts,
  localRestaurant,
};
export type { Category, DailyMenu, Product, Restaurant };

const sortedLocalCategories = () => [...localCategories].sort((a, b) => a.sort_order - b.sort_order);

const sortedLocalProducts = () =>
  [...localProducts].sort((a, b) => {
    if (a.category_id === b.category_id) return a.sort_order - b.sort_order;
    return (a.category_id ?? "").localeCompare(b.category_id ?? "", "tr-TR");
  });

const localProductsByName = new Map(localProducts.map((product) => [product.name_tr, product]));

function mergeProductDefaults(product: Product): Product {
  const defaults = localProductsByName.get(product.name_tr);
  if (!defaults) return product;
  return {
    ...product,
    description_tr: product.description_tr ?? defaults.description_tr,
    description_en: product.description_en ?? defaults.description_en,
    image_url: product.image_url ?? defaults.image_url,
  };
}

function hasSupabaseConfig() {
  const viteEnv = import.meta.env;
  const processEnv = typeof process !== "undefined" ? process.env : {};
  return Boolean(
    (viteEnv.VITE_SUPABASE_URL || processEnv.SUPABASE_URL)
      && (viteEnv.VITE_SUPABASE_PUBLISHABLE_KEY || processEnv.SUPABASE_PUBLISHABLE_KEY),
  );
}

async function queryWithFallback<T>(query: () => Promise<T | null | undefined>, fallback: T): Promise<T> {
  if (!hasSupabaseConfig()) return fallback;

  try {
    const data = await query();
    if (Array.isArray(data) && data.length === 0) return fallback;
    return data ?? fallback;
  } catch (error) {
    console.warn("[menu] Supabase verisi okunamadı, yerel menü kullanılıyor.", error);
    return fallback;
  }
}

export async function fetchRestaurant(): Promise<Restaurant> {
  const restaurant = await queryWithFallback(async () => {
    const { data, error } = await supabase
      .from("restaurants")
      .select("*")
      .eq("id", RESTAURANT_ID)
      .maybeSingle();
    if (error) throw error;
    return data as unknown as Restaurant | null;
  }, localRestaurant);
  return { ...restaurant, is_open: localRestaurant.is_open };
}

export async function fetchCategories(): Promise<Category[]> {
  return queryWithFallback(async () => {
    const { data, error } = await supabase
      .from("categories")
      .select("*")
      .eq("restaurant_id", RESTAURANT_ID)
      .order("sort_order");
    if (error) throw error;
    return data as unknown as Category[];
  }, sortedLocalCategories());
}

export async function fetchProducts(): Promise<Product[]> {
  return queryWithFallback(async () => {
    const { data, error } = await supabase
      .from("products")
      .select("*")
      .eq("restaurant_id", RESTAURANT_ID)
      .order("sort_order");
    if (error) throw error;
    return (data as unknown as Product[]).map(mergeProductDefaults);
  }, sortedLocalProducts());
}

export async function fetchDailyMenu(): Promise<DailyMenu | null> {
  if (!hasSupabaseConfig()) return localDailyMenu;

  try {
    const today = new Date().toISOString().slice(0, 10);
    const { data, error } = await supabase
      .from("daily_menus")
      .select("*")
      .eq("restaurant_id", RESTAURANT_ID)
      .eq("menu_date", today)
      .eq("is_active", true)
      .maybeSingle();
    if (error) throw error;
    return (data as unknown as DailyMenu | null) ?? localDailyMenu;
  } catch (error) {
    console.warn("[menu] Günün menüsü Supabase'den okunamadı, yerel veri kullanılıyor.", error);
    return localDailyMenu;
  }
}

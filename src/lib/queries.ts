import { hasSupabaseConfig, supabase } from "@/lib/supabase";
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

type SupabaseCategoryRow = Partial<Category> & {
  name?: string | null;
  slug?: string | null;
};

type SupabaseProductRow = Partial<Product> & {
  name?: string | null;
  description?: string | null;
};

type SupabaseRestaurantSettingsRow = {
  id: string;
  restaurant_name?: string | null;
  subtitle?: string | null;
  phone?: string | null;
  whatsapp?: string | null;
  address?: string | null;
  maps_url?: string | null;
  instagram_url?: string | null;
  opening_hours?: string | null;
  is_open?: boolean | null;
};

const sortedLocalCategories = () => [...localCategories].sort((a, b) => a.sort_order - b.sort_order);

const sortedLocalProducts = () =>
  [...localProducts].sort((a, b) => {
    if (a.category_id === b.category_id) return a.sort_order - b.sort_order;
    return (a.category_id ?? "").localeCompare(b.category_id ?? "", "tr-TR");
  });

const localProductsByName = new Map(localProducts.map((product) => [product.name_tr, product]));
let menuDataWarning: string | null = null;

export function getMenuDataWarning() {
  return menuDataWarning;
}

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

function mapCategory(row: SupabaseCategoryRow): Category {
  return {
    id: row.id ?? "",
    restaurant_id: row.restaurant_id ?? RESTAURANT_ID,
    name: row.name ?? row.name_tr ?? "",
    slug: row.slug ?? undefined,
    name_tr: row.name_tr ?? row.name ?? "",
    name_en: row.name_en ?? null,
    icon: row.icon ?? null,
    sort_order: row.sort_order ?? 0,
    is_active: row.is_active ?? true,
  };
}

function mapProduct(row: SupabaseProductRow): Product {
  return mergeProductDefaults({
    id: row.id ?? "",
    restaurant_id: row.restaurant_id ?? RESTAURANT_ID,
    category_id: row.category_id ?? null,
    name: row.name ?? row.name_tr ?? "",
    name_tr: row.name_tr ?? row.name ?? "",
    name_en: row.name_en ?? null,
    description: row.description ?? row.description_tr ?? null,
    description_tr: row.description_tr ?? row.description ?? null,
    description_en: row.description_en ?? null,
    detailed_description_tr: row.detailed_description_tr ?? null,
    detailed_description_en: row.detailed_description_en ?? null,
    ingredients_tr: row.ingredients_tr ?? null,
    ingredients_en: row.ingredients_en ?? null,
    price: row.price ?? null,
    image_url: row.image_url ?? null,
    is_available: row.is_available ?? true,
    is_featured: row.is_featured ?? false,
    is_popular: row.is_popular ?? false,
    is_new: row.is_new ?? false,
    is_spicy: row.is_spicy ?? false,
    is_vegetarian: row.is_vegetarian ?? false,
    allergens: row.allergens ?? null,
    portion_information: row.portion_information ?? null,
    sort_order: row.sort_order ?? 0,
  });
}

function mapRestaurantSettings(row: SupabaseRestaurantSettingsRow | null): Restaurant | null {
  if (!row) return null;
  return {
    ...localRestaurant,
    id: row.id,
    name: row.restaurant_name ?? localRestaurant.name,
    tagline: row.subtitle ?? localRestaurant.tagline,
    phone: row.phone ?? null,
    whatsapp: row.whatsapp ?? null,
    address: row.address ?? null,
    maps_url: row.maps_url ?? null,
    instagram_url: row.instagram_url ?? null,
    opening_hours: row.opening_hours ?? null,
    is_open: row.is_open ?? true,
  };
}

async function queryWithFallback<T>(query: () => Promise<T | null | undefined>, fallback: T): Promise<T> {
  if (!hasSupabaseConfig()) {
    menuDataWarning = "Supabase bağlantı bilgileri eksik. Yerel menü gösteriliyor.";
    return fallback;
  }

  try {
    const data = await query();
    if (Array.isArray(data) && data.length === 0) return fallback;
    return data ?? fallback;
  } catch (error) {
    menuDataWarning = "Menü bilgileri şu anda Supabase'den okunamadı. Yerel menü gösteriliyor.";
    console.warn("[menu] Supabase verisi okunamadı, yerel menü kullanılıyor.", error);
    return fallback;
  }
}

export async function fetchRestaurant(): Promise<Restaurant> {
  return queryWithFallback(async () => {
    const { data, error } = await supabase
      .from("restaurant_settings")
      .select("*")
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle();
    if (error) throw error;
    return mapRestaurantSettings(data as SupabaseRestaurantSettingsRow | null);
  }, localRestaurant);
}

export async function fetchCategories(options?: { includeInactive?: boolean }): Promise<Category[]> {
  return queryWithFallback(async () => {
    let query = supabase
      .from("categories")
      .select("*")
      .order("sort_order");

    if (!options?.includeInactive) {
      query = query.eq("is_active", true);
    }

    const { data, error } = await query;
    if (error) throw error;
    return (data as SupabaseCategoryRow[]).map(mapCategory);
  }, sortedLocalCategories());
}

export async function fetchProducts(): Promise<Product[]> {
  return queryWithFallback(async () => {
    const { data, error } = await supabase
      .from("products")
      .select("*")
      .order("sort_order");
    if (error) throw error;
    return (data as SupabaseProductRow[]).map(mapProduct);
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

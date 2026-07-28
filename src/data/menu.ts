import { businessSettings } from "@/config/business";

export const RESTAURANT_ID = "00000000-0000-0000-0000-000000000001";

export type Restaurant = {
  id: string;
  name: string;
  tagline: string | null;
  logo_url: string | null;
  phone: string | null;
  whatsapp: string | null;
  address: string | null;
  maps_url: string | null;
  instagram_url: string | null;
  opening_hours: string | null;
  is_open: boolean;
  about_text: string | null;
};

export type Category = {
  id: string;
  restaurant_id: string;
  name?: string;
  slug?: string;
  name_tr: string;
  name_en: string | null;
  icon: string | null;
  sort_order: number;
  is_active: boolean;
};

export type Product = {
  id: string;
  restaurant_id: string;
  category_id: string | null;
  name?: string;
  name_tr: string;
  name_en: string | null;
  description?: string | null;
  description_tr: string | null;
  description_en: string | null;
  detailed_description_tr: string | null;
  detailed_description_en: string | null;
  ingredients_tr: string | null;
  ingredients_en: string | null;
  price: number | null;
  image_url: string | null;
  is_available: boolean;
  is_featured: boolean;
  is_popular: boolean;
  is_new: boolean;
  is_spicy: boolean;
  is_vegetarian: boolean;
  allergens: string | null;
  portion_information: string | null;
  sort_order: number;
};

export type DailyMenu = {
  id: string;
  restaurant_id: string;
  title_tr: string;
  title_en: string | null;
  description_tr: string | null;
  description_en: string | null;
  price: number | null;
  menu_date: string;
  is_active: boolean;
  product_ids: string[] | null;
};

const categoryDescriptions: Record<string, { tr: string; en: string }> = {
  breakfast: { tr: "Güne sıcak ve doyurucu bir başlangıç.", en: "A warm and filling start to the day." },
  soups: { tr: "Geleneksel, sıcak çorba çeşitleri.", en: "Traditional warm soup selections." },
  regional: { tr: "Beypazarı mutfağından yöresel lezzetler.", en: "Regional flavors from Beypazarı cuisine." },
  gozleme: { tr: "El açması gözleme çeşitleri.", en: "Hand-rolled gozleme selections." },
  eggs: { tr: "Tavada hazırlanan kahvaltılık lezzetler.", en: "Breakfast favorites prepared in the pan." },
  desserts: { tr: "Yemeğin ardından tatlı bir kapanış.", en: "A sweet finish after the meal." },
  drinks: { tr: "Sıcak ve soğuk içecek seçenekleri.", en: "Hot and cold drink options." },
  daily: { tr: "Günün öne çıkan lezzetleri.", en: "Today's highlighted flavors." },
};

export const CATEGORY_IDS = {
  breakfast: "10000000-0000-0000-0000-000000000001",
  soups: "10000000-0000-0000-0000-000000000002",
  regional: "10000000-0000-0000-0000-000000000003",
  gozleme: "10000000-0000-0000-0000-000000000004",
  eggs: "10000000-0000-0000-0000-000000000005",
  desserts: "10000000-0000-0000-0000-000000000006",
  drinks: "10000000-0000-0000-0000-000000000007",
  daily: "10000000-0000-0000-0000-000000000008",
} as const;

const categoryDescriptionById: Record<string, { tr: string; en: string }> = {
  [CATEGORY_IDS.breakfast]: categoryDescriptions.breakfast,
  [CATEGORY_IDS.soups]: categoryDescriptions.soups,
  [CATEGORY_IDS.regional]: categoryDescriptions.regional,
  [CATEGORY_IDS.gozleme]: categoryDescriptions.gozleme,
  [CATEGORY_IDS.eggs]: categoryDescriptions.eggs,
  [CATEGORY_IDS.desserts]: categoryDescriptions.desserts,
  [CATEGORY_IDS.drinks]: categoryDescriptions.drinks,
  [CATEGORY_IDS.daily]: categoryDescriptions.daily,
};

const categoryImageById: Record<string, string> = {
  [CATEGORY_IDS.breakfast]: "/menu-images/breakfast-spread.png",
  [CATEGORY_IDS.soups]: "/menu-images/soups.png",
  [CATEGORY_IDS.regional]: "/menu-images/regional-dishes.png",
  [CATEGORY_IDS.gozleme]: "/menu-images/gozleme.png",
  [CATEGORY_IDS.eggs]: "/menu-images/eggs.png",
  [CATEGORY_IDS.desserts]: "/menu-images/desserts.png",
  [CATEGORY_IDS.drinks]: "/menu-images/drinks.png",
};

export const restaurant: Restaurant = {
  id: RESTAURANT_ID,
  name: "HANLARÖNÜ",
  tagline: "Çorba • Kahvaltı • Ev Yemekleri",
  logo_url: null,
  phone: "+90 000 000 00 00",
  whatsapp: "+90 000 000 00 00",
  address: "Beypazarı, Ankara",
  maps_url: null,
  instagram_url: null,
  opening_hours: "7/24",
  is_open: businessSettings.isOpen,
  about_text:
    "Geleneksel Beypazarı lezzetlerini keşfedin. Ev yapımı yemekler, kahvaltı çeşitleri ve yöresel tatlar sizi bekliyor.",
};

export const categories: Category[] = [
  { id: CATEGORY_IDS.breakfast, restaurant_id: RESTAURANT_ID, name_tr: "Kahvaltılar", name_en: "Breakfasts", icon: "Coffee", sort_order: 1, is_active: true },
  { id: CATEGORY_IDS.soups, restaurant_id: RESTAURANT_ID, name_tr: "Çorba Çeşitleri", name_en: "Soups", icon: "Soup", sort_order: 2, is_active: true },
  { id: CATEGORY_IDS.regional, restaurant_id: RESTAURANT_ID, name_tr: "Yöresel Ürünler", name_en: "Regional Dishes", icon: "Utensils", sort_order: 3, is_active: true },
  { id: CATEGORY_IDS.gozleme, restaurant_id: RESTAURANT_ID, name_tr: "Gözlemeler", name_en: "Gozleme", icon: "Wheat", sort_order: 4, is_active: true },
  { id: CATEGORY_IDS.eggs, restaurant_id: RESTAURANT_ID, name_tr: "Menemen ve Sahandalar", name_en: "Menemen & Eggs", icon: "Egg", sort_order: 5, is_active: true },
  { id: CATEGORY_IDS.desserts, restaurant_id: RESTAURANT_ID, name_tr: "Tatlılar", name_en: "Desserts", icon: "Cake", sort_order: 6, is_active: true },
  { id: CATEGORY_IDS.drinks, restaurant_id: RESTAURANT_ID, name_tr: "İçecekler", name_en: "Drinks", icon: "CupSoda", sort_order: 7, is_active: true },
  { id: CATEGORY_IDS.daily, restaurant_id: RESTAURANT_ID, name_tr: "Günün Menüsü", name_en: "Daily Menu", icon: "Star", sort_order: 8, is_active: true },
];

type ProductSeed = {
  category_id: string;
  name_tr: string;
  description_tr?: string;
  description_en?: string;
  image_url?: string;
  price: number | null;
  sort_order: number;
  is_featured?: boolean;
  is_popular?: boolean;
  is_spicy?: boolean;
  is_vegetarian?: boolean;
};

function slugify(value: string) {
  return value
    .toLocaleLowerCase("tr-TR")
    .replaceAll("ı", "i")
    .replaceAll("ğ", "g")
    .replaceAll("ü", "u")
    .replaceAll("ş", "s")
    .replaceAll("ö", "o")
    .replaceAll("ç", "c")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function product(seed: ProductSeed): Product {
  const categoryId =
    seed.category_id in CATEGORY_IDS
      ? CATEGORY_IDS[seed.category_id as keyof typeof CATEGORY_IDS]
      : seed.category_id;
  const description = categoryDescriptionById[categoryId] ?? null;

  return {
    id: `${seed.category_id}-${slugify(seed.name_tr)}`,
    restaurant_id: RESTAURANT_ID,
    category_id: categoryId,
    name_tr: seed.name_tr,
    name_en: null,
    description_tr: seed.description_tr ?? description?.tr ?? null,
    description_en: seed.description_en ?? description?.en ?? null,
    detailed_description_tr: null,
    detailed_description_en: null,
    ingredients_tr: null,
    ingredients_en: null,
    price: seed.price,
    image_url: seed.image_url ?? categoryImageById[categoryId] ?? null,
    is_available: true,
    is_featured: seed.is_featured ?? false,
    is_popular: seed.is_popular ?? false,
    is_new: false,
    is_spicy: seed.is_spicy ?? false,
    is_vegetarian: seed.is_vegetarian ?? false,
    allergens: null,
    portion_information: null,
    sort_order: seed.sort_order,
  };
}

export const products: Product[] = [
  product({
    category_id: "breakfast",
    name_tr: "Kahvaltı Tabağı",
    description_tr: "Beyaz peynir, kaşar peynir, tulum peynir, tereyağ, bal, reçel, domates, salatalık, biber, haşlanmış yumurta, zeytin.",
    description_en: "White cheese, kashar cheese, tulum cheese, butter, honey, jam, tomato, cucumber, pepper, boiled egg, olives.",
    image_url: "/menu-images/breakfast-plate.png",
    price: 300,
    sort_order: 1,
    is_featured: true,
    is_popular: true,
  }),
  product({
    category_id: "breakfast",
    name_tr: "Serpme Kahvaltı (2 Kişilik)",
    description_tr:
      "Sucuklu yumurta - Tereyağ - Kızarmış bazlama - Bal - Kaymak - Tahin - Pekmez - Havuç reçeli - Karadut reçeli - Beyaz peynir - Kaşar peynir - Çörek otlu peynir - Ezme - Beypazarı simidi - Beypazarı kurusu - Siyah ve yeşil zeytin - Söğüş - Yoğurt karma - Ceviz - Kayısı.",
    description_en:
      "Eggs with Turkish sausage - Butter - Toasted bazlama - Honey - Kaymak - Tahini - Grape molasses - Carrot jam - Black mulberry jam - White cheese - Kashar cheese - Cheese with nigella seeds - Ezme - Beypazarı simit - Beypazarı kurusu - Black and green olives - Fresh sliced vegetables - Yogurt mix - Walnuts - Apricots.",
    image_url: "/menu-images/breakfast-spread.png",
    price: 900,
    sort_order: 2,
    is_featured: true,
    is_popular: true,
  }),
  product({
    category_id: "breakfast",
    name_tr: "Beypazarı Yöresel Kahvaltı (2 Kişilik)",
    description_tr:
      "Tarhana çorbası - Yaprak sarma - Soğanlı yumurta - Tereyağlı keşli bazlama - Yoğurt karması - Mumbar içi - Beypazarı simidi - Beypazarı kurusu - Havuç reçeli - Karadut reçeli - Köy tereyağ - Köy peyniri - Kaşar - Bal - Kaymak - Tahin - Acuka - Siyah zeytin - Yeşil zeytin - Söğüş - Ceviz - Kayısı - Pekmez - Çörek otlu peynir - Patates kavurma - Demleme çay.",
    description_en:
      "Tarhana soup - Stuffed vine leaves - Eggs with onion - Bazlama with butter and keş cheese - Yogurt mix - Mumbar içi - Beypazarı simit - Beypazarı kurusu - Carrot jam - Black mulberry jam - Village butter - Village cheese - Kashar - Honey - Kaymak - Tahini - Acuka - Black olives - Green olives - Fresh sliced vegetables - Walnuts - Apricots - Grape molasses - Cheese with nigella seeds - Fried potatoes - Brewed tea.",
    image_url: "/menu-images/regional-breakfast.png",
    price: 1400,
    sort_order: 3,
    is_featured: true,
    is_popular: true,
  }),

  product({ category_id: "soups", name_tr: "Mercimek Çorbası", price: 100, sort_order: 1, is_popular: true, is_vegetarian: true }),
  product({ category_id: "soups", name_tr: "Ezogelin Çorbası", price: 100, sort_order: 2, is_vegetarian: true }),
  product({ category_id: "soups", name_tr: "Tarhana Çorbası", price: 100, sort_order: 3, is_vegetarian: true }),
  product({ category_id: "soups", name_tr: "Kelle Paça", price: 200, sort_order: 4 }),
  product({ category_id: "soups", name_tr: "Ayak Paça", price: 200, sort_order: 5 }),
  product({ category_id: "soups", name_tr: "İşkembe Çorbası", price: 200, sort_order: 6 }),
  product({ category_id: "soups", name_tr: "Atom Çorbası", price: 300, sort_order: 7, is_spicy: true }),

  product({ category_id: "regional", name_tr: "Beypazarı Güveci", price: 400, sort_order: 1, is_featured: true, is_popular: true }),
  product({ category_id: "regional", name_tr: "Yaprak Sarma", price: 350, sort_order: 2, is_vegetarian: true }),
  product({ category_id: "regional", name_tr: "Cimcik", price: 200, sort_order: 3, is_vegetarian: true }),
  product({ category_id: "regional", name_tr: "Mumbar İçi", price: 320, sort_order: 4 }),
  product({ category_id: "regional", name_tr: "Et Sac Kavurma", price: 450, sort_order: 5, is_featured: true }),
  product({ category_id: "regional", name_tr: "Tavuk Sac Kavurma", price: 250, sort_order: 6 }),
  product({ category_id: "regional", name_tr: "Köfte", price: 280, sort_order: 7, is_popular: true }),
  product({ category_id: "regional", name_tr: "Edirne Ciğeri", price: 350, sort_order: 8 }),
  product({ category_id: "regional", name_tr: "Kuru Fasulye", price: 150, sort_order: 9, is_popular: true, is_vegetarian: true }),
  product({ category_id: "regional", name_tr: "Pilav", price: 150, sort_order: 10, is_vegetarian: true }),
  product({ category_id: "regional", name_tr: "Alabalık", price: 350, sort_order: 11 }),

  product({ category_id: "gozleme", name_tr: "Sade Gözleme", price: 50, sort_order: 1, is_vegetarian: true }),
  product({ category_id: "gozleme", name_tr: "Peynirli Gözleme", price: 100, sort_order: 2, is_popular: true, is_vegetarian: true }),
  product({ category_id: "gozleme", name_tr: "Patatesli Gözleme", price: 100, sort_order: 3, is_vegetarian: true }),
  product({ category_id: "gozleme", name_tr: "Ispanaklı Gözleme", price: 100, sort_order: 4, is_vegetarian: true }),
  product({ category_id: "gozleme", name_tr: "Patlıcanlı Gözleme", price: 100, sort_order: 5, is_vegetarian: true }),
  product({ category_id: "gozleme", name_tr: "Kaşarlı Gözleme", price: 150, sort_order: 6, is_vegetarian: true }),
  product({ category_id: "gozleme", name_tr: "Kıymalı Gözleme", price: 150, sort_order: 7, is_popular: true }),
  product({ category_id: "gozleme", name_tr: "Karışık Gözleme", price: 180, sort_order: 8 }),

  product({ category_id: "eggs", name_tr: "Sade Omlet", price: 100, sort_order: 1, is_vegetarian: true }),
  product({ category_id: "eggs", name_tr: "Kaşarlı Omlet", price: 160, sort_order: 2, is_vegetarian: true }),
  product({ category_id: "eggs", name_tr: "Peynirli Omlet", price: 160, sort_order: 3, is_vegetarian: true }),
  product({ category_id: "eggs", name_tr: "Sahanda Yumurta", price: 100, sort_order: 4, is_vegetarian: true }),
  product({ category_id: "eggs", name_tr: "Sucuklu Yumurta", price: 180, sort_order: 5, is_popular: true }),
  product({ category_id: "eggs", name_tr: "Kaşarlı Yumurta", price: 180, sort_order: 6, is_vegetarian: true }),
  product({ category_id: "eggs", name_tr: "Menemen", price: 150, sort_order: 7, is_popular: true, is_vegetarian: true }),
  product({ category_id: "eggs", name_tr: "Sucuklu Menemen", price: 200, sort_order: 8, is_popular: true }),
  product({ category_id: "eggs", name_tr: "Kaşarlı Menemen", price: 200, sort_order: 9, is_vegetarian: true }),

  product({ category_id: "desserts", name_tr: "Ev Baklavası", price: 220, sort_order: 1, is_featured: true, is_popular: true, is_vegetarian: true }),
  product({ category_id: "desserts", name_tr: "Höşmerim", price: 250, sort_order: 2, is_featured: true, is_vegetarian: true }),
  product({ category_id: "desserts", name_tr: "Künefe", price: null, sort_order: 3, is_vegetarian: true }),

  product({ category_id: "drinks", name_tr: "Çay", price: 30, sort_order: 1, is_popular: true, is_vegetarian: true }),
  product({ category_id: "drinks", name_tr: "Kahve", price: 100, sort_order: 2, is_vegetarian: true }),
  product({ category_id: "drinks", name_tr: "Filtre Kahve", price: 150, sort_order: 3, is_vegetarian: true }),
  product({ category_id: "drinks", name_tr: "Nescafe", price: 100, sort_order: 4, is_vegetarian: true }),
  product({ category_id: "drinks", name_tr: "Ayran", price: 50, sort_order: 5, is_popular: true, is_vegetarian: true }),
  product({ category_id: "drinks", name_tr: "Limonata", price: 100, sort_order: 6, is_vegetarian: true }),
  product({ category_id: "drinks", name_tr: "Meyve Suyu", price: 80, sort_order: 7, is_vegetarian: true }),
  product({ category_id: "drinks", name_tr: "Soda", price: 20, sort_order: 8, is_vegetarian: true }),
  product({ category_id: "drinks", name_tr: "Su", price: 20, sort_order: 9, is_vegetarian: true }),
];

export const dailyMenu: DailyMenu | null = null;

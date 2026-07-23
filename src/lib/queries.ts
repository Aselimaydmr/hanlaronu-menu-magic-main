import {
  RESTAURANT_ID,
  categories,
  dailyMenu,
  products,
  restaurant,
  type Category,
  type DailyMenu,
  type Product,
  type Restaurant,
} from "@/data/menu";

export { RESTAURANT_ID };
export type { Category, DailyMenu, Product, Restaurant };

export async function fetchRestaurant(): Promise<Restaurant> {
  return restaurant;
}

export async function fetchCategories(): Promise<Category[]> {
  return [...categories].sort((a, b) => a.sort_order - b.sort_order);
}

export async function fetchProducts(): Promise<Product[]> {
  return [...products].sort((a, b) => {
    if (a.category_id === b.category_id) return a.sort_order - b.sort_order;
    return (a.category_id ?? "").localeCompare(b.category_id ?? "", "tr-TR");
  });
}

export async function fetchDailyMenu(): Promise<DailyMenu | null> {
  return dailyMenu;
}

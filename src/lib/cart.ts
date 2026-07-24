import { useSyncExternalStore } from "react";

export type Cart = Record<string, number>;

const CART_KEY = "hanlaronu.cart";
const listeners = new Set<() => void>();

function readCart(): Cart {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(CART_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Cart;
    return Object.fromEntries(
      Object.entries(parsed)
        .map(([id, quantity]) => [id, Number(quantity)])
        .filter(([id, quantity]) => id && Number.isFinite(quantity) && quantity > 0),
    );
  } catch {
    return {};
  }
}

let currentCart: Cart = readCart();

function writeCart(next: Cart) {
  currentCart = next;
  if (typeof window !== "undefined") {
    if (Object.keys(next).length) {
      window.localStorage.setItem(CART_KEY, JSON.stringify(next));
    } else {
      window.localStorage.removeItem(CART_KEY);
    }
  }
  listeners.forEach((listener) => listener());
}

function updateCart(updater: (cart: Cart) => Cart) {
  writeCart(updater(currentCart));
}

if (typeof window !== "undefined") {
  window.addEventListener("storage", (event) => {
    if (event.key !== CART_KEY) return;
    currentCart = readCart();
    listeners.forEach((listener) => listener());
  });
}

export function useCart(): Cart {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => currentCart,
    () => ({}),
  );
}

export function addToCart(productId: string, quantity = 1) {
  updateCart((cart) => ({ ...cart, [productId]: (cart[productId] ?? 0) + quantity }));
}

export function changeCartQuantity(productId: string, delta: number) {
  updateCart((cart) => {
    const nextQuantity = (cart[productId] ?? 0) + delta;
    if (nextQuantity <= 0) {
      const { [productId]: _removed, ...rest } = cart;
      return rest;
    }
    return { ...cart, [productId]: nextQuantity };
  });
}

export function setCartQuantity(productId: string, quantity: number) {
  updateCart((cart) => {
    if (quantity <= 0) {
      const { [productId]: _removed, ...rest } = cart;
      return rest;
    }
    return { ...cart, [productId]: quantity };
  });
}

export function clearCart() {
  writeCart({});
}

import { useSyncExternalStore } from "react";

export type Cart = Record<string, number>;

const CART_KEY = "hanlaronu.cart";
const EMPTY_CART_SNAPSHOT: Cart = {};
const listeners = new Set<() => void>();

function normalizeCart(cart: Cart): Cart {
  const entries = Object.entries(cart)
    .map(([id, quantity]) => [id, Number(quantity)] as const)
    .filter(([id, quantity]) => id && Number.isFinite(quantity) && quantity > 0);

  return entries.length ? Object.fromEntries(entries) : EMPTY_CART_SNAPSHOT;
}

function areCartsEqual(a: Cart, b: Cart) {
  const aEntries = Object.entries(a);
  const bEntries = Object.entries(b);
  if (aEntries.length !== bEntries.length) return false;
  return aEntries.every(([id, quantity]) => b[id] === quantity);
}

function readCart(): Cart {
  if (typeof window === "undefined") return EMPTY_CART_SNAPSHOT;
  try {
    const raw = window.localStorage.getItem(CART_KEY);
    if (!raw) return EMPTY_CART_SNAPSHOT;
    const parsed = JSON.parse(raw) as Cart;
    return normalizeCart(parsed);
  } catch {
    return EMPTY_CART_SNAPSHOT;
  }
}

let currentCart: Cart = readCart();

function writeCart(next: Cart) {
  const normalizedNext = normalizeCart(next);
  if (areCartsEqual(currentCart, normalizedNext)) return;

  currentCart = normalizedNext;
  if (typeof window !== "undefined") {
    if (Object.keys(normalizedNext).length) {
      window.localStorage.setItem(CART_KEY, JSON.stringify(normalizedNext));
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
    const next = readCart();
    if (areCartsEqual(currentCart, next)) return;
    currentCart = next;
    listeners.forEach((listener) => listener());
  });
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot() {
  return currentCart;
}

function getServerSnapshot() {
  return EMPTY_CART_SNAPSHOT;
}

export function useCart(): Cart {
  return useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot,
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
  writeCart(EMPTY_CART_SNAPSHOT);
}

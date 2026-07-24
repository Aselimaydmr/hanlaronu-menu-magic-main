import { useEffect } from "react";
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Minus, Plus, ShoppingCart, Star, Trash2 } from "lucide-react";

import { changeCartQuantity, clearCart, useCart } from "@/lib/cart";
import { fetchProducts, localProducts, type Product } from "@/lib/queries";
import { formatTL, storagePublicUrl } from "@/lib/format";
import { pickLang, useLang, useT } from "@/lib/i18n";
import { menuQueryOptions } from "@/lib/query-options";

export const Route = createFileRoute("/cart")({
  head: () => ({
    meta: [
      { title: "Sepet - HANLARÖNÜ" },
      { name: "description", content: "HANLARÖNÜ dijital menü sepeti." },
    ],
  }),
  component: CartPage,
});

function CartPage() {
  const { data: products = localProducts } = useQuery({
    queryKey: ["products"],
    queryFn: fetchProducts,
    initialData: localProducts,
    ...menuQueryOptions,
  });

  const cart = useCart();
  const lang = useLang();
  const t = useT();
  const navigate = useNavigate();
  const productsById = new Map(products.map((product) => [product.id, product]));
  const lines = Object.entries(cart)
    .map(([id, quantity]) => {
      const product = productsById.get(id);
      return product ? { product, quantity } : null;
    })
    .filter((line): line is { product: Product; quantity: number } => Boolean(line));
  const itemCount = lines.reduce((sum, line) => sum + line.quantity, 0);
  const total = lines.reduce((sum, line) => sum + (line.product.price ?? 0) * line.quantity, 0);

  useEffect(() => {
    if (itemCount === 0) navigate({ to: "/menu", replace: true });
  }, [itemCount, navigate]);

  return (
    <div className="min-h-screen overflow-x-hidden pb-10">
      <header className="border-b border-border/60">
        <div className="mx-auto max-w-3xl px-4 py-5 sm:px-5">
          <Link to="/menu" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
            <ArrowLeft size={16} /> {t("continueMenu")}
          </Link>
          <div className="mt-5 flex items-start justify-between gap-4">
            <div>
              <div className="text-xs uppercase tracking-[0.3em] text-muted-foreground">HANLARÖNÜ</div>
              <h1 className="mt-1 font-display text-3xl gold-text">{t("cart")}</h1>
              <p className="mt-1 text-sm text-muted-foreground">{t("cartHint")}</p>
            </div>
            <div className="grid h-12 w-12 shrink-0 place-items-center rounded-full border border-primary/40 bg-primary/10">
              <ShoppingCart size={22} className="gold-text" />
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-6 sm:px-5">
        {lines.length === 0 ? (
          <div className="card-elevated p-8 text-center">
            <div className="mx-auto grid h-14 w-14 place-items-center rounded-full border border-border bg-surface">
              <ShoppingCart size={24} className="text-muted-foreground" />
            </div>
            <h2 className="mt-4 font-display text-2xl gold-text">{t("cartEmpty")}</h2>
            <div className="mt-6">
              <Link to="/menu" className="btn-gold inline-flex items-center justify-center">
                {t("continueMenu")}
              </Link>
            </div>
          </div>
        ) : (
          <>
            <div className="grid gap-3">
              {lines.map(({ product, quantity }) => (
                <div key={product.id} className="card-elevated flex min-w-0 overflow-hidden">
                  <CartImage product={product} />
                  <div className="min-w-0 flex-1 p-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h2 className="break-words text-sm font-semibold">{pickLang(product.name_tr, product.name_en, lang)}</h2>
                        <p className="mt-1 text-xs text-muted-foreground">{formatTL(product.price)}</p>
                      </div>
                      <div className="shrink-0 text-sm font-semibold gold-text">{formatTL((product.price ?? 0) * quantity)}</div>
                    </div>
                    <div className="mt-3 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => changeCartQuantity(product.id, -1)}
                          className="grid h-9 w-9 place-items-center rounded-full border border-border hover:border-primary/60"
                          aria-label="Azalt"
                        >
                          <Minus size={15} />
                        </button>
                        <span className="w-6 text-center text-sm font-semibold">{quantity}</span>
                        <button
                          type="button"
                          onClick={() => changeCartQuantity(product.id, 1)}
                          className="grid h-9 w-9 place-items-center rounded-full border border-border hover:border-primary/60"
                          aria-label="Artır"
                        >
                          <Plus size={15} />
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => changeCartQuantity(product.id, -quantity)}
                        className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-2 text-xs text-muted-foreground hover:border-primary/60 hover:text-foreground"
                      >
                        <Trash2 size={14} /> Kaldır
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="card-elevated sticky bottom-4 mt-6 p-4">
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm text-muted-foreground">{itemCount} {t("itemCount")}</span>
                <span className="text-sm text-muted-foreground">{t("cartTotal")}</span>
              </div>
              <div className="mt-1 text-right text-2xl font-semibold gold-text">{formatTL(total)}</div>
              <div className="mt-4 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={clearCart}
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-border px-3 py-2.5 text-sm font-semibold text-muted-foreground hover:border-primary/60 hover:text-foreground"
                >
                  <Trash2 size={16} /> {t("clearCart")}
                </button>
                <Link to="/menu" className="btn-gold inline-flex items-center justify-center">
                  {t("continueMenu")}
                </Link>
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  );
}

function CartImage({ product }: { product: Product }) {
  const url = storagePublicUrl(product.image_url);
  if (!url) {
    return (
      <div className="grid h-28 w-28 shrink-0 place-items-center bg-gradient-to-br from-[#2b271f] to-[#1a1815]">
        <Star size={20} className="gold-text opacity-40" />
      </div>
    );
  }
  return <img loading="lazy" src={url} alt={product.name_tr} className="h-28 w-28 shrink-0 object-cover" />;
}

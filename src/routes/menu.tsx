import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Search, Phone, MapPin, X, Instagram, MessageCircle, Star,
  Leaf, Flame, ChevronRight, Clock, ShoppingCart, Plus, Minus, Trash2,
} from "lucide-react";
import {
  fetchCategories, fetchProducts, fetchRestaurant, fetchDailyMenu,
  localCategories, localDailyMenu, localProducts, localRestaurant,
  type Product, type Category,
} from "@/lib/queries";
import { formatTL, storagePublicUrl } from "@/lib/format";
import { useT, useLang, setLang, pickLang } from "@/lib/i18n";
import { menuQueryOptions } from "@/lib/query-options";

export const Route = createFileRoute("/menu")({
  head: () => ({
    meta: [
      { title: "Menü - HANLARÖNÜ | Beypazarı Ev Yemekleri" },
      { name: "description", content: "HANLARÖNÜ dijital menüsü. Kahvaltı, çorba, gözleme, yöresel yemekler, tatlılar ve içecekler." },
      { property: "og:title", content: "HANLARÖNÜ Menüsü" },
      { property: "og:description", content: "Geleneksel Beypazarı lezzetleri." },
    ],
  }),
  component: MenuPage,
});

type ProductFilter = "all" | "veg" | "spicy" | "featured" | "available";
type Cart = Record<string, number>;

function MenuPage() {
  const { data: restaurant = localRestaurant } = useQuery({
    queryKey: ["restaurant"],
    queryFn: fetchRestaurant,
    initialData: localRestaurant,
    ...menuQueryOptions,
  });
  const { data: categories = localCategories } = useQuery({
    queryKey: ["categories"],
    queryFn: fetchCategories,
    initialData: localCategories,
    ...menuQueryOptions,
  });
  const { data: products = localProducts } = useQuery({
    queryKey: ["products"],
    queryFn: fetchProducts,
    initialData: localProducts,
    ...menuQueryOptions,
  });
  const { data: dailyMenu } = useQuery({
    queryKey: ["dailyMenu"],
    queryFn: fetchDailyMenu,
    initialData: localDailyMenu,
    ...menuQueryOptions,
  });

  const lang = useLang();
  const t = useT();
  const [search, setSearch] = useState("");
  const [showSearch, setShowSearch] = useState(false);
  const [filter, setFilter] = useState<ProductFilter>("all");
  const [selected, setSelected] = useState<Product | null>(null);
  const [activeCat, setActiveCat] = useState<string | null>(null);
  const [cart, setCart] = useState<Cart>({});
  const [showCart, setShowCart] = useState(false);
  const sectionRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const activeCategories = useMemo(() => categories.filter((c) => c.is_active), [categories]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLocaleLowerCase("tr-TR");
    return products.filter((p) => {
      if (q) {
        const hay = [
          p.name_tr,
          p.name_en,
          p.description_tr,
          p.description_en,
          p.detailed_description_tr,
          p.ingredients_tr,
        ].filter(Boolean).join(" ").toLocaleLowerCase("tr-TR");
        if (!hay.includes(q)) return false;
      }
      if (filter === "veg" && !p.is_vegetarian) return false;
      if (filter === "spicy" && !p.is_spicy) return false;
      if (filter === "featured" && !p.is_featured && !p.is_popular) return false;
      if (filter === "available" && !p.is_available) return false;
      return true;
    });
  }, [products, search, filter]);

  const productsByCat = useMemo(() => {
    const m = new Map<string, Product[]>();
    for (const c of activeCategories) m.set(c.id, []);
    for (const p of filteredProducts) {
      if (p.category_id && m.has(p.category_id)) {
        m.get(p.category_id)!.push(p);
      }
    }
    for (const items of m.values()) {
      items.sort((a, b) => a.sort_order - b.sort_order);
    }
    return m;
  }, [filteredProducts, activeCategories]);

  const visibleCategories = useMemo(
    () => activeCategories.filter((cat) => (productsByCat.get(cat.id)?.length ?? 0) > 0),
    [activeCategories, productsByCat],
  );

  const featured = useMemo(
    () => filteredProducts.filter((p) => p.is_featured || p.is_popular).slice(0, 6),
    [filteredProducts],
  );

  const hasProducts = filteredProducts.length > 0;
  const productsById = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);
  const cartLines = useMemo(
    () => Object.entries(cart)
      .map(([id, quantity]) => {
        const product = productsById.get(id);
        return product ? { product, quantity } : null;
      })
      .filter((line): line is { product: Product; quantity: number } => Boolean(line)),
    [cart, productsById],
  );
  const cartItemCount = cartLines.reduce((sum, line) => sum + line.quantity, 0);
  const cartTotal = cartLines.reduce((sum, line) => sum + (line.product.price ?? 0) * line.quantity, 0);

  const changeCartQuantity = (product: Product, delta: number) => {
    if (!product.is_available) return;
    setCart((current) => {
      const nextQuantity = (current[product.id] ?? 0) + delta;
      if (nextQuantity <= 0) {
        const { [product.id]: _removed, ...rest } = current;
        return rest;
      }
      return { ...current, [product.id]: nextQuantity };
    });
    if (delta > 0) setShowCart(true);
  };

  useEffect(() => {
    if (activeCat && visibleCategories.some((c) => c.id === activeCat)) return;
    setActiveCat(visibleCategories[0]?.id ?? null);
  }, [activeCat, visibleCategories]);

  useEffect(() => {
    if (!visibleCategories.length) return;
    const obs = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) setActiveCat(e.target.id.replace("cat-", ""));
        }
      },
      { rootMargin: "-40% 0px -55% 0px" },
    );
    visibleCategories.forEach((c) => {
      const el = sectionRefs.current[c.id];
      if (el) obs.observe(el);
    });
    return () => obs.disconnect();
  }, [visibleCategories]);

  const scrollToCat = (id: string) => {
    const el = sectionRefs.current[id];
    if (!el) return;
    setActiveCat(id);
    const y = el.getBoundingClientRect().top + window.scrollY - 130;
    window.scrollTo({ top: y, behavior: "smooth" });
  };

  return (
    <div className="min-h-screen overflow-x-hidden pb-20">
      <header className="animate-fade-up relative overflow-hidden">
        <div
          className="absolute inset-0 -z-10 opacity-40 pointer-events-none"
          style={{ backgroundImage: "radial-gradient(circle at 20% 10%, rgba(212,164,65,0.18), transparent 40%)" }}
        />
        <div className="mx-auto max-w-3xl px-4 pt-8 pb-6 sm:px-5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="text-xs uppercase tracking-[0.3em] text-muted-foreground">Beypazarı</div>
              <h1 className="mt-1 text-3xl font-bold gold-text sm:text-4xl">{restaurant?.name ?? "HANLARÖNÜ"}</h1>
              <p className="mt-1 text-sm text-muted-foreground italic">{restaurant?.tagline}</p>
              <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-medium ${restaurant?.is_open ? "bg-emerald-500/15 text-emerald-300" : "bg-red-500/15 text-red-300"}`}>
                  <span className={`h-1.5 w-1.5 rounded-full ${restaurant?.is_open ? "bg-emerald-400" : "bg-red-400"}`} />
                  {restaurant?.is_open ? t("open") : t("closed")}
                </span>
                {restaurant?.opening_hours && (
                  <span className="inline-flex items-center gap-1 text-muted-foreground">
                    <Clock size={12} /> {restaurant.opening_hours}
                  </span>
                )}
              </div>
            </div>
            <div className="flex shrink-0 flex-col items-end gap-2">
              <div className="flex gap-1 rounded-full border border-border p-1 text-xs">
                <button onClick={() => setLang("tr")} className={`rounded-full px-2 py-1 ${lang === "tr" ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}>TR</button>
                <button onClick={() => setLang("en")} className={`rounded-full px-2 py-1 ${lang === "en" ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}>EN</button>
              </div>
              <button onClick={() => setShowSearch((v) => !v)} aria-label={t("search")} className="rounded-full border border-border p-2 hover:border-primary/60">
                <Search size={16} />
              </button>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {restaurant?.phone && (
              <a href={`tel:${restaurant.phone}`} className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-1.5 text-sm hover:border-primary/60">
                <Phone size={14} className="gold-text" /> {t("call")}
              </a>
            )}
            {restaurant?.maps_url && (
              <a href={restaurant.maps_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-1.5 text-sm hover:border-primary/60">
                <MapPin size={14} className="gold-text" /> {t("location")}
              </a>
            )}
            {restaurant?.whatsapp && (
              <a href={`https://wa.me/${restaurant.whatsapp.replace(/[^0-9]/g, "")}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-1.5 text-sm hover:border-primary/60">
                <MessageCircle size={14} className="gold-text" /> WhatsApp
              </a>
            )}
          </div>

          {showSearch && (
            <div className="mt-4">
              <input
                autoFocus
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t("searchPlaceholder")}
                className="w-full rounded-xl border border-border bg-card px-4 py-3 text-sm outline-none focus:border-primary"
              />
            </div>
          )}
        </div>
        <div className="gold-divider mx-4 sm:mx-5" />
      </header>

      <div className="sticky top-0 z-30 border-b border-border/60 bg-background/85 backdrop-blur-md">
        <div className="mx-auto max-w-3xl">
          <div className="no-scrollbar flex gap-2 overflow-x-auto px-4 py-3 sm:px-5">
            {visibleCategories.map((c) => (
              <button
                key={c.id}
                type="button"
                aria-pressed={activeCat === c.id}
                onClick={() => scrollToCat(c.id)}
                className={`shrink-0 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-xs font-medium transition-all ${activeCat === c.id ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground hover:border-primary/50"}`}
              >
                {pickLang(c.name_tr, c.name_en, lang)}
              </button>
            ))}
          </div>
        </div>
      </div>

      <main className="mx-auto max-w-3xl px-4 sm:px-5">
        <div className="mt-4 flex flex-wrap gap-2">
          {([
            ["all", t("filterAll")],
            ["available", t("filterAvailable")],
            ["featured", t("filterFeatured")],
            ["veg", t("filterVeg")],
            ["spicy", t("filterSpicy")],
          ] as const).map(([key, label]) => (
            <button
              key={key}
              type="button"
              aria-pressed={filter === key}
              onClick={() => setFilter(key)}
              className={`rounded-full border px-3 py-1 text-xs ${filter === key ? "border-primary text-primary" : "border-border text-muted-foreground"}`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="card-elevated relative mt-6 overflow-hidden p-5">
          <div
            className="absolute inset-0 opacity-30 pointer-events-none"
            style={{ backgroundImage: "repeating-linear-gradient(-45deg, transparent 0 8px, rgba(212,164,65,0.05) 8px 9px)" }}
          />
          <div className="relative">
            <div className="text-[10px] uppercase tracking-widest gold-text">Hoş geldiniz</div>
            <p className="mt-1 font-display text-xl leading-snug">{t("discover")}</p>
          </div>
        </div>

        {dailyMenu && (
          <Section title={t("daily")}>
            <div className="card-elevated p-5">
              <h3 className="font-display text-2xl gold-text">{pickLang(dailyMenu.title_tr, dailyMenu.title_en, lang)}</h3>
              {dailyMenu.description_tr && (
                <p className="mt-2 text-sm text-muted-foreground">{pickLang(dailyMenu.description_tr, dailyMenu.description_en, lang)}</p>
              )}
              <div className="mt-3 text-2xl font-semibold">{formatTL(dailyMenu.price)}</div>
            </div>
          </Section>
        )}

        {featured.length > 0 && (
          <Section title={t("featured")}>
            <div className="-mx-4 no-scrollbar flex gap-3 overflow-x-auto px-4 sm:-mx-5 sm:px-5">
              {featured.map((p) => (
                <button key={p.id} onClick={() => setSelected(p)} className="w-44 shrink-0 text-left">
                  <div className="card-elevated overflow-hidden">
                    <ProductImage p={p} className="h-28 w-full" />
                    <div className="p-3">
                      <div className="line-clamp-1 text-sm font-medium">{pickLang(p.name_tr, p.name_en, lang)}</div>
                      <div className="mt-1 text-sm font-semibold gold-text">{formatTL(p.price)}</div>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </Section>
        )}

        {!hasProducts && (
          <div className="mt-8 rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
            {t("noResults")}
          </div>
        )}

        {visibleCategories.map((cat) => {
          const items = productsByCat.get(cat.id) ?? [];
          return (
            <div key={cat.id} id={`cat-${cat.id}`} ref={(el) => { sectionRefs.current[cat.id] = el; }} className="scroll-mt-32">
              <Section title={pickLang(cat.name_tr, cat.name_en, lang) ?? ""}>
                <div className="grid gap-3 sm:grid-cols-2">
                  {items.map((p) => (
                    <ProductCard
                      key={p.id}
                      p={p}
                      onOpen={() => setSelected(p)}
                      onAdd={() => changeCartQuantity(p, 1)}
                      cat={cat}
                    />
                  ))}
                </div>
              </Section>
            </div>
          );
        })}

        <footer className="mt-14 pt-8">
          <div className="gold-divider mb-6" />
          <div className="text-center">
            <div className="font-display text-2xl gold-text">{restaurant?.name}</div>
            <p className="mt-1 text-xs text-muted-foreground italic">{restaurant?.tagline}</p>
          </div>
          <div className="mt-6 grid gap-2 text-center text-sm text-muted-foreground">
            {restaurant?.address && <div className="flex items-center justify-center gap-2"><MapPin size={14} /> <span>{restaurant.address}</span></div>}
            {restaurant?.phone && <div className="flex items-center justify-center gap-2"><Phone size={14} /> <span>{restaurant.phone}</span></div>}
            {restaurant?.opening_hours && <div className="flex items-center justify-center gap-2"><Clock size={14} /> <span>{restaurant.opening_hours}</span></div>}
          </div>
          <div className="mt-4 flex justify-center gap-3">
            {restaurant?.instagram_url && (
              <a href={restaurant.instagram_url} target="_blank" rel="noreferrer" className="rounded-full border border-border p-2 hover:border-primary/60"><Instagram size={16} /></a>
            )}
            {restaurant?.whatsapp && (
              <a href={`https://wa.me/${restaurant.whatsapp.replace(/[^0-9]/g, "")}`} target="_blank" rel="noreferrer" className="rounded-full border border-border p-2 hover:border-primary/60"><MessageCircle size={16} /></a>
            )}
            {restaurant?.maps_url && (
              <a href={restaurant.maps_url} target="_blank" rel="noreferrer" className="rounded-full border border-border p-2 hover:border-primary/60"><MapPin size={16} /></a>
            )}
          </div>
          <p className="mt-8 text-center text-sm font-display gold-text">{t("afiyet")}</p>
          <div className="mt-6 text-center">
            <a href="/admin" className="text-[10px] uppercase tracking-widest text-muted-foreground/50 hover:text-muted-foreground">Yönetim</a>
          </div>
        </footer>
      </main>

      {cartItemCount > 0 && (
        <CartPanel
          lines={cartLines}
          itemCount={cartItemCount}
          total={cartTotal}
          isOpen={showCart}
          onToggle={() => setShowCart((value) => !value)}
          onChangeQuantity={changeCartQuantity}
          onClear={() => {
            setCart({});
            setShowCart(false);
          }}
        />
      )}

      {selected && (
        <ProductModal
          product={selected}
          onClose={() => setSelected(null)}
          onAdd={() => changeCartQuantity(selected, 1)}
        />
      )}
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-8">
      <div className="mb-3 flex items-center gap-3">
        <h2 className="font-display text-xl gold-text">{title}</h2>
        <div className="gold-divider flex-1" />
      </div>
      {children}
    </section>
  );
}

function ProductCard({ p, onOpen, onAdd, cat }: { p: Product; onOpen: () => void; onAdd: () => void; cat: Category }) {
  const lang = useLang();
  const t = useT();
  const description = pickLang(p.description_tr, p.description_en, lang) ?? pickLang(cat.name_tr, cat.name_en, lang);

  return (
    <div
      className={`card-elevated group flex w-full min-w-0 overflow-hidden text-left transition hover:border-primary/60 ${!p.is_available ? "opacity-55" : ""}`}
    >
      <button type="button" onClick={onOpen} className="shrink-0">
        <ProductImage p={p} className="h-24 w-24" />
      </button>
      <div className="min-w-0 flex-1 p-3">
        <button type="button" onClick={onOpen} className="block w-full text-left">
          <div className="flex items-start justify-between gap-2">
            <h3 className="min-w-0 break-words text-sm font-semibold leading-snug">{pickLang(p.name_tr, p.name_en, lang)}</h3>
            <div className="flex shrink-0 gap-1 pt-0.5">
              {p.is_vegetarian && <Leaf size={12} className="text-emerald-400" />}
              {p.is_spicy && <Flame size={12} className="text-red-400" />}
            </div>
          </div>
          <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">{description}</p>
        </button>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
          <div className="text-sm font-semibold gold-text">{formatTL(p.price)}</div>
          <div className="flex flex-wrap items-center justify-end gap-1">
            {p.is_popular && <Badge kind="gold">{t("popular")}</Badge>}
            {p.is_new && <Badge kind="outline">{t("new")}</Badge>}
          </div>
        </div>
        {p.is_available && (
          <button
            type="button"
            onClick={onAdd}
            className="mt-2 inline-flex w-full items-center justify-center gap-1 rounded-lg border border-primary/50 px-2.5 py-1.5 text-xs font-semibold text-primary transition hover:bg-primary/10"
          >
            <ShoppingCart size={13} /> {t("addToCart")}
          </button>
        )}
        {!p.is_available && <div className="mt-1 text-[10px] text-red-300">{t("unavailable")}</div>}
      </div>
    </div>
  );
}

function Badge({ children, kind }: { children: React.ReactNode; kind: "gold" | "outline" }) {
  return (
    <span className={`rounded-full px-1.5 py-0.5 text-[9px] font-medium ${kind === "gold" ? "bg-primary/15 text-primary" : "border border-primary/40 text-primary"}`}>
      {children}
    </span>
  );
}

function ProductImage({ p, className }: { p: Product; className?: string }) {
  const url = storagePublicUrl(p.image_url);
  if (!url) {
    return (
      <div className={`grid place-items-center bg-gradient-to-br from-[#2b271f] to-[#1a1815] ${className ?? ""}`}>
        <Star size={20} className="gold-text opacity-40" />
      </div>
    );
  }
  return <img loading="lazy" src={url} alt={p.name_tr} className={`object-cover ${className ?? ""}`} />;
}

function ProductModal({ product, onClose, onAdd }: { product: Product; onClose: () => void; onAdd: () => void }) {
  const lang = useLang();
  const t = useT();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onClose]);
  const url = storagePublicUrl(product.image_url);
  const description =
    pickLang(product.detailed_description_tr, product.detailed_description_en, lang)
    ?? pickLang(product.description_tr, product.description_en, lang);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-sm animate-fade-up sm:items-center" onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} className="card-elevated max-h-[92vh] w-full overflow-y-auto rounded-t-2xl sm:max-w-lg sm:rounded-2xl">
        <div className="relative">
          {url ? (
            <img src={url} alt={product.name_tr} className="h-56 w-full object-cover" />
          ) : (
            <div className="grid h-56 w-full place-items-center bg-gradient-to-br from-[#2b271f] to-[#1a1815]">
              <Star size={40} className="gold-text opacity-30" />
            </div>
          )}
          <button onClick={onClose} className="absolute right-3 top-3 rounded-full bg-background/80 p-2 backdrop-blur">
            <X size={16} />
          </button>
        </div>
        <div className="p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <h3 className="break-words font-display text-2xl">{pickLang(product.name_tr, product.name_en, lang)}</h3>
              <div className="mt-1 flex flex-wrap gap-1.5 text-[10px]">
                {product.is_popular && <Badge kind="gold">{t("popular")}</Badge>}
                {product.is_new && <Badge kind="outline">{t("new")}</Badge>}
                {product.is_vegetarian && <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/40 px-1.5 py-0.5 text-emerald-300"><Leaf size={10}/>{t("vegetarian")}</span>}
                {product.is_spicy && <span className="inline-flex items-center gap-1 rounded-full border border-red-500/40 px-1.5 py-0.5 text-red-300"><Flame size={10}/>{t("spicy")}</span>}
              </div>
            </div>
            <div className="shrink-0 text-right text-xl font-semibold gold-text">{formatTL(product.price)}</div>
          </div>
          {description && (
            <p className="mt-4 text-sm leading-relaxed text-muted-foreground">{description}</p>
          )}
          {product.ingredients_tr && (
            <Row label={t("ingredients")}>{pickLang(product.ingredients_tr, product.ingredients_en, lang)}</Row>
          )}
          {product.allergens && <Row label={t("allergens")}>{product.allergens}</Row>}
          {product.portion_information && <Row label={t("portion")}>{product.portion_information}</Row>}
          {!product.is_available && (
            <div className="mt-4 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">{t("unavailable")}</div>
          )}
          {product.is_available && (
            <button onClick={onAdd} className="btn-gold mt-6 inline-flex w-full items-center justify-center gap-1">
              <ShoppingCart size={16} /> {t("addToCart")}
            </button>
          )}
          <button onClick={onClose} className="mt-3 inline-flex w-full items-center justify-center gap-1 rounded-lg border border-border px-4 py-2.5 text-sm font-semibold text-muted-foreground transition hover:border-primary/60 hover:text-foreground">
            {t("close")} <ChevronRight size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}

function CartPanel({
  lines,
  itemCount,
  total,
  isOpen,
  onToggle,
  onChangeQuantity,
  onClear,
}: {
  lines: { product: Product; quantity: number }[];
  itemCount: number;
  total: number;
  isOpen: boolean;
  onToggle: () => void;
  onChangeQuantity: (product: Product, delta: number) => void;
  onClear: () => void;
}) {
  const lang = useLang();
  const t = useT();

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 mx-auto max-w-3xl px-4 pb-4 sm:px-5">
      {isOpen && (
        <div className="card-elevated mb-3 max-h-[45vh] overflow-y-auto p-4 animate-fade-up">
          <div className="mb-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 font-semibold">
              <ShoppingCart size={17} className="gold-text" /> {t("cart")}
            </div>
            <button
              type="button"
              onClick={onClear}
              className="inline-flex items-center gap-1 rounded-lg border border-border px-2 py-1 text-xs text-muted-foreground hover:border-primary/60"
            >
              <Trash2 size={13} /> {t("clearCart")}
            </button>
          </div>
          <div className="space-y-3">
            {lines.map(({ product, quantity }) => (
              <div key={product.id} className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="truncate text-sm font-medium">{pickLang(product.name_tr, product.name_en, lang)}</div>
                  <div className="text-xs text-muted-foreground">{formatTL(product.price)}</div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onChangeQuantity(product, -1)}
                    className="grid h-8 w-8 place-items-center rounded-full border border-border hover:border-primary/60"
                    aria-label="Azalt"
                  >
                    <Minus size={14} />
                  </button>
                  <span className="w-5 text-center text-sm font-semibold">{quantity}</span>
                  <button
                    type="button"
                    onClick={() => onChangeQuantity(product, 1)}
                    className="grid h-8 w-8 place-items-center rounded-full border border-border hover:border-primary/60"
                    aria-label="Artır"
                  >
                    <Plus size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-4 flex items-center justify-between border-t border-border pt-3">
            <span className="text-sm text-muted-foreground">{t("cartTotal")}</span>
            <span className="text-lg font-semibold gold-text">{formatTL(total)}</span>
          </div>
        </div>
      )}
      <button
        type="button"
        onClick={onToggle}
        className="btn-gold flex w-full items-center justify-between gap-3 px-4 py-3"
      >
        <span className="inline-flex items-center gap-2">
          <ShoppingCart size={18} /> {t("cart")} ({itemCount} {t("itemCount")})
        </span>
        <span>{formatTL(total)}</span>
      </button>
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="mt-4">
      <div className="text-[10px] uppercase tracking-widest text-muted-foreground">{label}</div>
      <div className="mt-1 text-sm">{children}</div>
    </div>
  );
}

import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ExternalLink,
  LayoutGrid,
  Loader2,
  LogOut,
  Pencil,
  Plus,
  Save,
  Settings2,
  Store,
  Trash2,
  Upload,
  Utensils,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import { supabase } from "@/lib/supabase";
import {
  fetchCategories,
  fetchProducts,
  fetchRestaurant,
  RESTAURANT_ID,
  type Category,
  type Product,
  type Restaurant,
} from "@/lib/queries";
import { formatTL, storagePublicUrl } from "@/lib/format";

export const Route = createFileRoute("/admin")({
  head: () => ({ meta: [{ title: "Yönetim Paneli - HANLARÖNÜ" }] }),
  component: AdminGate,
});

type Tab = "overview" | "products" | "categories" | "settings";

const inputCls = "w-full rounded-md border border-border bg-input px-3 py-2 text-sm outline-none focus:border-primary";

function AdminGate() {
  const navigate = useNavigate();
  const [status, setStatus] = useState<"loading" | "ready">("loading");

  useEffect(() => {
    supabase.auth.getSession()
      .then(({ data }) => {
        if (!data.session) navigate({ to: "/admin/login" });
        else setStatus("ready");
      })
      .catch(() => navigate({ to: "/admin/login" }));
  }, [navigate]);

  if (status === "loading") {
    return (
      <div className="grid min-h-screen place-items-center">
        <Loader2 className="gold-text animate-spin" />
      </div>
    );
  }

  return <AdminDashboard />;
}

function AdminDashboard() {
  const [tab, setTab] = useState<Tab>("overview");
  const navigate = useNavigate();

  const signOut = async () => {
    await supabase.auth.signOut();
    navigate({ to: "/admin/login" });
  };

  const tabs: { key: Tab; label: string; icon: React.ComponentType<{ size?: number }> }[] = [
    { key: "overview", label: "Özet", icon: LayoutGrid },
    { key: "products", label: "Ürünler", icon: Utensils },
    { key: "categories", label: "Kategoriler", icon: Store },
    { key: "settings", label: "Ayarlar", icon: Settings2 },
  ];

  return (
    <div className="min-h-screen">
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-5 py-4">
          <Link to="/menu" className="font-display text-xl gold-text">HANLARÖNÜ · Yönetim</Link>
          <div className="flex items-center gap-2">
            <Link to="/menu" className="inline-flex items-center gap-1 rounded-md border border-border px-3 py-1.5 text-xs text-muted-foreground hover:text-foreground">
              <ExternalLink size={12} /> Menü
            </Link>
            <button onClick={signOut} className="inline-flex items-center gap-1 rounded-md border border-border px-3 py-1.5 text-xs">
              <LogOut size={12} /> Çıkış
            </button>
          </div>
        </div>
        <div className="no-scrollbar mx-auto flex max-w-6xl gap-1 overflow-x-auto px-5 pb-2">
          {tabs.map((item) => (
            <button
              key={item.key}
              onClick={() => setTab(item.key)}
              className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-xs ${
                tab === item.key ? "bg-primary text-primary-foreground" : "border border-border text-muted-foreground"
              }`}
            >
              <item.icon size={12} /> {item.label}
            </button>
          ))}
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-5 py-6">
        {tab === "overview" && <Overview />}
        {tab === "products" && <ProductsTab />}
        {tab === "categories" && <CategoriesTab />}
        {tab === "settings" && <SettingsTab />}
      </main>
    </div>
  );
}

function Overview() {
  const { data: products = [], isLoading: productsLoading } = useQuery({ queryKey: ["products"], queryFn: fetchProducts });
  const { data: categories = [], isLoading: categoriesLoading } = useQuery({ queryKey: ["categories", "admin"], queryFn: () => fetchCategories({ includeInactive: true }) });
  const loading = productsLoading || categoriesLoading;

  const stats = [
    { label: "Toplam ürün", value: products.length },
    { label: "Mevcut ürün", value: products.filter((product) => product.is_available).length },
    { label: "Mevcut olmayan ürün", value: products.filter((product) => !product.is_available).length },
    { label: "Toplam kategori", value: categories.length },
  ];

  if (loading) return <LoadingBlock label="Özet hazırlanıyor..." />;

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {stats.map((stat) => (
        <div key={stat.label} className="card-elevated p-5">
          <div className="text-xs uppercase tracking-widest text-muted-foreground">{stat.label}</div>
          <div className="mt-2 font-display text-4xl gold-text">{stat.value}</div>
        </div>
      ))}
    </div>
  );
}

function ProductsTab() {
  const queryClient = useQueryClient();
  const { data: products = [], isLoading: productsLoading } = useQuery({ queryKey: ["products"], queryFn: fetchProducts });
  const { data: categories = [], isLoading: categoriesLoading } = useQuery({ queryKey: ["categories", "admin"], queryFn: () => fetchCategories({ includeInactive: true }) });
  const [editing, setEditing] = useState<Product | null>(null);
  const [creating, setCreating] = useState(false);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");

  const visibleProducts = useMemo(() => {
    const term = search.trim().toLocaleLowerCase("tr-TR");
    return products.filter((product) => {
      if (categoryFilter !== "all" && product.category_id !== categoryFilter) return false;
      if (!term) return true;
      return [
        product.name_tr,
        product.description_tr,
        product.description,
      ].filter(Boolean).join(" ").toLocaleLowerCase("tr-TR").includes(term);
    });
  }, [categoryFilter, products, search]);

  const deleteProduct = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("products").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
      toast.success("Ürün silindi");
    },
    onError: (error: Error) => toast.error(`Ürün silinemedi: ${error.message}`),
  });

  if (productsLoading || categoriesLoading) return <LoadingBlock label="Ürünler yükleniyor..." />;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-1 flex-wrap gap-2">
          <input
            placeholder="Ürün ara..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className={`${inputCls} min-w-48 flex-1`}
          />
          <select value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)} className={`${inputCls} max-w-56`}>
            <option value="all">Tüm kategoriler</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>{category.name_tr}</option>
            ))}
          </select>
        </div>
        <button onClick={() => setCreating(true)} className="btn-gold inline-flex items-center gap-1">
          <Plus size={14} /> Yeni Ürün
        </button>
      </div>

      <div className="mt-5 grid gap-3">
        {visibleProducts.map((product) => (
          <div key={product.id} className="card-elevated flex items-center gap-3 p-3">
            {storagePublicUrl(product.image_url)
              ? <img src={storagePublicUrl(product.image_url)!} alt="" className="h-14 w-14 rounded-md object-cover" />
              : <div className="h-14 w-14 rounded-md bg-surface" />}
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <div className="truncate font-medium">{product.name_tr}</div>
                {!product.is_available && <span className="rounded-full bg-red-500/15 px-1.5 py-0.5 text-[10px] text-red-300">Bugün mevcut değil</span>}
                {product.is_featured && <span className="rounded-full bg-primary/15 px-1.5 py-0.5 text-[10px] text-primary">Öne çıkan</span>}
              </div>
              <div className="truncate text-xs text-muted-foreground">
                {categories.find((category) => category.id === product.category_id)?.name_tr ?? "Kategori yok"} · {formatTL(product.price)}
              </div>
            </div>
            <button onClick={() => setEditing(product)} className="rounded-md border border-border p-2" aria-label="Ürünü düzenle">
              <Pencil size={14} />
            </button>
            <button
              onClick={() => confirm(`"${product.name_tr}" silinsin mi?`) && deleteProduct.mutate(product.id)}
              disabled={deleteProduct.isPending}
              className="rounded-md border border-red-500/30 p-2 text-red-300 disabled:opacity-60"
              aria-label="Ürünü sil"
            >
              <Trash2 size={14} />
            </button>
          </div>
        ))}
      </div>

      {visibleProducts.length === 0 && <EmptyBlock label="Bu filtrelerle ürün bulunamadı." />}

      {(editing || creating) && (
        <ProductForm
          categories={categories}
          initial={editing ?? undefined}
          onClose={() => {
            setEditing(null);
            setCreating(false);
          }}
        />
      )}
    </div>
  );
}

function ProductForm({ initial, categories, onClose }: { initial?: Product; categories: Category[]; onClose: () => void }) {
  const queryClient = useQueryClient();
  const [uploadingImage, setUploadingImage] = useState(false);
  const [form, setForm] = useState<Partial<Product>>(initial ?? {
    restaurant_id: RESTAURANT_ID,
    name: "",
    name_tr: "",
    description: "",
    description_tr: "",
    price: null,
    image_url: "",
    is_available: true,
    is_featured: false,
    is_popular: false,
    is_new: false,
    is_spicy: false,
    is_vegetarian: false,
    sort_order: 0,
    category_id: categories[0]?.id ?? null,
  });
  const previewUrl = storagePublicUrl(form.image_url);

  const uploadProductImage = async (file: File) => {
    if (!file.type.startsWith("image/")) {
      toast.error("Lütfen bir görsel dosyası seçin.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error("Görsel en fazla 5 MB olabilir.");
      return;
    }

    setUploadingImage(true);
    try {
      const extension = file.name.split(".").pop()?.toLocaleLowerCase("tr-TR").replace(/[^a-z0-9]/g, "") || "jpg";
      const uniqueId = typeof crypto !== "undefined" && "randomUUID" in crypto
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
      const path = `products/${uniqueId}.${extension}`;
      const { error } = await supabase.storage.from("product-images").upload(path, file, {
        cacheControl: "3600",
        contentType: file.type,
        upsert: false,
      });

      if (error) throw error;
      setForm((current) => ({ ...current, image_url: path }));
      if (initial?.id) {
        const { error: updateError } = await supabase
          .from("products")
          .update({ image_url: path })
          .eq("id", initial.id);
        if (updateError) throw updateError;
        queryClient.invalidateQueries({ queryKey: ["products"] });
        toast.success("Görsel yüklendi ve ürüne kaydedildi.");
      } else {
        toast.success("Görsel yüklendi. Ürünü kaydetmeyi unutmayın.");
      }
    } catch (error) {
      toast.error(`Görsel yüklenemedi: ${(error as Error).message}`);
    } finally {
      setUploadingImage(false);
    }
  };

  const save = useMutation({
    mutationFn: async () => {
      const name = (form.name_tr ?? form.name ?? "").trim();
      if (!name) throw new Error("Ürün adı gerekli.");

      const payload = {
        restaurant_id: RESTAURANT_ID,
        category_id: form.category_id || null,
        name,
        name_tr: name,
        description: form.description_tr || form.description || null,
        description_tr: form.description_tr || form.description || null,
        price: form.price === null || form.price === undefined ? null : Number(form.price),
        image_url: form.image_url || null,
        is_available: Boolean(form.is_available),
        is_featured: Boolean(form.is_featured),
        is_popular: Boolean(form.is_popular),
        is_new: Boolean(form.is_new),
        is_spicy: Boolean(form.is_spicy),
        is_vegetarian: Boolean(form.is_vegetarian),
        sort_order: Number(form.sort_order ?? 0),
      };

      if (initial) {
        const { error } = await supabase.from("products").update(payload).eq("id", initial.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("products").insert(payload);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
      toast.success("Ürün kaydedildi");
      onClose();
    },
    onError: (error: Error) => toast.error(`Ürün kaydedilemedi: ${error.message}`),
  });

  return (
    <Modal title={initial ? "Ürünü Düzenle" : "Yeni Ürün"} onClose={onClose}>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Ürün adı" required>
          <input value={form.name_tr ?? ""} onChange={(event) => setForm({ ...form, name_tr: event.target.value, name: event.target.value })} className={inputCls} />
        </Field>
        <Field label="Kategori">
          <select value={form.category_id ?? ""} onChange={(event) => setForm({ ...form, category_id: event.target.value || null })} className={inputCls}>
            <option value="">Kategori yok</option>
            {categories.map((category) => <option key={category.id} value={category.id}>{category.name_tr}</option>)}
          </select>
        </Field>
        <Field label="Fiyat">
          <input
            type="number"
            min="0"
            step="0.01"
            value={form.price ?? ""}
            onChange={(event) => setForm({ ...form, price: event.target.value === "" ? null : Number(event.target.value) })}
            className={inputCls}
            placeholder="Boşsa fiyat bilgisi sorulur"
          />
        </Field>
        <Field label="Sıralama">
          <input type="number" value={form.sort_order ?? 0} onChange={(event) => setForm({ ...form, sort_order: Number(event.target.value) })} className={inputCls} />
        </Field>
        <Field label="Açıklama" className="sm:col-span-2">
          <textarea rows={3} value={form.description_tr ?? form.description ?? ""} onChange={(event) => setForm({ ...form, description_tr: event.target.value, description: event.target.value })} className={inputCls} />
        </Field>
        <Field label="Görsel" className="sm:col-span-2">
          <div className="flex flex-col gap-3 rounded-lg border border-border bg-input/40 p-3 sm:flex-row sm:items-center">
            {previewUrl ? (
              <img src={previewUrl} alt="" className="h-24 w-24 rounded-md object-cover" />
            ) : (
              <div className="grid h-24 w-24 place-items-center rounded-md bg-surface text-xs text-muted-foreground">
                Önizleme
              </div>
            )}
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap gap-2">
                <label className="btn-gold inline-flex cursor-pointer items-center gap-1 px-3 py-2 text-sm">
                  {uploadingImage ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
                  PC'den Yükle
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    hidden
                    disabled={uploadingImage}
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      event.target.value = "";
                      if (file) uploadProductImage(file);
                    }}
                  />
                </label>
                {form.image_url && (
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, image_url: "" })}
                    className="rounded-md border border-border px-3 py-2 text-sm text-muted-foreground"
                  >
                    Kaldır
                  </button>
                )}
              </div>
              <input
                value={form.image_url ?? ""}
                onChange={(event) => setForm({ ...form, image_url: event.target.value })}
                className={`${inputCls} mt-3`}
                placeholder="/menu-images/soups.png veya products/foto.jpg"
              />
            </div>
          </div>
        </Field>
        <div className="flex flex-wrap gap-2 sm:col-span-2">
          <Check label="Mevcut" checked={Boolean(form.is_available)} onChange={(value) => setForm({ ...form, is_available: value })} />
          <Check label="Öne çıkan" checked={Boolean(form.is_featured)} onChange={(value) => setForm({ ...form, is_featured: value })} />
          <Check label="Acılı" checked={Boolean(form.is_spicy)} onChange={(value) => setForm({ ...form, is_spicy: value })} />
          <Check label="Vejetaryen" checked={Boolean(form.is_vegetarian)} onChange={(value) => setForm({ ...form, is_vegetarian: value })} />
        </div>
      </div>
      <FormActions onClose={onClose} saving={save.isPending} onSave={() => save.mutate()} disabled={!String(form.name_tr ?? form.name ?? "").trim()} />
    </Modal>
  );
}

function CategoriesTab() {
  const queryClient = useQueryClient();
  const { data: categories = [], isLoading: categoriesLoading } = useQuery({ queryKey: ["categories", "admin"], queryFn: () => fetchCategories({ includeInactive: true }) });
  const { data: products = [], isLoading: productsLoading } = useQuery({ queryKey: ["products"], queryFn: fetchProducts });
  const [editing, setEditing] = useState<Partial<Category> | null>(null);

  const deleteCategory = useMutation({
    mutationFn: async (category: Category) => {
      if (products.some((product) => product.category_id === category.id)) {
        throw new Error("İçinde ürün bulunan kategori silinemez.");
      }
      const { error } = await supabase.from("categories").delete().eq("id", category.id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["categories"] });
      queryClient.invalidateQueries({ queryKey: ["categories", "admin"] });
      toast.success("Kategori silindi");
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const saveCategory = useMutation({
    mutationFn: async (category: Partial<Category>) => {
      const name = (category.name_tr ?? category.name ?? "").trim();
      if (!name) throw new Error("Kategori adı gerekli.");
      const payload = {
        restaurant_id: RESTAURANT_ID,
        name,
        name_tr: name,
        slug: category.slug || slugify(name),
        sort_order: Number(category.sort_order ?? 0),
        is_active: category.is_active ?? true,
      };

      if (category.id) {
        const { error } = await supabase.from("categories").update(payload).eq("id", category.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("categories").insert(payload);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["categories"] });
      queryClient.invalidateQueries({ queryKey: ["categories", "admin"] });
      toast.success("Kategori kaydedildi");
      setEditing(null);
    },
    onError: (error: Error) => toast.error(`Kategori kaydedilemedi: ${error.message}`),
  });

  if (categoriesLoading || productsLoading) return <LoadingBlock label="Kategoriler yükleniyor..." />;

  return (
    <div>
      <div className="flex justify-end">
        <button onClick={() => setEditing({ name: "", name_tr: "", slug: "", sort_order: (categories.at(-1)?.sort_order ?? 0) + 1, is_active: true })} className="btn-gold inline-flex items-center gap-1">
          <Plus size={14} /> Yeni Kategori
        </button>
      </div>

      <div className="mt-5 grid gap-2">
        {categories.map((category) => (
          <div key={category.id} className="card-elevated flex items-center gap-3 p-3">
            <div className="flex-1">
              <div className="font-medium">
                {category.name_tr} {!category.is_active && <span className="text-[10px] text-muted-foreground">(pasif)</span>}
              </div>
              <div className="text-xs text-muted-foreground">Slug: {category.slug ?? "-"} · Sıra {category.sort_order}</div>
            </div>
            <button onClick={() => setEditing(category)} className="rounded-md border border-border p-2" aria-label="Kategoriyi düzenle">
              <Pencil size={14} />
            </button>
            <button
              onClick={() => confirm(`"${category.name_tr}" silinsin mi?`) && deleteCategory.mutate(category)}
              disabled={deleteCategory.isPending}
              className="rounded-md border border-red-500/30 p-2 text-red-300 disabled:opacity-60"
              aria-label="Kategoriyi sil"
            >
              <Trash2 size={14} />
            </button>
          </div>
        ))}
      </div>

      {editing && (
        <Modal title={editing.id ? "Kategori Düzenle" : "Yeni Kategori"} onClose={() => setEditing(null)}>
          <div className="grid gap-3">
            <Field label="Kategori adı" required>
              <input value={editing.name_tr ?? editing.name ?? ""} onChange={(event) => setEditing({ ...editing, name_tr: event.target.value, name: event.target.value })} className={inputCls} />
            </Field>
            <Field label="Slug">
              <input value={editing.slug ?? ""} onChange={(event) => setEditing({ ...editing, slug: event.target.value })} className={inputCls} placeholder="corba-cesitleri" />
            </Field>
            <Field label="Sıralama">
              <input type="number" value={editing.sort_order ?? 0} onChange={(event) => setEditing({ ...editing, sort_order: Number(event.target.value) })} className={inputCls} />
            </Field>
            <Check label="Aktif" checked={editing.is_active ?? true} onChange={(value) => setEditing({ ...editing, is_active: value })} />
          </div>
          <FormActions onClose={() => setEditing(null)} saving={saveCategory.isPending} onSave={() => saveCategory.mutate(editing)} disabled={!String(editing.name_tr ?? editing.name ?? "").trim()} />
        </Modal>
      )}
    </div>
  );
}

function SettingsTab() {
  const queryClient = useQueryClient();
  const { data: restaurant, isLoading } = useQuery({ queryKey: ["restaurant"], queryFn: fetchRestaurant });
  const [form, setForm] = useState<Partial<Restaurant>>({});

  useEffect(() => {
    if (restaurant) setForm(restaurant);
  }, [restaurant]);

  const saveSettings = useMutation({
    mutationFn: async () => {
      const payload = {
        id: form.id ?? RESTAURANT_ID,
        restaurant_name: form.name?.trim() || "HANLARÖNÜ",
        subtitle: form.tagline || null,
        phone: form.phone || null,
        whatsapp: form.whatsapp || null,
        address: form.address || null,
        maps_url: form.maps_url || null,
        instagram_url: form.instagram_url || null,
        opening_hours: form.opening_hours || null,
        is_open: form.is_open ?? true,
      };
      const { error } = await supabase.from("restaurant_settings").upsert(payload);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["restaurant"] });
      toast.success("Restoran ayarları güncellendi");
    },
    onError: (error: Error) => toast.error(`Ayarlar kaydedilemedi: ${error.message}`),
  });

  if (isLoading) return <LoadingBlock label="Ayarlar yükleniyor..." />;

  return (
    <div className="card-elevated max-w-2xl p-5">
      <h3 className="font-display text-xl gold-text">Restoran Ayarları</h3>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <Field label="Restoran adı" required>
          <input value={form.name ?? ""} onChange={(event) => setForm({ ...form, name: event.target.value })} className={inputCls} />
        </Field>
        <Field label="Alt başlık">
          <input value={form.tagline ?? ""} onChange={(event) => setForm({ ...form, tagline: event.target.value })} className={inputCls} />
        </Field>
        <Field label="Telefon">
          <input value={form.phone ?? ""} onChange={(event) => setForm({ ...form, phone: event.target.value })} className={inputCls} />
        </Field>
        <Field label="WhatsApp">
          <input value={form.whatsapp ?? ""} onChange={(event) => setForm({ ...form, whatsapp: event.target.value })} className={inputCls} />
        </Field>
        <Field label="Adres" className="sm:col-span-2">
          <input value={form.address ?? ""} onChange={(event) => setForm({ ...form, address: event.target.value })} className={inputCls} />
        </Field>
        <Field label="Google Maps bağlantısı">
          <input value={form.maps_url ?? ""} onChange={(event) => setForm({ ...form, maps_url: event.target.value })} className={inputCls} />
        </Field>
        <Field label="Instagram bağlantısı">
          <input value={form.instagram_url ?? ""} onChange={(event) => setForm({ ...form, instagram_url: event.target.value })} className={inputCls} />
        </Field>
        <Field label="Çalışma saatleri">
          <input value={form.opening_hours ?? ""} onChange={(event) => setForm({ ...form, opening_hours: event.target.value })} className={inputCls} />
        </Field>
        <div className="flex items-end">
          <Check label="Restoran açık" checked={form.is_open ?? true} onChange={(value) => setForm({ ...form, is_open: value })} />
        </div>
      </div>
      <div className="mt-5">
        <button
          onClick={() => saveSettings.mutate()}
          disabled={saveSettings.isPending || !form.name?.trim()}
          className="btn-gold inline-flex items-center gap-1 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {saveSettings.isPending ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
          Kaydet
        </button>
      </div>
    </div>
  );
}

function Modal({ title, children, onClose }: { title: string; children: React.ReactNode; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4" onClick={onClose}>
      <div onClick={(event) => event.stopPropagation()} className="card-elevated max-h-[92vh] w-full max-w-2xl overflow-y-auto p-5">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="font-display text-xl gold-text">{title}</h3>
          <button onClick={onClose} className="rounded-full p-1" aria-label="Kapat">
            <X size={16} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

function Field({ label, children, required, className }: { label: string; children: React.ReactNode; required?: boolean; className?: string }) {
  return (
    <label className={`block ${className ?? ""}`}>
      <div className="text-xs text-muted-foreground">{label}{required && <span className="text-red-400"> *</span>}</div>
      <div className="mt-1">{children}</div>
    </label>
  );
}

function Check({ label, checked, onChange }: { label: string; checked: boolean; onChange: (value: boolean) => void }) {
  return (
    <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-border px-3 py-1.5 text-sm">
      <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} className="accent-[#D4A441]" />
      {label}
    </label>
  );
}

function FormActions({ onClose, onSave, saving, disabled }: { onClose: () => void; onSave: () => void; saving: boolean; disabled?: boolean }) {
  return (
    <div className="mt-5 flex justify-end gap-2">
      <button onClick={onClose} className="rounded-md border border-border px-4 py-2 text-sm">İptal</button>
      <button onClick={onSave} disabled={saving || disabled} className="btn-gold inline-flex items-center gap-1 disabled:cursor-not-allowed disabled:opacity-60">
        {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
        Kaydet
      </button>
    </div>
  );
}

function LoadingBlock({ label }: { label: string }) {
  return (
    <div className="card-elevated flex items-center gap-2 p-5 text-sm text-muted-foreground">
      <Loader2 size={16} className="animate-spin gold-text" />
      {label}
    </div>
  );
}

function EmptyBlock({ label }: { label: string }) {
  return (
    <div className="mt-5 rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
      {label}
    </div>
  );
}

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

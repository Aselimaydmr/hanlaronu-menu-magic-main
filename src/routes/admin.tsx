import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { bootstrapAdmin, checkIsAdmin } from "@/lib/admin.functions";
import { fetchCategories, fetchProducts, fetchRestaurant, RESTAURANT_ID, type Product, type Category, type Restaurant } from "@/lib/queries";
import { formatTL, storagePublicUrl } from "@/lib/format";
import toast from "react-hot-toast";
import { QRCodeCanvas, QRCodeSVG } from "qrcode.react";
import {
  LogOut, Plus, Trash2, Pencil, Upload, Save, Download, Store, LayoutGrid, Utensils, CalendarDays, Settings2, QrCode, ExternalLink, X, Loader2,
} from "lucide-react";

export const Route = createFileRoute("/admin")({
  head: () => ({ meta: [{ title: "Yönetim Paneli — HANLARÖNÜ" }] }),
  component: AdminGate,
});

type Tab = "overview" | "products" | "categories" | "daily" | "settings" | "qr";

function AdminGate() {
  const navigate = useNavigate();
  const [status, setStatus] = useState<"loading" | "ready" | "unauth">("loading");
  const checkAdminFn = useServerFn(checkIsAdmin);
  const bootstrapFn = useServerFn(bootstrapAdmin);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => {
      if (!data.session) { setStatus("unauth"); navigate({ to: "/auth" }); return; }
      try {
        const r = await checkAdminFn();
        if (!r.isAdmin) {
          const boot = await bootstrapFn();
          setIsAdmin(boot.isAdmin);
          if (boot.granted) toast.success("Yönetici rolü verildi (ilk yönetici)");
        } else setIsAdmin(true);
      } catch (e) { toast.error((e as Error).message); }
      setStatus("ready");
    });
  }, [navigate, checkAdminFn, bootstrapFn]);

  if (status === "loading") return <div className="min-h-screen grid place-items-center"><Loader2 className="animate-spin gold-text" /></div>;
  if (!isAdmin) return (
    <div className="min-h-screen grid place-items-center px-5 text-center">
      <div className="card-elevated max-w-sm p-6">
        <h1 className="font-display text-xl gold-text">Yetki Yok</h1>
        <p className="mt-2 text-sm text-muted-foreground">Bu hesap yönetici değil. Mevcut bir yöneticiden rol talep edin.</p>
        <button onClick={async () => { await supabase.auth.signOut(); navigate({ to: "/auth" }); }} className="btn-gold mt-4">Çıkış</button>
      </div>
    </div>
  );
  return <AdminDashboard />;
}

function AdminDashboard() {
  const [tab, setTab] = useState<Tab>("overview");
  const navigate = useNavigate();
  const signOut = async () => { await supabase.auth.signOut(); navigate({ to: "/auth" }); };

  const tabs: { key: Tab; label: string; icon: React.ComponentType<{ size?: number }> }[] = [
    { key: "overview", label: "Özet", icon: LayoutGrid },
    { key: "products", label: "Ürünler", icon: Utensils },
    { key: "categories", label: "Kategoriler", icon: Store },
    { key: "daily", label: "Günün Menüsü", icon: CalendarDays },
    { key: "settings", label: "Ayarlar", icon: Settings2 },
    { key: "qr", label: "QR Kod", icon: QrCode },
  ];

  return (
    <div className="min-h-screen">
      <header className="border-b border-border">
        <div className="mx-auto max-w-6xl px-5 py-4 flex items-center justify-between gap-3">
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
        <div className="mx-auto max-w-6xl px-5 no-scrollbar flex gap-1 overflow-x-auto pb-2">
          {tabs.map((t) => (
            <button key={t.key} onClick={() => setTab(t.key)}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs whitespace-nowrap ${tab === t.key ? "bg-primary text-primary-foreground" : "border border-border text-muted-foreground"}`}>
              <t.icon size={12} /> {t.label}
            </button>
          ))}
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-5 py-6">
        {tab === "overview" && <Overview />}
        {tab === "products" && <ProductsTab />}
        {tab === "categories" && <CategoriesTab />}
        {tab === "daily" && <DailyTab />}
        {tab === "settings" && <SettingsTab />}
        {tab === "qr" && <QRTab />}
      </main>
    </div>
  );
}

/* -------- OVERVIEW -------- */
function Overview() {
  const { data: products = [] } = useQuery({ queryKey: ["products"], queryFn: fetchProducts });
  const { data: categories = [] } = useQuery({ queryKey: ["categories"], queryFn: fetchCategories });
  const stats = [
    { label: "Toplam Ürün", value: products.length },
    { label: "Mevcut", value: products.filter((p) => p.is_available).length },
    { label: "Mevcut Değil", value: products.filter((p) => !p.is_available).length },
    { label: "Kategori", value: categories.length },
    { label: "Öne Çıkan", value: products.filter((p) => p.is_featured).length },
    { label: "Popüler", value: products.filter((p) => p.is_popular).length },
  ];
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {stats.map((s) => (
        <div key={s.label} className="card-elevated p-5">
          <div className="text-xs uppercase tracking-widest text-muted-foreground">{s.label}</div>
          <div className="mt-2 font-display text-4xl gold-text">{s.value}</div>
        </div>
      ))}
    </div>
  );
}

/* -------- PRODUCTS -------- */
function ProductsTab() {
  const qc = useQueryClient();
  const { data: products = [] } = useQuery({ queryKey: ["products"], queryFn: fetchProducts });
  const { data: categories = [] } = useQuery({ queryKey: ["categories"], queryFn: fetchCategories });
  const [editing, setEditing] = useState<Product | null>(null);
  const [creating, setCreating] = useState(false);
  const [filter, setFilter] = useState("");

  const del = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("products").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["products"] }); toast.success("Ürün silindi"); },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <input placeholder="Ürün ara..." value={filter} onChange={(e) => setFilter(e.target.value)}
          className="rounded-lg border border-border bg-input px-3 py-2 text-sm outline-none focus:border-primary" />
        <button onClick={() => setCreating(true)} className="btn-gold inline-flex items-center gap-1"><Plus size={14} /> Yeni Ürün</button>
      </div>
      <div className="mt-5 grid gap-3">
        {products.filter((p) => p.name_tr.toLocaleLowerCase("tr-TR").includes(filter.toLocaleLowerCase("tr-TR"))).map((p) => (
          <div key={p.id} className="card-elevated flex items-center gap-3 p-3">
            {storagePublicUrl(p.image_url)
              ? <img src={storagePublicUrl(p.image_url)!} className="h-14 w-14 rounded-md object-cover" />
              : <div className="h-14 w-14 rounded-md bg-surface" />}
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <div className="font-medium truncate">{p.name_tr}</div>
                {!p.is_available && <span className="text-[10px] rounded-full bg-red-500/15 text-red-300 px-1.5 py-0.5">Kapalı</span>}
                {p.is_featured && <span className="text-[10px] rounded-full bg-primary/15 text-primary px-1.5 py-0.5">Öne çıkan</span>}
              </div>
              <div className="text-xs text-muted-foreground truncate">
                {categories.find((c) => c.id === p.category_id)?.name_tr ?? "—"} · {formatTL(p.price)}
              </div>
            </div>
            <button onClick={() => setEditing(p)} className="rounded-md border border-border p-2"><Pencil size={14} /></button>
            <button onClick={() => { if (confirm(`"${p.name_tr}" silinsin mi?`)) del.mutate(p.id); }} className="rounded-md border border-red-500/30 p-2 text-red-300"><Trash2 size={14} /></button>
          </div>
        ))}
      </div>
      {(editing || creating) && (
        <ProductForm
          categories={categories}
          initial={editing ?? undefined}
          onClose={() => { setEditing(null); setCreating(false); }}
        />
      )}
    </div>
  );
}

function ProductForm({ initial, categories, onClose }: { initial?: Product; categories: Category[]; onClose: () => void }) {
  const qc = useQueryClient();
  const [f, setF] = useState<Partial<Product>>(initial ?? {
    restaurant_id: RESTAURANT_ID, name_tr: "", price: null, is_available: true, is_featured: false, is_popular: false, is_new: false, is_spicy: false, is_vegetarian: false, sort_order: 0, category_id: categories[0]?.id ?? null,
  });
  const [uploading, setUploading] = useState(false);

  const save = useMutation({
    mutationFn: async () => {
      const payload = { ...f, restaurant_id: RESTAURANT_ID };
      if (initial) {
        const { error } = await supabase.from("products").update(payload).eq("id", initial.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("products").insert(payload as never);
        if (error) throw error;
      }
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["products"] }); toast.success("Kaydedildi"); onClose(); },
    onError: (e: Error) => toast.error(e.message),
  });

  const handleUpload = async (file: File) => {
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) { toast.error("Sadece JPEG/PNG/WebP"); return; }
    setUploading(true);
    try {
      const path = `${crypto.randomUUID()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
      const { error } = await supabase.storage.from("product-images").upload(path, file, { cacheControl: "3600", upsert: false, contentType: file.type });
      if (error) throw error;
      setF((s) => ({ ...s, image_url: path }));
      toast.success("Görsel yüklendi");
    } catch (e) { toast.error((e as Error).message); }
    finally { setUploading(false); }
  };

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4" onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} className="card-elevated w-full max-w-2xl max-h-[92vh] overflow-y-auto p-5">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-xl gold-text">{initial ? "Ürünü Düzenle" : "Yeni Ürün"}</h3>
          <button onClick={onClose} className="rounded-full p-1"><X size={16} /></button>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <Field label="Ad (TR)" required><input value={f.name_tr ?? ""} onChange={(e) => setF({ ...f, name_tr: e.target.value })} className={inputCls} /></Field>
          <Field label="Ad (EN)"><input value={f.name_en ?? ""} onChange={(e) => setF({ ...f, name_en: e.target.value })} className={inputCls} /></Field>
          <Field label="Kategori"><select value={f.category_id ?? ""} onChange={(e) => setF({ ...f, category_id: e.target.value || null })} className={inputCls}>
            <option value="">—</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name_tr}</option>)}
          </select></Field>
          <Field label="Fiyat (TL) — boş bırakılırsa 'Fiyat bilgisi için sorunuz'">
            <input type="number" step="0.01" value={f.price ?? ""} onChange={(e) => setF({ ...f, price: e.target.value === "" ? null : Number(e.target.value) })} className={inputCls} />
          </Field>
          <Field label="Kısa açıklama (TR)" className="sm:col-span-2"><textarea rows={2} value={f.description_tr ?? ""} onChange={(e) => setF({ ...f, description_tr: e.target.value })} className={inputCls} /></Field>
          <Field label="Detaylı açıklama (TR)" className="sm:col-span-2"><textarea rows={3} value={f.detailed_description_tr ?? ""} onChange={(e) => setF({ ...f, detailed_description_tr: e.target.value })} className={inputCls} /></Field>
          <Field label="İçindekiler"><textarea rows={2} value={f.ingredients_tr ?? ""} onChange={(e) => setF({ ...f, ingredients_tr: e.target.value })} className={inputCls} /></Field>
          <Field label="Alerjenler"><input value={f.allergens ?? ""} onChange={(e) => setF({ ...f, allergens: e.target.value })} className={inputCls} /></Field>
          <Field label="Porsiyon bilgisi"><input value={f.portion_information ?? ""} onChange={(e) => setF({ ...f, portion_information: e.target.value })} className={inputCls} placeholder="Örn: 2 kişilik" /></Field>
          <Field label="Sıralama"><input type="number" value={f.sort_order ?? 0} onChange={(e) => setF({ ...f, sort_order: Number(e.target.value) })} className={inputCls} /></Field>
          <Field label="Görsel" className="sm:col-span-2">
            <div className="flex items-center gap-3">
              {storagePublicUrl(f.image_url ?? null) && <img src={storagePublicUrl(f.image_url ?? null)!} className="h-16 w-16 rounded-md object-cover" />}
              <label className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-border px-3 py-2 text-sm">
                {uploading ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />} Yükle
                <input type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => e.target.files?.[0] && handleUpload(e.target.files[0])} />
              </label>
              {f.image_url && <button onClick={() => setF({ ...f, image_url: null })} className="text-xs text-red-300">Kaldır</button>}
            </div>
          </Field>
          <div className="sm:col-span-2 flex flex-wrap gap-3 text-sm">
            <Check label="Mevcut" checked={!!f.is_available} onChange={(v) => setF({ ...f, is_available: v })} />
            <Check label="Öne çıkan" checked={!!f.is_featured} onChange={(v) => setF({ ...f, is_featured: v })} />
            <Check label="Popüler" checked={!!f.is_popular} onChange={(v) => setF({ ...f, is_popular: v })} />
            <Check label="Yeni" checked={!!f.is_new} onChange={(v) => setF({ ...f, is_new: v })} />
            <Check label="Acılı" checked={!!f.is_spicy} onChange={(v) => setF({ ...f, is_spicy: v })} />
            <Check label="Vejetaryen" checked={!!f.is_vegetarian} onChange={(v) => setF({ ...f, is_vegetarian: v })} />
          </div>
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <button onClick={onClose} className="rounded-md border border-border px-4 py-2 text-sm">İptal</button>
          <button onClick={() => save.mutate()} disabled={save.isPending || !f.name_tr} className="btn-gold inline-flex items-center gap-1">
            <Save size={14} /> Kaydet
          </button>
        </div>
      </div>
    </div>
  );
}

/* -------- CATEGORIES -------- */
function CategoriesTab() {
  const qc = useQueryClient();
  const { data: categories = [] } = useQuery({ queryKey: ["categories"], queryFn: fetchCategories });
  const [editing, setEditing] = useState<Partial<Category> | null>(null);

  const del = useMutation({
    mutationFn: async (id: string) => { const { error } = await supabase.from("categories").delete().eq("id", id); if (error) throw error; },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["categories"] }); toast.success("Silindi"); },
    onError: (e: Error) => toast.error(e.message),
  });
  const save = useMutation({
    mutationFn: async (c: Partial<Category>) => {
      const payload = { ...c, restaurant_id: RESTAURANT_ID };
      if (c.id) { const { error } = await supabase.from("categories").update(payload).eq("id", c.id); if (error) throw error; }
      else { const { error } = await supabase.from("categories").insert(payload as never); if (error) throw error; }
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["categories"] }); toast.success("Kaydedildi"); setEditing(null); },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div>
      <div className="flex justify-end">
        <button onClick={() => setEditing({ name_tr: "", sort_order: (categories.at(-1)?.sort_order ?? 0) + 1, is_active: true })} className="btn-gold inline-flex items-center gap-1">
          <Plus size={14} /> Yeni Kategori
        </button>
      </div>
      <div className="mt-5 grid gap-2">
        {categories.map((c) => (
          <div key={c.id} className="card-elevated flex items-center gap-3 p-3">
            <div className="flex-1">
              <div className="font-medium">{c.name_tr} {!c.is_active && <span className="text-[10px] text-muted-foreground">(pasif)</span>}</div>
              <div className="text-xs text-muted-foreground">EN: {c.name_en ?? "—"} · sıra {c.sort_order}</div>
            </div>
            <button onClick={() => setEditing(c)} className="rounded-md border border-border p-2"><Pencil size={14} /></button>
            <button onClick={() => confirm(`"${c.name_tr}" silinsin mi?`) && del.mutate(c.id)} className="rounded-md border border-red-500/30 p-2 text-red-300"><Trash2 size={14} /></button>
          </div>
        ))}
      </div>
      {editing && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4" onClick={() => setEditing(null)}>
          <div onClick={(e) => e.stopPropagation()} className="card-elevated w-full max-w-md p-5">
            <h3 className="font-display text-xl gold-text">{editing.id ? "Kategori Düzenle" : "Yeni Kategori"}</h3>
            <div className="mt-4 grid gap-3">
              <Field label="Ad (TR)" required><input value={editing.name_tr ?? ""} onChange={(e) => setEditing({ ...editing, name_tr: e.target.value })} className={inputCls} /></Field>
              <Field label="Ad (EN)"><input value={editing.name_en ?? ""} onChange={(e) => setEditing({ ...editing, name_en: e.target.value })} className={inputCls} /></Field>
              <Field label="İkon (Lucide adı)"><input value={editing.icon ?? ""} onChange={(e) => setEditing({ ...editing, icon: e.target.value })} className={inputCls} /></Field>
              <Field label="Sıra"><input type="number" value={editing.sort_order ?? 0} onChange={(e) => setEditing({ ...editing, sort_order: Number(e.target.value) })} className={inputCls} /></Field>
              <Check label="Aktif" checked={!!editing.is_active} onChange={(v) => setEditing({ ...editing, is_active: v })} />
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button onClick={() => setEditing(null)} className="rounded-md border border-border px-4 py-2 text-sm">İptal</button>
              <button onClick={() => save.mutate(editing)} className="btn-gold">Kaydet</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* -------- DAILY MENU -------- */
function DailyTab() {
  const qc = useQueryClient();
  const { data: products = [] } = useQuery({ queryKey: ["products"], queryFn: fetchProducts });
  const { data: existing } = useQuery({
    queryKey: ["dailyMenusList"],
    queryFn: async () => {
      const { data, error } = await supabase.from("daily_menus").select("*").eq("restaurant_id", RESTAURANT_ID).order("menu_date", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });

  const [form, setForm] = useState({
    title_tr: "Günün Menüsü",
    description_tr: "",
    price: "" as string,
    menu_date: new Date().toISOString().slice(0, 10),
    is_active: true,
    product_ids: [] as string[],
  });

  const save = useMutation({
    mutationFn: async () => {
      const payload = {
        restaurant_id: RESTAURANT_ID,
        title_tr: form.title_tr,
        description_tr: form.description_tr || null,
        price: form.price === "" ? null : Number(form.price),
        menu_date: form.menu_date,
        is_active: form.is_active,
        product_ids: form.product_ids,
      };
      const { error } = await supabase.from("daily_menus").insert(payload as never);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["dailyMenusList"] }); qc.invalidateQueries({ queryKey: ["dailyMenu"] }); toast.success("Günün menüsü kaydedildi"); },
    onError: (e: Error) => toast.error(e.message),
  });

  const del = useMutation({
    mutationFn: async (id: string) => { const { error } = await supabase.from("daily_menus").delete().eq("id", id); if (error) throw error; },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["dailyMenusList"] }); qc.invalidateQueries({ queryKey: ["dailyMenu"] }); toast.success("Silindi"); },
  });

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="card-elevated p-5">
        <h3 className="font-display text-xl gold-text">Yeni Günün Menüsü</h3>
        <div className="mt-4 grid gap-3">
          <Field label="Başlık (TR)"><input value={form.title_tr} onChange={(e) => setForm({ ...form, title_tr: e.target.value })} className={inputCls} /></Field>
          <Field label="Açıklama"><textarea rows={2} value={form.description_tr} onChange={(e) => setForm({ ...form, description_tr: e.target.value })} className={inputCls} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Tarih"><input type="date" value={form.menu_date} onChange={(e) => setForm({ ...form, menu_date: e.target.value })} className={inputCls} /></Field>
            <Field label="Fiyat (TL)"><input type="number" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} className={inputCls} /></Field>
          </div>
          <Check label="Aktif" checked={form.is_active} onChange={(v) => setForm({ ...form, is_active: v })} />
          <Field label="Ürünler">
            <div className="max-h-52 overflow-y-auto rounded-md border border-border p-2 grid gap-1">
              {products.map((p) => (
                <label key={p.id} className="flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={form.product_ids.includes(p.id)} onChange={(e) => {
                    setForm((s) => ({ ...s, product_ids: e.target.checked ? [...s.product_ids, p.id] : s.product_ids.filter((x) => x !== p.id) }));
                  }} />
                  <span>{p.name_tr}</span>
                </label>
              ))}
            </div>
          </Field>
          <button onClick={() => save.mutate()} className="btn-gold inline-flex items-center gap-1"><Save size={14} /> Kaydet</button>
        </div>
      </div>
      <div>
        <h3 className="font-display text-xl gold-text">Geçmiş / Yaklaşan</h3>
        <div className="mt-3 grid gap-2">
          {(existing ?? []).map((d) => (
            <div key={d.id} className="card-elevated flex items-center gap-3 p-3">
              <div className="flex-1">
                <div className="font-medium">{d.title_tr} — {new Date(d.menu_date).toLocaleDateString("tr-TR")}</div>
                <div className="text-xs text-muted-foreground">{d.is_active ? "Aktif" : "Pasif"} · {formatTL(d.price)}</div>
              </div>
              <button onClick={() => confirm("Silinsin mi?") && del.mutate(d.id)} className="rounded-md border border-red-500/30 p-2 text-red-300"><Trash2 size={14} /></button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* -------- SETTINGS -------- */
function SettingsTab() {
  const qc = useQueryClient();
  const { data: r } = useQuery({ queryKey: ["restaurant"], queryFn: fetchRestaurant });
  const [f, setF] = useState<Partial<Restaurant>>({});
  useEffect(() => { if (r) setF(r); }, [r]);

  const save = useMutation({
    mutationFn: async () => { const { error } = await supabase.from("restaurants").update(f).eq("id", RESTAURANT_ID); if (error) throw error; },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["restaurant"] }); toast.success("Ayarlar güncellendi"); },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="card-elevated max-w-2xl p-5">
      <h3 className="font-display text-xl gold-text">Restoran Ayarları</h3>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <Field label="Restoran adı"><input value={f.name ?? ""} onChange={(e) => setF({ ...f, name: e.target.value })} className={inputCls} /></Field>
        <Field label="Slogan"><input value={f.tagline ?? ""} onChange={(e) => setF({ ...f, tagline: e.target.value })} className={inputCls} /></Field>
        <Field label="Telefon"><input value={f.phone ?? ""} onChange={(e) => setF({ ...f, phone: e.target.value })} className={inputCls} /></Field>
        <Field label="WhatsApp"><input value={f.whatsapp ?? ""} onChange={(e) => setF({ ...f, whatsapp: e.target.value })} className={inputCls} /></Field>
        <Field label="Adres" className="sm:col-span-2"><input value={f.address ?? ""} onChange={(e) => setF({ ...f, address: e.target.value })} className={inputCls} /></Field>
        <Field label="Google Maps linki"><input value={f.maps_url ?? ""} onChange={(e) => setF({ ...f, maps_url: e.target.value })} className={inputCls} /></Field>
        <Field label="Instagram linki"><input value={f.instagram_url ?? ""} onChange={(e) => setF({ ...f, instagram_url: e.target.value })} className={inputCls} /></Field>
        <Field label="Çalışma saatleri"><input value={f.opening_hours ?? ""} onChange={(e) => setF({ ...f, opening_hours: e.target.value })} className={inputCls} /></Field>
        <Field label="Logo URL"><input value={f.logo_url ?? ""} onChange={(e) => setF({ ...f, logo_url: e.target.value })} className={inputCls} /></Field>
        <Field label="Hakkında" className="sm:col-span-2"><textarea rows={3} value={f.about_text ?? ""} onChange={(e) => setF({ ...f, about_text: e.target.value })} className={inputCls} /></Field>
        <div className="sm:col-span-2 flex items-center gap-3">
          <Check label="Restoran açık" checked={!!f.is_open} onChange={(v) => setF({ ...f, is_open: v })} />
        </div>
      </div>
      <div className="mt-5">
        <button onClick={() => save.mutate()} className="btn-gold inline-flex items-center gap-1"><Save size={14} /> Kaydet</button>
      </div>
    </div>
  );
}

/* -------- QR -------- */
function QRTab() {
  const url = typeof window !== "undefined" ? `${window.location.origin}/menu` : "/menu";
  const download = (fmt: "png" | "svg") => {
    if (fmt === "png") {
      const canvas = document.querySelector<HTMLCanvasElement>("#qr-canvas");
      if (!canvas) return;
      const a = document.createElement("a");
      a.download = "hanlaronu-qr.png"; a.href = canvas.toDataURL("image/png"); a.click();
    } else {
      const svg = document.querySelector<SVGSVGElement>("#qr-svg");
      if (!svg) return;
      const s = new XMLSerializer().serializeToString(svg);
      const blob = new Blob([s], { type: "image/svg+xml" });
      const a = document.createElement("a");
      a.download = "hanlaronu-qr.svg"; a.href = URL.createObjectURL(blob); a.click();
    }
  };
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="card-elevated p-6 flex flex-col items-center text-center">
        <div className="font-display text-2xl gold-text">HANLARÖNÜ</div>
        <div className="text-xs italic text-muted-foreground">Çorba • Kahvaltı • Ev Yemekleri</div>
        <div className="mt-4 rounded-xl bg-white p-4">
          <QRCodeCanvas id="qr-canvas" value={url} size={220} bgColor="#ffffff" fgColor="#11100E" level="H" includeMargin />
          <QRCodeSVG id="qr-svg" value={url} size={220} bgColor="#ffffff" fgColor="#11100E" level="H" includeMargin style={{ display: "none" }} />
        </div>
        <div className="mt-3 text-xs text-muted-foreground">Menüyü görüntülemek için QR kodu okutun</div>
        <div className="mt-4 flex gap-2">
          <button onClick={() => download("png")} className="btn-gold inline-flex items-center gap-1"><Download size={14} /> PNG</button>
          <button onClick={() => download("svg")} className="rounded-md border border-border px-3 py-2 text-sm inline-flex items-center gap-1"><Download size={14} /> SVG</button>
          <button onClick={() => window.print()} className="rounded-md border border-border px-3 py-2 text-sm">Yazdır</button>
        </div>
      </div>
      <div className="card-elevated p-5">
        <h3 className="font-display text-xl gold-text">QR Menü Bilgisi</h3>
        <p className="mt-2 text-sm text-muted-foreground">Bu QR kod aşağıdaki URL'e yönlendirir:</p>
        <div className="mt-2 rounded-md border border-border bg-input p-3 font-mono text-xs break-all">{url}</div>
        <p className="mt-4 text-xs text-muted-foreground">QR kodunu masalarınıza yerleştirmek için PNG veya SVG olarak indirebilir, doğrudan tarayıcıdan yazdırabilirsiniz.</p>
      </div>
    </div>
  );
}

/* -------- shared -------- */
const inputCls = "w-full rounded-md border border-border bg-input px-3 py-2 text-sm outline-none focus:border-primary";

function Field({ label, children, required, className }: { label: string; children: React.ReactNode; required?: boolean; className?: string }) {
  return (
    <label className={`block ${className ?? ""}`}>
      <div className="text-xs text-muted-foreground">{label}{required && <span className="text-red-400"> *</span>}</div>
      <div className="mt-1">{children}</div>
    </label>
  );
}

function Check({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-border px-3 py-1.5 text-sm">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="accent-[#D4A441]" />
      {label}
    </label>
  );
}

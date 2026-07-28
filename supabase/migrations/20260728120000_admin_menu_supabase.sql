CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS unaccent;

CREATE OR REPLACE FUNCTION public.tg_set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TABLE IF NOT EXISTS public.categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text UNIQUE NOT NULL,
  sort_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.categories ADD COLUMN IF NOT EXISTS name text;
ALTER TABLE public.categories ADD COLUMN IF NOT EXISTS slug text;
ALTER TABLE public.categories ADD COLUMN IF NOT EXISTS name_tr text;
ALTER TABLE public.categories ADD COLUMN IF NOT EXISTS name_en text;
ALTER TABLE public.categories ADD COLUMN IF NOT EXISTS restaurant_id uuid;
ALTER TABLE public.categories ADD COLUMN IF NOT EXISTS icon text;
ALTER TABLE public.categories ADD COLUMN IF NOT EXISTS sort_order integer NOT NULL DEFAULT 0;
ALTER TABLE public.categories ADD COLUMN IF NOT EXISTS is_active boolean NOT NULL DEFAULT true;
ALTER TABLE public.categories ADD COLUMN IF NOT EXISTS created_at timestamptz NOT NULL DEFAULT now();
ALTER TABLE public.categories ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

CREATE TABLE IF NOT EXISTS public.products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id uuid REFERENCES public.categories(id) ON DELETE RESTRICT,
  name text NOT NULL,
  description text,
  price numeric(10,2),
  image_url text,
  is_available boolean NOT NULL DEFAULT true,
  is_featured boolean NOT NULL DEFAULT false,
  is_spicy boolean NOT NULL DEFAULT false,
  is_vegetarian boolean NOT NULL DEFAULT false,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.products ADD COLUMN IF NOT EXISTS category_id uuid;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS name text;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS name_tr text;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS name_en text;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS description text;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS description_tr text;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS description_en text;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS detailed_description_tr text;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS detailed_description_en text;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS ingredients_tr text;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS ingredients_en text;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS restaurant_id uuid;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS price numeric(10,2);
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS image_url text;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS is_available boolean NOT NULL DEFAULT true;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS is_featured boolean NOT NULL DEFAULT false;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS is_popular boolean NOT NULL DEFAULT false;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS is_new boolean NOT NULL DEFAULT false;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS is_spicy boolean NOT NULL DEFAULT false;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS is_vegetarian boolean NOT NULL DEFAULT false;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS allergens text;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS portion_information text;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS sort_order integer NOT NULL DEFAULT 0;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS created_at timestamptz NOT NULL DEFAULT now();
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

CREATE TABLE IF NOT EXISTS public.restaurant_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_name text NOT NULL DEFAULT 'HANLARÖNÜ',
  subtitle text,
  phone text,
  whatsapp text,
  address text,
  maps_url text,
  instagram_url text,
  opening_hours text,
  is_open boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

UPDATE public.categories
SET
  name = COALESCE(name, name_tr),
  name_tr = COALESCE(name_tr, name),
  slug = COALESCE(slug, lower(regexp_replace(unaccent(COALESCE(name, name_tr, id::text)), '[^a-zA-Z0-9]+', '-', 'g')))
WHERE name IS NULL OR name_tr IS NULL OR slug IS NULL;

UPDATE public.products
SET
  name = COALESCE(name, name_tr),
  name_tr = COALESCE(name_tr, name),
  description = COALESCE(description, description_tr),
  description_tr = COALESCE(description_tr, description)
WHERE name IS NULL OR name_tr IS NULL OR description IS NULL OR description_tr IS NULL;

ALTER TABLE public.categories ALTER COLUMN name SET NOT NULL;
ALTER TABLE public.categories ALTER COLUMN slug SET NOT NULL;
ALTER TABLE public.products ALTER COLUMN name SET NOT NULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'categories_slug_key'
  ) THEN
    ALTER TABLE public.categories ADD CONSTRAINT categories_slug_key UNIQUE (slug);
  END IF;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS products_category_name_unique
ON public.products (category_id, name);

CREATE OR REPLACE FUNCTION public.sync_menu_compat_columns()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF TG_TABLE_NAME = 'categories' THEN
    NEW.name := COALESCE(NULLIF(NEW.name, ''), NEW.name_tr);
    NEW.name_tr := COALESCE(NULLIF(NEW.name_tr, ''), NEW.name);
    NEW.slug := COALESCE(NULLIF(NEW.slug, ''), lower(regexp_replace(unaccent(NEW.name), '[^a-zA-Z0-9]+', '-', 'g')));
  ELSIF TG_TABLE_NAME = 'products' THEN
    NEW.name := COALESCE(NULLIF(NEW.name, ''), NEW.name_tr);
    NEW.name_tr := COALESCE(NULLIF(NEW.name_tr, ''), NEW.name);
    NEW.description := COALESCE(NEW.description, NEW.description_tr);
    NEW.description_tr := COALESCE(NEW.description_tr, NEW.description);
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_categories_sync_menu_compat ON public.categories;
CREATE TRIGGER trg_categories_sync_menu_compat
BEFORE INSERT OR UPDATE ON public.categories
FOR EACH ROW EXECUTE FUNCTION public.sync_menu_compat_columns();

DROP TRIGGER IF EXISTS trg_products_sync_menu_compat ON public.products;
CREATE TRIGGER trg_products_sync_menu_compat
BEFORE INSERT OR UPDATE ON public.products
FOR EACH ROW EXECUTE FUNCTION public.sync_menu_compat_columns();

DROP TRIGGER IF EXISTS trg_restaurant_settings_updated ON public.restaurant_settings;
CREATE TRIGGER trg_restaurant_settings_updated
BEFORE UPDATE ON public.restaurant_settings
FOR EACH ROW EXECUTE FUNCTION public.tg_set_updated_at();

CREATE OR REPLACE FUNCTION public.block_category_delete_with_products()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF EXISTS (SELECT 1 FROM public.products WHERE category_id = OLD.id) THEN
    RAISE EXCEPTION 'İçinde ürün bulunan kategori silinemez.';
  END IF;
  RETURN OLD;
END;
$$;

DROP TRIGGER IF EXISTS trg_block_category_delete_with_products ON public.categories;
CREATE TRIGGER trg_block_category_delete_with_products
BEFORE DELETE ON public.categories
FOR EACH ROW EXECUTE FUNCTION public.block_category_delete_with_products();

ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.restaurant_settings ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON public.categories TO anon, authenticated;
GRANT SELECT ON public.products TO anon, authenticated;
GRANT SELECT ON public.restaurant_settings TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.categories TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.products TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.restaurant_settings TO authenticated;

DROP POLICY IF EXISTS "public read active categories" ON public.categories;
DROP POLICY IF EXISTS "public read categories" ON public.categories;
DROP POLICY IF EXISTS "admin manage categories" ON public.categories;
DROP POLICY IF EXISTS "authenticated manage categories" ON public.categories;
CREATE POLICY "public read active categories"
ON public.categories FOR SELECT TO anon, authenticated
USING (is_active = true);
CREATE POLICY "authenticated manage categories"
ON public.categories FOR ALL TO authenticated
USING (true)
WITH CHECK (true);

DROP POLICY IF EXISTS "public read products" ON public.products;
DROP POLICY IF EXISTS "admin manage products" ON public.products;
DROP POLICY IF EXISTS "authenticated manage products" ON public.products;
CREATE POLICY "public read products"
ON public.products FOR SELECT TO anon, authenticated
USING (true);
CREATE POLICY "authenticated manage products"
ON public.products FOR ALL TO authenticated
USING (true)
WITH CHECK (true);

DROP POLICY IF EXISTS "public read restaurant settings" ON public.restaurant_settings;
DROP POLICY IF EXISTS "authenticated manage restaurant settings" ON public.restaurant_settings;
CREATE POLICY "public read restaurant settings"
ON public.restaurant_settings FOR SELECT TO anon, authenticated
USING (true);
CREATE POLICY "authenticated manage restaurant settings"
ON public.restaurant_settings FOR ALL TO authenticated
USING (true)
WITH CHECK (true);

INSERT INTO public.restaurant_settings (
  id, restaurant_name, subtitle, phone, whatsapp, address, maps_url, instagram_url, opening_hours, is_open
) VALUES (
  '00000000-0000-0000-0000-000000000001',
  'HANLARÖNÜ',
  'Çorba • Kahvaltı • Ev Yemekleri',
  '+90 000 000 00 00',
  '+90 000 000 00 00',
  'Beypazarı, Ankara',
  NULL,
  NULL,
  '7/24',
  true
)
ON CONFLICT (id) DO UPDATE SET
  restaurant_name = EXCLUDED.restaurant_name,
  subtitle = COALESCE(public.restaurant_settings.subtitle, EXCLUDED.subtitle),
  phone = COALESCE(public.restaurant_settings.phone, EXCLUDED.phone),
  whatsapp = COALESCE(public.restaurant_settings.whatsapp, EXCLUDED.whatsapp),
  address = COALESCE(public.restaurant_settings.address, EXCLUDED.address),
  opening_hours = COALESCE(public.restaurant_settings.opening_hours, EXCLUDED.opening_hours);

INSERT INTO public.categories (id, restaurant_id, name, name_tr, name_en, slug, icon, sort_order, is_active) VALUES
  ('10000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000001','Kahvaltılar','Kahvaltılar','Breakfasts','kahvaltilar','Coffee',1,true),
  ('10000000-0000-0000-0000-000000000002','00000000-0000-0000-0000-000000000001','Çorba Çeşitleri','Çorba Çeşitleri','Soups','corba-cesitleri','Soup',2,true),
  ('10000000-0000-0000-0000-000000000003','00000000-0000-0000-0000-000000000001','Yöresel Ürünler','Yöresel Ürünler','Regional Dishes','yoresel-urunler','Utensils',3,true),
  ('10000000-0000-0000-0000-000000000004','00000000-0000-0000-0000-000000000001','Gözlemeler','Gözlemeler','Gozleme','gozlemeler','Wheat',4,true),
  ('10000000-0000-0000-0000-000000000005','00000000-0000-0000-0000-000000000001','Menemen ve Sahandalar','Menemen ve Sahandalar','Menemen & Eggs','menemen-ve-sahandalar','Egg',5,true),
  ('10000000-0000-0000-0000-000000000006','00000000-0000-0000-0000-000000000001','Tatlılar','Tatlılar','Desserts','tatlilar','Cake',6,true),
  ('10000000-0000-0000-0000-000000000007','00000000-0000-0000-0000-000000000001','İçecekler','İçecekler','Drinks','icecekler','CupSoda',7,true),
  ('10000000-0000-0000-0000-000000000008','00000000-0000-0000-0000-000000000001','Günün Menüsü','Günün Menüsü','Daily Menu','gunun-menusu','Star',8,true)
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  name_tr = EXCLUDED.name_tr,
  name_en = EXCLUDED.name_en,
  slug = EXCLUDED.slug,
  icon = EXCLUDED.icon,
  sort_order = EXCLUDED.sort_order,
  is_active = EXCLUDED.is_active;

INSERT INTO public.products (
  restaurant_id, category_id, name, name_tr, description, description_tr, description_en, image_url, price,
  sort_order, is_available, is_featured, is_popular, is_spicy, is_vegetarian
) VALUES
  ('00000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000001','Kahvaltı Tabağı','Kahvaltı Tabağı','Beyaz peynir, kaşar peynir, tulum peynir, tereyağ, bal, reçel, domates, salatalık, biber, haşlanmış yumurta, zeytin.','Beyaz peynir, kaşar peynir, tulum peynir, tereyağ, bal, reçel, domates, salatalık, biber, haşlanmış yumurta, zeytin.','White cheese, kashar cheese, tulum cheese, butter, honey, jam, tomato, cucumber, pepper, boiled egg, olives.','/menu-images/breakfast-plate.png',300,1,true,true,true,false,false),
  ('00000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000001','Serpme Kahvaltı (2 Kişilik)','Serpme Kahvaltı (2 Kişilik)','Sucuklu yumurta - Tereyağ - Kızarmış bazlama - Bal - Kaymak - Tahin - Pekmez - Havuç reçeli - Karadut reçeli - Beyaz peynir - Kaşar peynir - Çörek otlu peynir - Ezme - Beypazarı simidi - Beypazarı kurusu - Siyah ve yeşil zeytin - Söğüş - Yoğurt karma - Ceviz - Kayısı.','Sucuklu yumurta - Tereyağ - Kızarmış bazlama - Bal - Kaymak - Tahin - Pekmez - Havuç reçeli - Karadut reçeli - Beyaz peynir - Kaşar peynir - Çörek otlu peynir - Ezme - Beypazarı simidi - Beypazarı kurusu - Siyah ve yeşil zeytin - Söğüş - Yoğurt karma - Ceviz - Kayısı.','Eggs with Turkish sausage - Butter - Toasted bazlama - Honey - Kaymak - Tahini - Grape molasses - Carrot jam - Black mulberry jam - White cheese - Kashar cheese - Cheese with nigella seeds - Ezme - Beypazarı simit - Beypazarı kurusu - Black and green olives - Fresh sliced vegetables - Yogurt mix - Walnuts - Apricots.','/menu-images/breakfast-spread.png',900,2,true,true,true,false,false),
  ('00000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000001','Beypazarı Yöresel Kahvaltı (2 Kişilik)','Beypazarı Yöresel Kahvaltı (2 Kişilik)','Tarhana çorbası - Yaprak sarma - Soğanlı yumurta - Tereyağlı keşli bazlama - Yoğurt karması - Mumbar içi - Beypazarı simidi - Beypazarı kurusu - Havuç reçeli - Karadut reçeli - Köy tereyağ - Köy peyniri - Kaşar - Bal - Kaymak - Tahin - Acuka - Siyah zeytin - Yeşil zeytin - Söğüş - Ceviz - Kayısı - Pekmez - Çörek otlu peynir - Patates kavurma - Demleme çay.','Tarhana çorbası - Yaprak sarma - Soğanlı yumurta - Tereyağlı keşli bazlama - Yoğurt karması - Mumbar içi - Beypazarı simidi - Beypazarı kurusu - Havuç reçeli - Karadut reçeli - Köy tereyağ - Köy peyniri - Kaşar - Bal - Kaymak - Tahin - Acuka - Siyah zeytin - Yeşil zeytin - Söğüş - Ceviz - Kayısı - Pekmez - Çörek otlu peynir - Patates kavurma - Demleme çay.','Regional breakfast selection.','/menu-images/regional-breakfast.png',1400,3,true,true,true,false,false),
  ('00000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000002','Mercimek Çorbası','Mercimek Çorbası','Geleneksel, sıcak çorba çeşitleri.','Geleneksel, sıcak çorba çeşitleri.','Traditional warm soup selections.','/menu-images/soups.png',100,1,true,false,true,false,true),
  ('00000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000002','Ezogelin Çorbası','Ezogelin Çorbası','Geleneksel, sıcak çorba çeşitleri.','Geleneksel, sıcak çorba çeşitleri.','Traditional warm soup selections.','/menu-images/soups.png',100,2,true,false,false,false,true),
  ('00000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000002','Tarhana Çorbası','Tarhana Çorbası','Geleneksel, sıcak çorba çeşitleri.','Geleneksel, sıcak çorba çeşitleri.','Traditional warm soup selections.','/menu-images/soups.png',100,3,true,false,false,false,true),
  ('00000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000002','Kelle Paça','Kelle Paça','Geleneksel, sıcak çorba çeşitleri.','Geleneksel, sıcak çorba çeşitleri.','Traditional warm soup selections.','/menu-images/soups.png',200,4,true,false,false,false,false),
  ('00000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000002','Ayak Paça','Ayak Paça','Geleneksel, sıcak çorba çeşitleri.','Geleneksel, sıcak çorba çeşitleri.','Traditional warm soup selections.','/menu-images/soups.png',200,5,true,false,false,false,false),
  ('00000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000002','İşkembe Çorbası','İşkembe Çorbası','Geleneksel, sıcak çorba çeşitleri.','Geleneksel, sıcak çorba çeşitleri.','Traditional warm soup selections.','/menu-images/soups.png',200,6,true,false,false,false,false),
  ('00000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000002','Atom Çorbası','Atom Çorbası','Geleneksel, sıcak çorba çeşitleri.','Geleneksel, sıcak çorba çeşitleri.','Traditional warm soup selections.','/menu-images/soups.png',300,7,true,false,false,true,false),
  ('00000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000003','Beypazarı Güveci','Beypazarı Güveci','Beypazarı mutfağından yöresel lezzetler.','Beypazarı mutfağından yöresel lezzetler.','Regional flavors from Beypazarı cuisine.','/menu-images/regional-dishes.png',400,1,true,true,true,false,false),
  ('00000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000003','Yaprak Sarma','Yaprak Sarma','Beypazarı mutfağından yöresel lezzetler.','Beypazarı mutfağından yöresel lezzetler.','Regional flavors from Beypazarı cuisine.','/menu-images/regional-dishes.png',350,2,true,false,false,false,true),
  ('00000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000003','Cimcik','Cimcik','Beypazarı mutfağından yöresel lezzetler.','Beypazarı mutfağından yöresel lezzetler.','Regional flavors from Beypazarı cuisine.','/menu-images/regional-dishes.png',200,3,true,false,false,false,true),
  ('00000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000003','Mumbar İçi','Mumbar İçi','Beypazarı mutfağından yöresel lezzetler.','Beypazarı mutfağından yöresel lezzetler.','Regional flavors from Beypazarı cuisine.','/menu-images/regional-dishes.png',320,4,true,false,false,false,false),
  ('00000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000003','Et Sac Kavurma','Et Sac Kavurma','Beypazarı mutfağından yöresel lezzetler.','Beypazarı mutfağından yöresel lezzetler.','Regional flavors from Beypazarı cuisine.','/menu-images/regional-dishes.png',450,5,true,true,false,false,false),
  ('00000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000003','Tavuk Sac Kavurma','Tavuk Sac Kavurma','Beypazarı mutfağından yöresel lezzetler.','Beypazarı mutfağından yöresel lezzetler.','Regional flavors from Beypazarı cuisine.','/menu-images/regional-dishes.png',250,6,true,false,false,false,false),
  ('00000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000003','Köfte','Köfte','Beypazarı mutfağından yöresel lezzetler.','Beypazarı mutfağından yöresel lezzetler.','Regional flavors from Beypazarı cuisine.','/menu-images/regional-dishes.png',280,7,true,false,true,false,false),
  ('00000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000003','Edirne Ciğeri','Edirne Ciğeri','Beypazarı mutfağından yöresel lezzetler.','Beypazarı mutfağından yöresel lezzetler.','Regional flavors from Beypazarı cuisine.','/menu-images/regional-dishes.png',350,8,true,false,false,false,false),
  ('00000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000003','Kuru Fasulye','Kuru Fasulye','Beypazarı mutfağından yöresel lezzetler.','Beypazarı mutfağından yöresel lezzetler.','Regional flavors from Beypazarı cuisine.','/menu-images/regional-dishes.png',150,9,true,false,true,false,true),
  ('00000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000003','Pilav','Pilav','Beypazarı mutfağından yöresel lezzetler.','Beypazarı mutfağından yöresel lezzetler.','Regional flavors from Beypazarı cuisine.','/menu-images/regional-dishes.png',150,10,true,false,false,false,true),
  ('00000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000003','Alabalık','Alabalık','Beypazarı mutfağından yöresel lezzetler.','Beypazarı mutfağından yöresel lezzetler.','Regional flavors from Beypazarı cuisine.','/menu-images/regional-dishes.png',350,11,true,false,false,false,false),
  ('00000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000004','Sade Gözleme','Sade Gözleme','El açması gözleme çeşitleri.','El açması gözleme çeşitleri.','Hand-rolled gozleme selections.','/menu-images/gozleme.png',50,1,true,false,false,false,true),
  ('00000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000004','Peynirli Gözleme','Peynirli Gözleme','El açması gözleme çeşitleri.','El açması gözleme çeşitleri.','Hand-rolled gozleme selections.','/menu-images/gozleme.png',100,2,true,false,true,false,true),
  ('00000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000004','Patatesli Gözleme','Patatesli Gözleme','El açması gözleme çeşitleri.','El açması gözleme çeşitleri.','Hand-rolled gozleme selections.','/menu-images/gozleme.png',100,3,true,false,false,false,true),
  ('00000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000004','Ispanaklı Gözleme','Ispanaklı Gözleme','El açması gözleme çeşitleri.','El açması gözleme çeşitleri.','Hand-rolled gozleme selections.','/menu-images/gozleme.png',100,4,true,false,false,false,true),
  ('00000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000004','Patlıcanlı Gözleme','Patlıcanlı Gözleme','El açması gözleme çeşitleri.','El açması gözleme çeşitleri.','Hand-rolled gozleme selections.','/menu-images/gozleme.png',100,5,true,false,false,false,true),
  ('00000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000004','Kaşarlı Gözleme','Kaşarlı Gözleme','El açması gözleme çeşitleri.','El açması gözleme çeşitleri.','Hand-rolled gozleme selections.','/menu-images/gozleme.png',150,6,true,false,false,false,true),
  ('00000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000004','Kıymalı Gözleme','Kıymalı Gözleme','El açması gözleme çeşitleri.','El açması gözleme çeşitleri.','Hand-rolled gozleme selections.','/menu-images/gozleme.png',150,7,true,false,true,false,false),
  ('00000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000004','Karışık Gözleme','Karışık Gözleme','El açması gözleme çeşitleri.','El açması gözleme çeşitleri.','Hand-rolled gozleme selections.','/menu-images/gozleme.png',180,8,true,false,false,false,false),
  ('00000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000005','Sade Omlet','Sade Omlet','Tavada hazırlanan kahvaltılık lezzetler.','Tavada hazırlanan kahvaltılık lezzetler.','Breakfast favorites prepared in the pan.','/menu-images/eggs.png',100,1,true,false,false,false,true),
  ('00000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000005','Kaşarlı Omlet','Kaşarlı Omlet','Tavada hazırlanan kahvaltılık lezzetler.','Tavada hazırlanan kahvaltılık lezzetler.','Breakfast favorites prepared in the pan.','/menu-images/eggs.png',160,2,true,false,false,false,true),
  ('00000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000005','Peynirli Omlet','Peynirli Omlet','Tavada hazırlanan kahvaltılık lezzetler.','Tavada hazırlanan kahvaltılık lezzetler.','Breakfast favorites prepared in the pan.','/menu-images/eggs.png',160,3,true,false,false,false,true),
  ('00000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000005','Sahanda Yumurta','Sahanda Yumurta','Tavada hazırlanan kahvaltılık lezzetler.','Tavada hazırlanan kahvaltılık lezzetler.','Breakfast favorites prepared in the pan.','/menu-images/eggs.png',100,4,true,false,false,false,true),
  ('00000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000005','Sucuklu Yumurta','Sucuklu Yumurta','Tavada hazırlanan kahvaltılık lezzetler.','Tavada hazırlanan kahvaltılık lezzetler.','Breakfast favorites prepared in the pan.','/menu-images/eggs.png',180,5,true,false,true,false,false),
  ('00000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000005','Kaşarlı Yumurta','Kaşarlı Yumurta','Tavada hazırlanan kahvaltılık lezzetler.','Tavada hazırlanan kahvaltılık lezzetler.','Breakfast favorites prepared in the pan.','/menu-images/eggs.png',180,6,true,false,false,false,true),
  ('00000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000005','Menemen','Menemen','Tavada hazırlanan kahvaltılık lezzetler.','Tavada hazırlanan kahvaltılık lezzetler.','Breakfast favorites prepared in the pan.','/menu-images/eggs.png',150,7,true,false,true,false,true),
  ('00000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000005','Sucuklu Menemen','Sucuklu Menemen','Tavada hazırlanan kahvaltılık lezzetler.','Tavada hazırlanan kahvaltılık lezzetler.','Breakfast favorites prepared in the pan.','/menu-images/eggs.png',200,8,true,false,true,false,false),
  ('00000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000005','Kaşarlı Menemen','Kaşarlı Menemen','Tavada hazırlanan kahvaltılık lezzetler.','Tavada hazırlanan kahvaltılık lezzetler.','Breakfast favorites prepared in the pan.','/menu-images/eggs.png',200,9,true,false,false,false,true),
  ('00000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000006','Ev Baklavası','Ev Baklavası','Yemeğin ardından tatlı bir kapanış.','Yemeğin ardından tatlı bir kapanış.','A sweet finish after the meal.','/menu-images/desserts.png',220,1,true,true,true,false,true),
  ('00000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000006','Höşmerim','Höşmerim','Yemeğin ardından tatlı bir kapanış.','Yemeğin ardından tatlı bir kapanış.','A sweet finish after the meal.','/menu-images/desserts.png',250,2,true,true,false,false,true),
  ('00000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000006','Künefe','Künefe','Yemeğin ardından tatlı bir kapanış.','Yemeğin ardından tatlı bir kapanış.','A sweet finish after the meal.','/menu-images/desserts.png',NULL,3,true,false,false,false,true),
  ('00000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000007','Çay','Çay','Sıcak ve soğuk içecek seçenekleri.','Sıcak ve soğuk içecek seçenekleri.','Hot and cold drink options.','/menu-images/drinks.png',30,1,true,false,true,false,true),
  ('00000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000007','Kahve','Kahve','Sıcak ve soğuk içecek seçenekleri.','Sıcak ve soğuk içecek seçenekleri.','Hot and cold drink options.','/menu-images/drinks.png',100,2,true,false,false,false,true),
  ('00000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000007','Filtre Kahve','Filtre Kahve','Sıcak ve soğuk içecek seçenekleri.','Sıcak ve soğuk içecek seçenekleri.','Hot and cold drink options.','/menu-images/drinks.png',150,3,true,false,false,false,true),
  ('00000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000007','Nescafe','Nescafe','Sıcak ve soğuk içecek seçenekleri.','Sıcak ve soğuk içecek seçenekleri.','Hot and cold drink options.','/menu-images/drinks.png',100,4,true,false,false,false,true),
  ('00000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000007','Ayran','Ayran','Sıcak ve soğuk içecek seçenekleri.','Sıcak ve soğuk içecek seçenekleri.','Hot and cold drink options.','/menu-images/drinks.png',50,5,true,false,true,false,true),
  ('00000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000007','Limonata','Limonata','Sıcak ve soğuk içecek seçenekleri.','Sıcak ve soğuk içecek seçenekleri.','Hot and cold drink options.','/menu-images/drinks.png',100,6,true,false,false,false,true),
  ('00000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000007','Meyve Suyu','Meyve Suyu','Sıcak ve soğuk içecek seçenekleri.','Sıcak ve soğuk içecek seçenekleri.','Hot and cold drink options.','/menu-images/drinks.png',80,7,true,false,false,false,true),
  ('00000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000007','Soda','Soda','Sıcak ve soğuk içecek seçenekleri.','Sıcak ve soğuk içecek seçenekleri.','Hot and cold drink options.','/menu-images/drinks.png',20,8,true,false,false,false,true),
  ('00000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000007','Su','Su','Sıcak ve soğuk içecek seçenekleri.','Sıcak ve soğuk içecek seçenekleri.','Hot and cold drink options.','/menu-images/drinks.png',20,9,true,false,false,false,true)
ON CONFLICT (category_id, name) DO UPDATE SET
  name_tr = COALESCE(public.products.name_tr, EXCLUDED.name_tr),
  description = COALESCE(public.products.description, EXCLUDED.description),
  description_tr = COALESCE(public.products.description_tr, EXCLUDED.description_tr),
  description_en = COALESCE(public.products.description_en, EXCLUDED.description_en),
  image_url = COALESCE(public.products.image_url, EXCLUDED.image_url),
  price = COALESCE(public.products.price, EXCLUDED.price),
  sort_order = COALESCE(public.products.sort_order, EXCLUDED.sort_order),
  is_available = public.products.is_available,
  is_featured = public.products.is_featured,
  is_popular = public.products.is_popular,
  is_spicy = public.products.is_spicy,
  is_vegetarian = public.products.is_vegetarian;

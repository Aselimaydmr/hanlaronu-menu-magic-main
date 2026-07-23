
-- Roles
CREATE TYPE public.app_role AS ENUM ('admin');

CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role app_role NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;

CREATE POLICY "user can read own roles" ON public.user_roles FOR SELECT TO authenticated USING (auth.uid() = user_id);

-- updated_at helper
CREATE OR REPLACE FUNCTION public.tg_set_updated_at() RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;

-- Restaurants (single row for this app, but modeled as table)
CREATE TABLE public.restaurants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  tagline TEXT,
  logo_url TEXT,
  phone TEXT,
  whatsapp TEXT,
  address TEXT,
  maps_url TEXT,
  instagram_url TEXT,
  opening_hours TEXT,
  is_open BOOLEAN NOT NULL DEFAULT true,
  primary_color TEXT DEFAULT '#D4A441',
  about_text TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.restaurants TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.restaurants TO authenticated;
GRANT ALL ON public.restaurants TO service_role;
ALTER TABLE public.restaurants ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public read restaurants" ON public.restaurants FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "admin manage restaurants" ON public.restaurants FOR ALL TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE TRIGGER trg_restaurants_updated BEFORE UPDATE ON public.restaurants FOR EACH ROW EXECUTE FUNCTION public.tg_set_updated_at();

-- Categories
CREATE TABLE public.categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id UUID NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  name_tr TEXT NOT NULL,
  name_en TEXT,
  icon TEXT,
  sort_order INT NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.categories TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.categories TO authenticated;
GRANT ALL ON public.categories TO service_role;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public read active categories" ON public.categories FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "admin manage categories" ON public.categories FOR ALL TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE TRIGGER trg_categories_updated BEFORE UPDATE ON public.categories FOR EACH ROW EXECUTE FUNCTION public.tg_set_updated_at();

-- Products
CREATE TABLE public.products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id UUID NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  category_id UUID REFERENCES public.categories(id) ON DELETE SET NULL,
  name_tr TEXT NOT NULL,
  name_en TEXT,
  description_tr TEXT,
  description_en TEXT,
  detailed_description_tr TEXT,
  detailed_description_en TEXT,
  ingredients_tr TEXT,
  ingredients_en TEXT,
  price NUMERIC(10,2),
  image_url TEXT,
  is_available BOOLEAN NOT NULL DEFAULT true,
  is_featured BOOLEAN NOT NULL DEFAULT false,
  is_popular BOOLEAN NOT NULL DEFAULT false,
  is_new BOOLEAN NOT NULL DEFAULT false,
  is_spicy BOOLEAN NOT NULL DEFAULT false,
  is_vegetarian BOOLEAN NOT NULL DEFAULT false,
  allergens TEXT,
  portion_information TEXT,
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.products TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.products TO authenticated;
GRANT ALL ON public.products TO service_role;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public read products" ON public.products FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "admin manage products" ON public.products FOR ALL TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE TRIGGER trg_products_updated BEFORE UPDATE ON public.products FOR EACH ROW EXECUTE FUNCTION public.tg_set_updated_at();

-- Daily menus
CREATE TABLE public.daily_menus (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id UUID NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  title_tr TEXT NOT NULL,
  title_en TEXT,
  description_tr TEXT,
  description_en TEXT,
  price NUMERIC(10,2),
  menu_date DATE NOT NULL DEFAULT CURRENT_DATE,
  is_active BOOLEAN NOT NULL DEFAULT true,
  product_ids UUID[] DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.daily_menus TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.daily_menus TO authenticated;
GRANT ALL ON public.daily_menus TO service_role;
ALTER TABLE public.daily_menus ENABLE ROW LEVEL SECURITY;
CREATE POLICY "public read daily menus" ON public.daily_menus FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "admin manage daily menus" ON public.daily_menus FOR ALL TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE TRIGGER trg_daily_menus_updated BEFORE UPDATE ON public.daily_menus FOR EACH ROW EXECUTE FUNCTION public.tg_set_updated_at();

-- Seed restaurant
INSERT INTO public.restaurants (id, name, tagline, phone, whatsapp, address, opening_hours, is_open, about_text)
VALUES (
  '00000000-0000-0000-0000-000000000001',
  'HANLARÖNÜ',
  'Çorba • Kahvaltı • Ev Yemekleri',
  '+90 000 000 00 00',
  '+90 000 000 00 00',
  'Beypazarı, Ankara',
  '07:00 - 22:00',
  true,
  'Geleneksel Beypazarı lezzetlerini keşfedin. Ev yapımı yemekler, kahvaltı çeşitleri ve yöresel tatlar sizi bekliyor.'
);

-- Seed categories
INSERT INTO public.categories (id, restaurant_id, name_tr, name_en, icon, sort_order) VALUES
  ('10000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000001','Kahvaltılar','Breakfasts','Coffee',1),
  ('10000000-0000-0000-0000-000000000002','00000000-0000-0000-0000-000000000001','Çorba Çeşitleri','Soups','Soup',2),
  ('10000000-0000-0000-0000-000000000003','00000000-0000-0000-0000-000000000001','Yöresel Ürünler','Regional Dishes','Utensils',3),
  ('10000000-0000-0000-0000-000000000004','00000000-0000-0000-0000-000000000001','Gözlemeler','Gozleme','Wheat',4),
  ('10000000-0000-0000-0000-000000000005','00000000-0000-0000-0000-000000000001','Menemen ve Sahandalar','Menemen & Eggs','Egg',5),
  ('10000000-0000-0000-0000-000000000006','00000000-0000-0000-0000-000000000001','Tatlılar','Desserts','Cake',6),
  ('10000000-0000-0000-0000-000000000007','00000000-0000-0000-0000-000000000001','İçecekler','Drinks','CupSoda',7),
  ('10000000-0000-0000-0000-000000000008','00000000-0000-0000-0000-000000000001','Günün Menüsü','Daily Menu','Star',8);

-- Seed products
INSERT INTO public.products (restaurant_id, category_id, name_tr, price, sort_order, is_featured, is_popular) VALUES
  ('00000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000001','Kahvaltı Tabağı',300,1,true,true),
  ('00000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000001','Serpme Kahvaltı (2 Kişilik)',900,2,true,true),
  ('00000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000001','Beypazarı Yöresel Kahvaltı (2 Kişilik)',1400,3,true,true),

  ('00000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000002','Mercimek Çorbası',100,1,false,true),
  ('00000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000002','Ezogelin Çorbası',100,2,false,false),
  ('00000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000002','Tarhana Çorbası',100,3,false,false),
  ('00000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000002','Kelle Paça',200,4,false,false),
  ('00000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000002','Ayak Paça',200,5,false,false),
  ('00000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000002','İşkembe Çorbası',200,6,false,false),
  ('00000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000002','Atom Çorbası',300,7,false,false),

  ('00000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000003','Beypazarı Güveci',400,1,true,true),
  ('00000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000003','Yaprak Sarma',350,2,false,false),
  ('00000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000003','Cimcik',200,3,false,false),
  ('00000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000003','Mumbar İçi',320,4,false,false),
  ('00000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000003','Et Sac Kavurma',450,5,true,false),
  ('00000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000003','Tavuk Sac Kavurma',250,6,false,false),
  ('00000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000003','Köfte',280,7,false,true),
  ('00000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000003','Edirne Ciğeri',350,8,false,false),
  ('00000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000003','Kuru Fasulye',150,9,false,true),
  ('00000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000003','Pilav',150,10,false,false),
  ('00000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000003','Alabalık',350,11,false,false),

  ('00000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000004','Sade Gözleme',50,1,false,false),
  ('00000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000004','Peynirli Gözleme',100,2,false,true),
  ('00000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000004','Patatesli Gözleme',100,3,false,false),
  ('00000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000004','Ispanaklı Gözleme',100,4,false,false),
  ('00000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000004','Patlıcanlı Gözleme',100,5,false,false),
  ('00000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000004','Kaşarlı Gözleme',150,6,false,false),
  ('00000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000004','Kıymalı Gözleme',150,7,false,true),
  ('00000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000004','Karışık Gözleme',180,8,false,false),

  ('00000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000005','Sade Omlet',100,1,false,false),
  ('00000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000005','Kaşarlı Omlet',160,2,false,false),
  ('00000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000005','Peynirli Omlet',160,3,false,false),
  ('00000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000005','Sahanda Yumurta',100,4,false,false),
  ('00000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000005','Sucuklu Yumurta',180,5,false,true),
  ('00000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000005','Kaşarlı Yumurta',180,6,false,false),
  ('00000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000005','Menemen',150,7,false,true),
  ('00000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000005','Sucuklu Menemen',200,8,false,true),
  ('00000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000005','Kaşarlı Menemen',200,9,false,false),

  ('00000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000006','Ev Baklavası',220,1,true,true),
  ('00000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000006','Höşmerim',250,2,true,false),
  ('00000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000006','Künefe',NULL,3,false,false),

  ('00000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000007','Çay',30,1,false,true),
  ('00000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000007','Kahve',100,2,false,false),
  ('00000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000007','Filtre Kahve',150,3,false,false),
  ('00000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000007','Nescafe',100,4,false,false),
  ('00000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000007','Ayran',50,5,false,true),
  ('00000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000007','Limonata',100,6,false,false),
  ('00000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000007','Meyve Suyu',80,7,false,false),
  ('00000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000007','Soda',20,8,false,false),
  ('00000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000007','Su',20,9,false,false);

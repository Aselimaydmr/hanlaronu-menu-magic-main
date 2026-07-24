UPDATE public.products
SET image_url = CASE
  WHEN name_tr = 'Kahvaltı Tabağı' THEN '/menu-images/breakfast-plate.png'
  WHEN name_tr = 'Serpme Kahvaltı (2 Kişilik)' THEN '/menu-images/breakfast-spread.png'
  WHEN name_tr = 'Beypazarı Yöresel Kahvaltı (2 Kişilik)' THEN '/menu-images/regional-breakfast.png'
  WHEN category_id = '10000000-0000-0000-0000-000000000001' THEN '/menu-images/breakfast-spread.png'
  WHEN category_id = '10000000-0000-0000-0000-000000000002' THEN '/menu-images/soups.png'
  WHEN category_id = '10000000-0000-0000-0000-000000000003' THEN '/menu-images/regional-dishes.png'
  WHEN category_id = '10000000-0000-0000-0000-000000000004' THEN '/menu-images/gozleme.png'
  WHEN category_id = '10000000-0000-0000-0000-000000000005' THEN '/menu-images/eggs.png'
  WHEN category_id = '10000000-0000-0000-0000-000000000006' THEN '/menu-images/desserts.png'
  WHEN category_id = '10000000-0000-0000-0000-000000000007' THEN '/menu-images/drinks.png'
  ELSE image_url
END
WHERE restaurant_id = '00000000-0000-0000-0000-000000000001';

UPDATE public.products
SET
  description_tr = 'Beyaz peynir, kaşar peynir, tulum peynir, tereyağ, bal, reçel, domates, salatalık, biber, haşlanmış yumurta, zeytin.',
  description_en = 'White cheese, kashar cheese, tulum cheese, butter, honey, jam, tomato, cucumber, pepper, boiled egg, olives.'
WHERE restaurant_id = '00000000-0000-0000-0000-000000000001'
  AND name_tr = 'Kahvaltı Tabağı';

UPDATE public.products
SET
  description_tr = 'Sucuklu yumurta - Tereyağ - Kızarmış bazlama - Bal - Kaymak - Tahin - Pekmez - Havuç reçeli - Karadut reçeli - Beyaz peynir - Kaşar peynir - Çörek otlu peynir - Ezme - Beypazarı simidi - Beypazarı kurusu - Siyah ve yeşil zeytin - Söğüş - Yoğurt karması - Ceviz - Kayısı.',
  description_en = 'Eggs with Turkish sausage - Butter - Toasted bazlama - Honey - Kaymak - Tahini - Grape molasses - Carrot jam - Black mulberry jam - White cheese - Kashar cheese - Cheese with nigella seeds - Ezme - Beypazarı simit - Beypazarı kurusu - Black and green olives - Fresh sliced vegetables - Yogurt mix - Walnuts - Apricots.'
WHERE restaurant_id = '00000000-0000-0000-0000-000000000001'
  AND name_tr = 'Serpme Kahvaltı (2 Kişilik)';

UPDATE public.products
SET
  description_tr = 'Tarhana çorbası - Yaprak sarma - Soğanlı yumurta - Tereyağlı keşli bazlama - Yoğurt karması - Mumbar içi - Beypazarı simidi - Beypazarı kurusu - Havuç reçeli - Karadut reçeli - Köy tereyağ - Köy peyniri - Kaşar - Bal - Kaymak - Tahin - Acuka - Siyah zeytin - Yeşil zeytin - Söğüş - Ceviz - Kayısı - Pekmez - Çörek otlu peynir - Patates kavurma - Demleme çay.',
  description_en = 'Tarhana soup - Stuffed vine leaves - Eggs with onion - Bazlama with butter and keş cheese - Yogurt mix - Mumbar içi - Beypazarı simit - Beypazarı kurusu - Carrot jam - Black mulberry jam - Village butter - Village cheese - Kashar - Honey - Kaymak - Tahini - Acuka - Black olives - Green olives - Fresh sliced vegetables - Walnuts - Apricots - Grape molasses - Cheese with nigella seeds - Fried potatoes - Brewed tea.'
WHERE restaurant_id = '00000000-0000-0000-0000-000000000001'
  AND name_tr = 'Beypazarı Yöresel Kahvaltı (2 Kişilik)';

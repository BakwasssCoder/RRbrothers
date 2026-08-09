-- ============================================================================
-- RR BROTHERS — seed: categories, category attribute schemas, CMS defaults,
-- demo catalogue.  Safe to re-run.
-- ============================================================================

insert into site_settings (id, brand_name, tagline, email, phone, whatsapp, instagram,
  announcement_text, announcement_url)
values (true,'RR BROTHERS','TIME. SCENT. STYLE.','contact@jinzoo.in','+91 00000 00000','+910000000000',
  'https://instagram.com/rrbrothers','FREE SHIPPING ABOVE ₹999','/shop')
on conflict (id) do update set brand_name = excluded.brand_name, tagline = excluded.tagline;

-- ------------------------------------------------------------ categories ---
insert into categories (name, slug, kind, tagline, sort_order, show_in_nav) values
  ('Watches','watches','watch','Built around every second.',1,true),
  ('Fragrance','fragrance','perfume','Leave something behind.',2,true),
  ('Attar','attar','attar','Fragrance with a soul.',3,true),
  ('Eyewear','eyewear','eyewear','Finish the look.',4,true),
  ('Accessories','accessories','accessory','The details do the talking.',5,true),
  ('Grooming','grooming','generic','Sharp, head to toe.',6,false),
  ('Gifting','gifting','generic','Give something they keep.',7,true)
on conflict (slug) do nothing;

-- subcategories
with p as (select id, slug from categories)
insert into categories (parent_id, name, slug, kind, sort_order)
select p.id, x.name, x.slug, x.kind, x.ord from p join (values
  ('watches','Automatic','watches-automatic','watch',1),
  ('watches','Quartz','watches-quartz','watch',2),
  ('watches','Chronograph','watches-chronograph','watch',3),
  ('watches','Minimal','watches-minimal','watch',4),
  ('watches','Luxury','watches-luxury','watch',5),
  ('fragrance','Perfume','fragrance-perfume','perfume',1),
  ('fragrance','Oud','fragrance-oud','perfume',2),
  ('fragrance','Body Mist','fragrance-mist','perfume',3),
  ('attar','Oud Attar','attar-oud','attar',1),
  ('attar','Musk Attar','attar-musk','attar',2),
  ('attar','Rose Attar','attar-rose','attar',3),
  ('eyewear','Aviator','eyewear-aviator','eyewear',1),
  ('eyewear','Wayfarer','eyewear-wayfarer','eyewear',2),
  ('eyewear','Round','eyewear-round','eyewear',3),
  ('accessories','Wallets','accessories-wallets','accessory',1),
  ('accessories','Belts','accessories-belts','accessory',2),
  ('accessories','Bracelets','accessories-bracelets','accessory',3),
  ('accessories','Card Holders','accessories-cardholders','accessory',4)
) as x(parent_slug,name,slug,kind,ord) on p.slug = x.parent_slug
on conflict (slug) do nothing;

-- ------------------------------------------- dynamic attribute schemas -----
-- These rows are what make the platform extensible: add a category + a few
-- rows here (from the admin panel) and the product form, spec panel and
-- filters all appear automatically. No code change.
with c as (select id, slug from categories)
insert into category_attributes (category_id, key, label, type, options, group_name, is_filterable, show_on_card, sort_order)
select c.id, a.key, a.label, a.type::attribute_type, a.options, a.grp, a.filt, a.card, a.ord
from c join (values
  -- WATCH
  ('watches','movement','Movement','select', array['Automatic','Quartz','Chronograph','Solar','Mechanical'],'Movement',true,true,1),
  ('watches','case_material','Case Material','select', array['Stainless Steel','Titanium','Brass','Alloy','Ceramic'],'Case',true,false,2),
  ('watches','case_size','Case Size','select', array['36mm','38mm','40mm','41mm','42mm','44mm'],'Case',true,false,3),
  ('watches','dial_color','Dial Colour','select', array['Black','White','Blue','Green','Silver','Champagne','Grey'],'Dial',true,false,4),
  ('watches','strap','Strap','select', array['Leather','Steel Bracelet','Silicone','Nylon','Mesh'],'Strap',true,false,5),
  ('watches','water_resistance','Water Resistance','select', array['30m','50m','100m','200m'],'Technical',true,false,6),
  ('watches','glass','Glass','select', array['Mineral','Sapphire','Hardlex'],'Technical',false,false,7),
  ('watches','gender','Gender','select', array['Men','Women','Unisex'],'Fit',true,false,8),
  -- PERFUME
  ('fragrance','fragrance_family','Fragrance Family','select', array['Woody','Oud','Fresh','Citrus','Floral','Sweet','Spicy','Musky','Oriental'],'Profile',true,true,1),
  ('fragrance','concentration','Concentration','select', array['Eau de Toilette','Eau de Parfum','Parfum','Extrait'],'Profile',true,false,2),
  ('fragrance','top_notes','Top Notes','multiselect', array['Bergamot','Lemon','Pink Pepper','Apple','Grapefruit','Cardamom','Saffron'],'Pyramid',false,false,3),
  ('fragrance','heart_notes','Heart Notes','multiselect', array['Rose','Jasmine','Oud','Lavender','Geranium','Cinnamon','Violet'],'Pyramid',false,false,4),
  ('fragrance','base_notes','Base Notes','multiselect', array['Musk','Amber','Sandalwood','Vanilla','Patchouli','Leather','Tonka Bean'],'Pyramid',false,false,5),
  ('fragrance','longevity','Longevity','select', array['4-6 hrs','6-8 hrs','8-12 hrs','12+ hrs'],'Performance',true,false,6),
  ('fragrance','sillage','Sillage','select', array['Intimate','Moderate','Strong','Enormous'],'Performance',true,false,7),
  ('fragrance','occasion','Occasion','multiselect', array['Daily','Office','Evening','Party','Wedding','Festive'],'Performance',true,false,8),
  ('fragrance','gender','Gender','select', array['Men','Women','Unisex'],'Profile',true,false,9),
  -- ATTAR
  ('attar','fragrance_family','Fragrance Family','select', array['Oud','Musk','Rose','Sandal','Amber','Floral','Traditional'],'Profile',true,true,1),
  ('attar','attar_type','Type','select', array['Alcohol-Free Oil','Concentrated Oil','Dehn Al Oud'],'Profile',true,false,2),
  ('attar','notes','Notes','multiselect', array['Oud','Rose','Musk','Saffron','Sandalwood','Amber','Kewra','Mitti'],'Profile',false,false,3),
  ('attar','longevity','Longevity','select', array['6-8 hrs','8-12 hrs','12+ hrs','24 hrs'],'Performance',true,false,4),
  ('attar','season','Season','multiselect', array['Summer','Winter','Monsoon','All Season'],'Performance',true,false,5),
  ('attar','origin','Origin','text', array[]::text[],'Heritage',false,false,6),
  -- EYEWEAR
  ('eyewear','frame_shape','Frame Shape','select', array['Aviator','Wayfarer','Round','Square','Oversized','Cat Eye','Sport'],'Frame',true,true,1),
  ('eyewear','frame_material','Frame Material','select', array['Metal','Acetate','TR90','Titanium','Polycarbonate'],'Frame',true,false,2),
  ('eyewear','frame_color','Frame Colour','select', array['Black','Gold','Silver','Gunmetal','Tortoise','Brown'],'Frame',true,false,3),
  ('eyewear','lens_color','Lens Colour','select', array['Black','Brown','Green','Blue','Mirrored','Gradient'],'Lens',true,false,4),
  ('eyewear','polarized','Polarized','boolean', array[]::text[],'Lens',true,false,5),
  ('eyewear','uv_protection','UV Protection','select', array['UV400','UV380','Standard'],'Lens',true,false,6),
  ('eyewear','gender','Gender','select', array['Men','Women','Unisex'],'Fit',true,false,7),
  -- ACCESSORIES
  ('accessories','material','Material','select', array['Genuine Leather','PU Leather','Canvas','Steel','Alloy'],'Craft',true,true,1),
  ('accessories','color','Colour','select', array['Black','Brown','Tan','Navy','Grey'],'Craft',true,false,2),
  ('accessories','acc_type','Type','select', array['Bifold','Trifold','Card Holder','Reversible Belt','Bracelet','Keychain'],'Craft',true,false,3)
) as a(cat_slug,key,label,type,options,grp,filt,card,ord) on c.slug = a.cat_slug
on conflict (category_id, key) do nothing;

-- ------------------------------------------------------------ homepage -----
insert into homepage_sections (key, kicker, title, subtitle, cta_label, cta_url, sort_order, is_enabled, config) values
 ('hero','ISSUE #001','OWN YOUR MOMENT.','Time. Scent. Style. — three signatures, one house.','EXPLORE RR BROTHERS','/shop',1,true,
  '{"cta2_label":"SHOP NEW ARRIVALS","cta2_url":"/new"}'),
 ('shop_world','THE FOUR HOUSES','SHOP THE WORLD',null,null,null,2,true,
  '{"tiles":[
    {"label":"TIME","title":"Watches","copy":"Built around every second.","cta":"EXPLORE WATCHES","url":"/c/watches"},
    {"label":"SCENT","title":"Perfume","copy":"Leave something behind.","cta":"EXPLORE PERFUME","url":"/c/fragrance"},
    {"label":"TRADITION","title":"Attar","copy":"Fragrance with a soul.","cta":"EXPLORE ATTAR","url":"/c/attar"},
    {"label":"STYLE","title":"Eyewear & More","copy":"Finish the look.","cta":"EXPLORE STYLE","url":"/c/eyewear"}]}'),
 ('featured','CURATED','THE RR BROTHERS EDIT','Hand-picked pieces from the current issue.','VIEW ALL','/shop',3,true,'{"limit":8}'),
 ('watches','CASE FILE 01','TIME, YOUR WAY.','Automatic, quartz, chronograph — a movement for every kind of day.','ENTER THE WATCH EDIT','/c/watches',4,true,'{"limit":4}'),
 ('fragrance','CASE FILE 02','THE FRAGRANCE HOUSE','Built in three acts: top, heart, base.','ENTER THE HOUSE','/c/fragrance',5,true,'{"limit":4}'),
 ('attar','CASE FILE 03','THE ATTAR ARCHIVE','Alcohol-free oils, pressed the old way.','OPEN THE ARCHIVE','/c/attar',6,true,'{"limit":4}'),
 ('eyewear','CASE FILE 04','THE STYLE EDIT','Frames that finish the sentence.','SHOP EYEWEAR','/c/eyewear',7,true,'{"limit":4}'),
 ('new','JUST DROPPED','NEW ARRIVALS','Fresh into the vault this week.','SEE EVERYTHING NEW','/new',8,true,'{"limit":8}'),
 ('best','PROVEN','BEST SELLERS','Ranked by what actually leaves the shelf.','SHOP BEST SELLERS','/shop?sort=popular',9,true,'{"limit":8}'),
 ('giftsets','THE GIFT EDIT','GIVE SOMETHING THEY KEEP','Curated bundles, wrapped and ready.','EXPLORE GIFTING','/gifting',10,true,'{"limit":3}'),
 ('story','THE HOUSE','RR BROTHERS','We started with one idea: that the things you wear every day should feel like they were chosen, not bought. A watch marks your time. A fragrance marks the room. The rest is detail — and detail is the whole point.','READ THE STORY','/about',11,true,'{}'),
 ('trust',null,'WHY RR BROTHERS',null,null,null,12,true,
  '{"items":[
    {"title":"Authentic Products","copy":"Sourced and quality-checked in-house."},
    {"title":"Secure Payments","copy":"Encrypted checkout, verified server-side."},
    {"title":"Fast Shipping","copy":"Dispatched within 24-48 hours."},
    {"title":"Easy Returns","copy":"7-day no-drama return window."},
    {"title":"Quality Checked","copy":"Every piece inspected before it ships."},
    {"title":"Real Support","copy":"WhatsApp us. A human replies."}]}'),
 ('reviews','WORD OF MOUTH','WHAT PEOPLE SAY',null,null,null,13,true,'{"limit":6}'),
 ('newsletter','JOIN THE HOUSE','ENTER THE RR BROTHERS WORLD','Early drops, private editions, and the occasional discount. No noise.','SUBSCRIBE',null,14,true,'{"offer":"10% off your first order"}')
on conflict (key) do nothing;

insert into banners (title, kicker, headline, subheadline, cta_label, cta_url, cta2_label, cta2_url, position, priority, is_active)
values ('Launch Hero','ISSUE #001','OWN YOUR MOMENT.','Time. Scent. Style.','EXPLORE RR BROTHERS','/shop','SHOP NEW ARRIVALS','/new','hero',10,true)
on conflict do nothing;

insert into collections (name, slug, description, display_order, is_featured) values
 ('The Night Edit','the-night-edit','For nights that don''t end early.',1,true),
 ('The Gentleman','the-gentleman','Quiet pieces that speak first.',2,true),
 ('The Everyday Edit','the-everyday-edit','Built for the Tuesday version of you.',3,false),
 ('Signature Collection','signature-collection','The pieces the house is known for.',4,true)
on conflict (slug) do nothing;

insert into coupons (code, description, discount_type, discount_value, min_order_value, max_discount, per_user_limit, is_active)
values ('RR10','10% off your first order','percentage',10,999,500,1,true),
       ('HOUSE500','₹500 off above ₹2999','fixed',500,2999,null,2,true)
on conflict (code) do nothing;

-- ---------------------------------------------------------- demo products --
-- Replace with real RR BROTHERS inventory from the admin panel.
do $$
declare
  c_watch uuid; c_perf uuid; c_attar uuid; c_eye uuid; c_acc uuid; pid uuid;
begin
  select id into c_watch from categories where slug='watches';
  select id into c_perf  from categories where slug='fragrance';
  select id into c_attar from categories where slug='attar';
  select id into c_eye   from categories where slug='eyewear';
  select id into c_acc   from categories where slug='accessories';

  -- ---- watches
  for pid in
    select * from (values
      ('Meridian Automatic 41','meridian-automatic-41'),
      ('Nocturne Chronograph','nocturne-chronograph'),
      ('Archive Minimal 38','archive-minimal-38'),
      ('Brass Field Quartz','brass-field-quartz')
    ) v(n,s) limit 0 loop end loop;

  insert into products (name, slug, sku, category_id, short_description, story, description, mrp, price, sale_price,
                        attributes, tags, status, is_featured, is_new_arrival, published_at, warranty, included_items)
  values
   ('Meridian Automatic 41','meridian-automatic-41','RR-W-001',c_watch,'Automatic · 41mm · Sapphire',
    'Designed for the hours nobody schedules.','A 41mm automatic with an exhibition caseback, sapphire crystal and a hand-finished sunray dial. Built to be worn, not stored.',
    8999,6499,5499,
    '{"movement":"Automatic","case_material":"Stainless Steel","case_size":"41mm","dial_color":"Black","strap":"Steel Bracelet","water_resistance":"50m","glass":"Sapphire","gender":"Men"}',
    array['watch','automatic','steel'],'published',true,true,now(),'12 months', array['Watch','Warranty card','Presentation box']),
   ('Nocturne Chronograph','nocturne-chronograph','RR-W-002',c_watch,'Chronograph · 42mm · Leather',
    'Designed for nights that don''t end early.','Three-register chronograph on a matte black dial, 42mm case, Italian leather strap.',
    10999,7999,null,
    '{"movement":"Chronograph","case_material":"Stainless Steel","case_size":"42mm","dial_color":"Black","strap":"Leather","water_resistance":"50m","glass":"Mineral","gender":"Men"}',
    array['watch','chronograph'],'published',true,false,now(),'12 months', array['Watch','Warranty card','Presentation box']),
   ('Archive Minimal 38','archive-minimal-38','RR-W-003',c_watch,'Quartz · 38mm · Mesh',
    'Nothing on the dial that didn''t earn its place.','A 38mm minimalist quartz with a bone-white dial and a milanese mesh strap. Unisex by design.',
    5999,3999,3299,
    '{"movement":"Quartz","case_material":"Stainless Steel","case_size":"38mm","dial_color":"White","strap":"Mesh","water_resistance":"30m","glass":"Mineral","gender":"Unisex"}',
    array['watch','minimal','unisex'],'published',false,true,now(),'12 months', array['Watch','Warranty card']),
   ('Brass Field Quartz','brass-field-quartz','RR-W-004',c_watch,'Quartz · 40mm · Nylon',
    'Made for the version of you that goes outside.','Field-watch proportions in a warm brass tone, lume-filled numerals, nylon NATO strap.',
    4999,3499,null,
    '{"movement":"Quartz","case_material":"Brass","case_size":"40mm","dial_color":"Green","strap":"Nylon","water_resistance":"50m","glass":"Mineral","gender":"Unisex"}',
    array['watch','field'],'published',false,true,now(),'12 months', array['Watch','Warranty card'])
  on conflict (slug) do nothing;

  -- ---- perfumes
  insert into products (name, slug, sku, category_id, short_description, story, description, mrp, price, sale_price,
                        attributes, tags, status, is_featured, is_new_arrival, published_at)
  values
   ('Oud Noir','oud-noir-perfume','RR-P-001',c_perf,'Oud · EDP · 100ml',
    'The one people ask about.','A dark oud built on saffron and rose, dried down with amber and leather. Twelve hours, minimum.',
    3499,2199,1899,
    '{"fragrance_family":"Oud","concentration":"Eau de Parfum","top_notes":["Saffron","Pink Pepper"],"heart_notes":["Rose","Oud"],"base_notes":["Amber","Leather","Musk"],"longevity":"12+ hrs","sillage":"Strong","occasion":["Evening","Wedding","Festive"],"gender":"Unisex"}',
    array['perfume','oud','edp'],'published',true,true,now()),
   ('Bergamot Hour','bergamot-hour','RR-P-002',c_perf,'Fresh · EDT · 100ml',
    'Nine a.m. in a bottle.','Bergamot and grapefruit over lavender, landing on clean musk. Office-safe, meeting-proof.',
    2499,1599,null,
    '{"fragrance_family":"Fresh","concentration":"Eau de Toilette","top_notes":["Bergamot","Grapefruit","Lemon"],"heart_notes":["Lavender","Geranium"],"base_notes":["Musk","Tonka Bean"],"longevity":"6-8 hrs","sillage":"Moderate","occasion":["Daily","Office"],"gender":"Unisex"}',
    array['perfume','fresh'],'published',true,false,now()),
   ('Velvet Amber','velvet-amber','RR-P-003',c_perf,'Oriental · EDP · 50ml',
    'Winter, if winter had a signature.','Vanilla and amber wrapped in cinnamon and sandalwood. Heavy on purpose.',
    2999,1999,null,
    '{"fragrance_family":"Oriental","concentration":"Eau de Parfum","top_notes":["Cardamom"],"heart_notes":["Cinnamon","Rose"],"base_notes":["Vanilla","Amber","Sandalwood"],"longevity":"8-12 hrs","sillage":"Strong","occasion":["Evening","Party"],"gender":"Unisex"}',
    array['perfume','oriental'],'published',false,true,now())
  on conflict (slug) do nothing;

  -- ---- attars
  insert into products (name, slug, sku, category_id, short_description, story, description, mrp, price,
                        attributes, tags, status, is_featured, is_new_arrival, published_at)
  values
   ('Royal Oud Attar','royal-oud-attar','RR-A-001',c_attar,'Oud · Alcohol-free · 12ml',
    'Pressed the way it has been for two hundred years.','A concentrated alcohol-free oud oil. One drop on the wrist lasts the day.',
    1999,1299,
    '{"fragrance_family":"Oud","attar_type":"Alcohol-Free Oil","notes":["Oud","Saffron","Sandalwood"],"longevity":"12+ hrs","season":["Winter","All Season"],"origin":"Kannauj, India"}',
    array['attar','oud'],'published',true,true,now()),
   ('Mitti Attar','mitti-attar','RR-A-002',c_attar,'Traditional · Alcohol-free · 12ml',
    'The first rain, bottled in Kannauj.','Distilled from baked earth over sandalwood oil — the original Indian attar.',
    1699,1099,
    '{"fragrance_family":"Traditional","attar_type":"Concentrated Oil","notes":["Mitti","Sandalwood"],"longevity":"8-12 hrs","season":["Monsoon","Summer"],"origin":"Kannauj, India"}',
    array['attar','traditional'],'published',false,true,now()),
   ('White Musk Attar','white-musk-attar','RR-A-003',c_attar,'Musk · Alcohol-free · 12ml',
    'Clean, close, and quietly addictive.','A soft white musk oil that sits on the skin instead of shouting from it.',
    1499,899,
    '{"fragrance_family":"Musk","attar_type":"Alcohol-Free Oil","notes":["Musk","Rose"],"longevity":"8-12 hrs","season":["All Season"],"origin":"Kannauj, India"}',
    array['attar','musk'],'published',false,false,now())
  on conflict (slug) do nothing;

  -- ---- eyewear + accessories
  insert into products (name, slug, sku, category_id, short_description, story, description, mrp, price, sale_price,
                        attributes, tags, status, is_featured, is_new_arrival, published_at)
  values
   ('Classic Aviator','classic-aviator','RR-E-001',c_eye,'Aviator · Polarized · UV400',
    'Borrowed from pilots, kept by everyone else.','Gold metal frame, green polarized lens, UV400. Comes with a hard case and cloth.',
    2499,1499,1199,
    '{"frame_shape":"Aviator","frame_material":"Metal","frame_color":"Gold","lens_color":"Green","polarized":true,"uv_protection":"UV400","gender":"Unisex"}',
    array['sunglasses','aviator'],'published',true,true,now()),
   ('Night Wayfarer','night-wayfarer','RR-E-002',c_eye,'Wayfarer · Polarized · UV400',
    'The frame that never went out of style.','Matte black acetate, black polarized lens, UV400.',
    2299,1399,null,
    '{"frame_shape":"Wayfarer","frame_material":"Acetate","frame_color":"Black","lens_color":"Black","polarized":true,"uv_protection":"UV400","gender":"Unisex"}',
    array['sunglasses','wayfarer'],'published',false,true,now()),
   ('Heritage Bifold Wallet','heritage-bifold-wallet','RR-AC-001',c_acc,'Genuine Leather · Bifold',
    'It gets better the more you use it.','Full-grain leather bifold, eight card slots, RFID-blocking lining.',
    1999,1199,999,
    '{"material":"Genuine Leather","color":"Brown","acc_type":"Bifold"}',
    array['wallet','leather'],'published',true,false,now()),
   ('Reversible Leather Belt','reversible-leather-belt','RR-AC-002',c_acc,'Genuine Leather · Reversible',
    'Two belts, one buckle.','Black on one side, brown on the other, with a rotating pin buckle.',
    1799,999,null,
    '{"material":"Genuine Leather","color":"Black","acc_type":"Reversible Belt"}',
    array['belt','leather'],'published',false,false,now())
  on conflict (slug) do nothing;

  -- variants
  insert into product_variants (product_id, name, option_type, option_value, sku, price, sort_order)
  select p.id, v.n, v.t, v.val, p.sku || '-' || v.sfx, v.pr, v.ord
  from products p join (values
    ('oud-noir-perfume','30ml','volume','30ml','30',999,1),
    ('oud-noir-perfume','50ml','volume','50ml','50',1499,2),
    ('oud-noir-perfume','100ml','volume','100ml','100',1899,3),
    ('bergamot-hour','50ml','volume','50ml','50',1099,1),
    ('bergamot-hour','100ml','volume','100ml','100',1599,2),
    ('velvet-amber','50ml','volume','50ml','50',1999,1),
    ('royal-oud-attar','6ml','volume','6ml','6',799,1),
    ('royal-oud-attar','12ml','volume','12ml','12',1299,2),
    ('meridian-automatic-41','Steel Bracelet','strap','Steel Bracelet','ST',5499,1),
    ('meridian-automatic-41','Black Leather','strap','Black Leather','BL',5499,2),
    ('heritage-bifold-wallet','Brown','color','Brown','BR',999,1),
    ('heritage-bifold-wallet','Black','color','Black','BK',999,2)
  ) as v(pslug,n,t,val,sfx,pr,ord) on p.slug = v.pslug
  on conflict (sku) do nothing;

  -- placeholder imagery (swap in the admin Media Library)
  insert into product_images (product_id, url, alt, sort_order, is_primary)
  select p.id, i.url, p.name, i.ord, i.ord = 0
  from products p join (values
    ('meridian-automatic-41','https://images.unsplash.com/photo-1524592094714-0f0654e20314?w=1200&q=80',0),
    ('meridian-automatic-41','https://images.unsplash.com/photo-1523170335258-f5ed11844a49?w=1200&q=80',1),
    ('nocturne-chronograph','https://images.unsplash.com/photo-1547996160-81dfa63595aa?w=1200&q=80',0),
    ('archive-minimal-38','https://images.unsplash.com/photo-1622434641406-a158123450f9?w=1200&q=80',0),
    ('brass-field-quartz','https://images.unsplash.com/photo-1533139502658-0198f920d8e8?w=1200&q=80',0),
    ('oud-noir-perfume','https://images.unsplash.com/photo-1541643600914-78b084683601?w=1200&q=80',0),
    ('oud-noir-perfume','https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?w=1200&q=80',1),
    ('bergamot-hour','https://images.unsplash.com/photo-1594035910387-fea47794261f?w=1200&q=80',0),
    ('velvet-amber','https://images.unsplash.com/photo-1615634260167-c8cdede054de?w=1200&q=80',0),
    ('royal-oud-attar','https://images.unsplash.com/photo-1608528577891-eb055944f2e7?w=1200&q=80',0),
    ('mitti-attar','https://images.unsplash.com/photo-1615634260167-c8cdede054de?w=1200&q=80',0),
    ('white-musk-attar','https://images.unsplash.com/photo-1587017539504-67cfbddac569?w=1200&q=80',0),
    ('classic-aviator','https://images.unsplash.com/photo-1572635196237-14b3f281503f?w=1200&q=80',0),
    ('night-wayfarer','https://images.unsplash.com/photo-1511499767150-a48a237f0083?w=1200&q=80',0),
    ('heritage-bifold-wallet','https://images.unsplash.com/photo-1627123424574-724758594e93?w=1200&q=80',0),
    ('reversible-leather-belt','https://images.unsplash.com/photo-1624222247344-550fb60583dc?w=1200&q=80',0)
  ) as i(pslug,url,ord) on p.slug = i.pslug
  on conflict do nothing;

  -- opening stock
  insert into inventory (product_id, variant_id, stock)
  select p.id, null, 12 from products p
  where not exists (select 1 from product_variants v where v.product_id = p.id)
  on conflict do nothing;

  insert into inventory (product_id, variant_id, stock)
  select v.product_id, v.id, 8 from product_variants v
  on conflict do nothing;
end $$;

-- gift sets
insert into gift_sets (name, slug, description, bundle_price, original_price, stock, is_published)
values ('The Signature Box','the-signature-box','Meridian Automatic + Oud Noir 50ml, boxed together.',6999,7998,10,true),
       ('The Evening Set','the-evening-set','Nocturne Chronograph + Heritage Bifold Wallet.',8499,9198,8,true),
       ('The Heritage Set','the-heritage-set','Royal Oud Attar + Classic Aviator.',2299,2798,15,true)
on conflict (slug) do nothing;

insert into gift_set_items (gift_set_id, product_id, quantity)
select g.id, p.id, 1 from gift_sets g join (values
  ('the-signature-box','meridian-automatic-41'),
  ('the-signature-box','oud-noir-perfume'),
  ('the-evening-set','nocturne-chronograph'),
  ('the-evening-set','heritage-bifold-wallet'),
  ('the-heritage-set','royal-oud-attar'),
  ('the-heritage-set','classic-aviator')
) as x(gslug,pslug) on g.slug = x.gslug
join products p on p.slug = x.pslug
on conflict do nothing;

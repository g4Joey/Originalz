-- OPTIONAL example of a second client store (fictional), for testing the multi-store setup.
-- Not needed for Originalz. Don't run this on the live database unless you want a demo store at /osu-threads.
-- Demo client: a clothing & sneaker store in Osu. Replace placeholder numbers before going live.
with t as (
  insert into tenants (slug, name, tagline, about, address, phone, whatsapp_display, wa_phone_number_id,
                       theme_color, banner_text, banner_active, delivery_info, official_media_mode, plan)
  values ('osu-threads', 'Osu Threads', 'Original sneakers & streetwear in Osu.',
          'Genuine branded sneakers, thrift gems and everyday fits. New stock every week. Send us a message to reserve your size.',
          'Oxford Street, Osu, Accra', '+233 24 000 0000', '233240000000',
          'REPLACE_WITH_META_PHONE_NUMBER_ID', '#111111',
          'Christmas drop: 10% off all sneakers until 24 Dec', true,
          'Delivery across Accra from GH₵30 · Free pickup in Osu', 'image_and_link', 'pro')
  returning id
),
o as (
  insert into owner_numbers (tenant_id, phone, name)
  select id, '233200000000', 'Store owner' from t            -- REPLACE with the owner's real number
),
p as (
  insert into products (tenant_id, name, brand, category, price, sizes, color, description, is_original, sort)
  select t.id, v.name, v.brand, v.cat, v.price, v.sizes, v.color, v.descr, v.orig, v.sort from t,
  (values
    ('Adidas Samba OG',           'Adidas',      'Sneakers', 950, array['40','41','42','43','44'], 'White / Black', 'Brand new in box',     true,  1),
    ('Nike Air Force 1 ''07',     'Nike',        'Sneakers', 900, array['39','40','42','45'],      'White',         'Brand new in box',     true,  2),
    ('Vintage denim jacket',      '',            'Jackets',  280, array['M','L','XL'],             'Mid blue',      'Thrift, excellent condition', false, 3),
    ('Oversized graphic tee',     '',            'Tops',     150, array['S','M','L','XL'],         'Black',         '100% cotton',          false, 4),
    ('Cargo pants',               '',            'Trousers', 220, array['30','32','34','36'],      'Olive',         '',                     false, 5)
  ) as v(name, brand, cat, price, sizes, color, descr, orig, sort)
)
insert into hours (tenant_id, weekday, open_time, close_time, closed)
select t.id, d.wd, d.o, d.c, d.closed from t,
(values (0,'13:00','18:00',false),(1,'09:00','19:00',false),(2,'09:00','19:00',false),
        (3,'09:00','19:00',false),(4,'09:00','19:00',false),(5,'09:00','20:00',false),
        (6,'09:00','20:00',false)) as d(wd,o,c,closed);


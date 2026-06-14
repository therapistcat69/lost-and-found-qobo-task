with owner as (
  select id as owner_user_id
  from public.users
  order by created_at asc
  limit 1
),
seed_items as (
  select * from (values
    (
      '11111111-1111-1111-1111-111111111111'::uuid,
      'Lost AirPods Pro',
      'White AirPods Pro case with one earbud missing. Last seen near the library study booths.',
      'electronics'::public.item_category,
      'lost'::public.item_status,
      'Central Library',
      'https://images.unsplash.com/photo-1606220588913-b3aacb4d2f15?auto=format&fit=crop&w=1200&q=80'
    ),
    (
      '22222222-2222-2222-2222-222222222222'::uuid,
      'Found Blue Hoodie',
      'Navy-blue hoodie with a small red stitching mark on the left sleeve. Found in the student union lounge.',
      'apparel'::public.item_category,
      'found'::public.item_status,
      'Student Housing',
      'https://images.unsplash.com/photo-1523398002811-999ca8dec234?auto=format&fit=crop&w=1200&q=80'
    ),
    (
      '33333333-3333-3333-3333-333333333333'::uuid,
      'Lost Student ID Card',
      'Plastic university ID card in a red sleeve holder. Please contact if found around the auditorium.',
      'documentation'::public.item_category,
      'lost'::public.item_status,
      'Main Auditorium',
      'https://images.unsplash.com/photo-1554224155-6726b3ff858f?auto=format&fit=crop&w=1200&q=80'
    ),
    (
      '44444444-4444-4444-4444-444444444444'::uuid,
      'Found Calculus Textbook',
      'Heavy hardcover calculus textbook with green sticky tabs and a penciled name on page one.',
      'academic'::public.item_category,
      'found'::public.item_status,
      'Engineering Block',
      'https://images.unsplash.com/photo-1524995997946-a1c2e315a42f?auto=format&fit=crop&w=1200&q=80'
    ),
    (
      '55555555-5555-5555-5555-555555555555'::uuid,
      'Lost Black Wallet',
      'Slim black leather wallet containing campus transit pass and a few receipts. Last seen near sports facilities.',
      'electronics'::public.item_category,
      'lost'::public.item_status,
      'Sports Complex',
      'https://images.unsplash.com/photo-1541580621-82ff8cdeeedf?auto=format&fit=crop&w=1200&q=80'
    ),
    (
      '66666666-6666-6666-6666-666666666666'::uuid,
      'Found Chrome Charger',
      'Silver USB-C charger block found on a bench. Cord is wrapped with a blue twist tie.',
      'electronics'::public.item_category,
      'found'::public.item_status,
      'Engineering Block',
      'https://images.unsplash.com/photo-1583863788434-e58a36330c39?auto=format&fit=crop&w=1200&q=80'
    ),
    (
      '77777777-7777-7777-7777-777777777777'::uuid,
      'Lost Notebook Bundle',
      'Set of three spiral notebooks with color-coded dividers and a sticker reading "Data Lab".',
      'academic'::public.item_category,
      'lost'::public.item_status,
      'Central Library',
      'https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=1200&q=80'
    ),
    (
      '88888888-8888-8888-8888-888888888888'::uuid,
      'Found Running Shoes',
      'Pair of gray running shoes with neon laces. Left near the entrance of the sports complex.',
      'apparel'::public.item_category,
      'found'::public.item_status,
      'Sports Complex',
      'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=1200&q=80'
    ),
    (
      '99999999-9999-9999-9999-999999999999'::uuid,
      'Lost Graphing Calculator',
      'Black graphing calculator with a cracked screen protector and initials etched on the back.',
      'academic'::public.item_category,
      'lost'::public.item_status,
      'Engineering Block',
      'https://images.unsplash.com/photo-1517059224940-d4af9eec41e2?auto=format&fit=crop&w=1200&q=80'
    ),
    (
      'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'::uuid,
      'Found Reading Glasses',
      'Thin metal-frame glasses inside a clear case, found near the cafe seating area.',
      'documentation'::public.item_category,
      'found'::public.item_status,
      'Central Library',
      'https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=1200&q=80'
    ),
    (
      'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'::uuid,
      'Lost Water Bottle',
      'Insulated black bottle with a university sticker and a dent near the base.',
      'apparel'::public.item_category,
      'lost'::public.item_status,
      'Student Housing',
      'https://images.unsplash.com/photo-1526401485004-2aa6b0a0f34c?auto=format&fit=crop&w=1200&q=80'
    ),
    (
      'cccccccc-cccc-cccc-cccc-cccccccccccc'::uuid,
      'Found Earbuds Case',
      'Small matte-white earbuds case with no branding, found in a lecture hall row.',
      'electronics'::public.item_category,
      'found'::public.item_status,
      'Main Auditorium',
      'https://images.unsplash.com/photo-1618366712010-f4ae9c647dcb?auto=format&fit=crop&w=1200&q=80'
    )
  ) as t(
    id,
    title,
    description,
    category,
    item_status,
    location_identifier,
    image_url
  )
)
insert into public.items (
  id,
  owner_user_id,
  title,
  description,
  category,
  item_status,
  location_identifier,
  image_url,
  created_at,
  updated_at
)
select
  seed_items.id,
  owner.owner_user_id,
  seed_items.title,
  seed_items.description,
  seed_items.category,
  seed_items.item_status,
  seed_items.location_identifier,
  seed_items.image_url,
  timezone('utc', now()) - (row_number() over (order by seed_items.title) * interval '2 days'),
  timezone('utc', now()) - (row_number() over (order by seed_items.title) * interval '2 days')
from seed_items
cross join owner
on conflict (id) do nothing;

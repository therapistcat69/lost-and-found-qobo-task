update public.items
set image_url = coalesce(image_url, 'https://placehold.co/1200x900/0f172a/f8fafc?text=Campus+Item')
where image_url is null;

alter table public.items
  alter column image_url set not null;


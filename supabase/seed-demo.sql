-- Optional: a few demo products so the store isn't empty while you set it up.
-- Run AFTER schema.sql. Delete them later from Admin -> Products
-- (or: delete from public.products where slug like 'demo-%';)

insert into public.products (name, slug, brand, description, category_id, price, compare_at_price, stock, condition, specs, featured)
select v.name, v.slug, v.brand, v.description, c.id, v.price, v.compare_at, v.stock, v.condition, v.specs::jsonb, v.featured
from (values
  ('ASUS TUF Gaming F15 – i7 / RTX 4060', 'demo-asus-tuf-f15', 'ASUS', 'A tough gaming laptop with a 144Hz display, great cooling and an RTX 4060.', 'laptops', 1149.00, 1249.00, 4, 'new',
   '[{"label":"CPU","value":"Intel Core i7-13620H"},{"label":"GPU","value":"NVIDIA RTX 4060 8GB"},{"label":"RAM","value":"16GB DDR5"},{"label":"Storage","value":"512GB NVMe SSD"},{"label":"Display","value":"15.6\" FHD 144Hz"}]', true),
  ('Lenovo ThinkPad T14 (Refurbished)', 'demo-thinkpad-t14', 'Lenovo', 'Business-class reliability, fully tested and cleaned. Ideal for work and study.', 'laptops', 449.00, null, 6, 'refurbished',
   '[{"label":"CPU","value":"Intel Core i5-10310U"},{"label":"RAM","value":"16GB"},{"label":"Storage","value":"256GB SSD"},{"label":"Display","value":"14\" FHD"}]', true),
  ('Top Class Gaming PC – Ryzen 5 / RTX 4060 Ti', 'demo-gaming-pc-r5', 'Top Class', 'Built and tested in our shop. Ready for 1440p gaming out of the box.', 'desktop-pcs', 1099.00, null, 2, 'new',
   '[{"label":"CPU","value":"AMD Ryzen 5 7600"},{"label":"GPU","value":"RTX 4060 Ti 8GB"},{"label":"RAM","value":"32GB DDR5 6000"},{"label":"Storage","value":"1TB NVMe SSD"},{"label":"PSU","value":"650W 80+ Gold"}]', true),
  ('AMD Ryzen 7 7800X3D', 'demo-ryzen-7800x3d', 'AMD', 'The gaming CPU to beat, with 3D V-Cache.', 'processors', 389.00, 449.00, 5, 'new',
   '[{"label":"Cores / Threads","value":"8 / 16"},{"label":"Socket","value":"AM5"},{"label":"Boost clock","value":"5.0 GHz"}]', true),
  ('NVIDIA GeForce RTX 4070 Super 12GB', 'demo-rtx-4070-super', 'MSI', 'Excellent 1440p performance with DLSS 3.', 'graphics-cards', 619.00, null, 3, 'new',
   '[{"label":"Memory","value":"12GB GDDR6X"},{"label":"Outputs","value":"3x DP, 1x HDMI"},{"label":"Recommended PSU","value":"650W"}]', true),
  ('Samsung 990 Pro 1TB NVMe SSD', 'demo-samsung-990-pro-1tb', 'Samsung', 'Blazing-fast PCIe 4.0 storage for games and work.', 'memory-storage', 109.00, 129.00, 12, 'new',
   '[{"label":"Interface","value":"PCIe 4.0 x4 NVMe"},{"label":"Read","value":"7450 MB/s"}]', true),
  ('Corsair Vengeance 32GB (2x16) DDR5 6000', 'demo-corsair-ddr5-32', 'Corsair', 'Fast DDR5 kit for AM5 and Intel 12th–14th gen.', 'memory-storage', 109.00, null, 8, 'new',
   '[{"label":"Capacity","value":"2 x 16GB"},{"label":"Speed","value":"6000 MT/s CL30"}]', false),
  ('LG UltraGear 27" 1440p 165Hz', 'demo-lg-ultragear-27', 'LG', 'IPS gaming monitor with 1ms response and HDR10.', 'monitors', 279.00, null, 4, 'new',
   '[{"label":"Size","value":"27\""},{"label":"Resolution","value":"2560 x 1440"},{"label":"Refresh rate","value":"165Hz"}]', true),
  ('Logitech G502 X Gaming Mouse', 'demo-logitech-g502x', 'Logitech', 'Iconic shape, hybrid optical-mechanical switches.', 'keyboards-mice', 69.00, null, 10, 'new', '[]', false),
  ('TP-Link Archer AX55 Wi-Fi 6 Router', 'demo-tplink-ax55', 'TP-Link', 'Dual-band Wi-Fi 6 for faster, more stable home internet.', 'networking', 89.00, null, 0, 'new', '[]', false)
) as v(name, slug, brand, description, category_slug, price, compare_at, stock, condition, specs, featured)
join public.categories c on c.slug = v.category_slug
on conflict (slug) do nothing;

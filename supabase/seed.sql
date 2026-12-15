insert into public.regions (name, cost_factor) values
  ('Hà Nội', 1.05),
  ('TP. Hồ Chí Minh', 1.10),
  ('Đà Nẵng', 1.00),
  ('Cần Thơ', 0.95),
  ('Tỉnh khác', 0.90)
on conflict (name) do nothing;

insert into public.unit_prices (project_type, building_type, finish_level, price_per_m2) values
  ('construction', 'Nhà phố', 'basic', 5000000),
  ('construction', 'Nhà phố', 'standard', 6500000),
  ('construction', 'Nhà phố', 'premium', 8500000),
  ('construction', 'Biệt thự', 'basic', 6500000),
  ('construction', 'Biệt thự', 'standard', 8500000),
  ('construction', 'Biệt thự', 'premium', 11000000),
  ('construction', 'Nhà cấp 4', 'basic', 4000000),
  ('construction', 'Nhà cấp 4', 'standard', 5000000),
  ('construction', 'Nhà cấp 4', 'premium', 6500000),
  ('renovation', 'Nhà bếp', 'basic', 3000000),
  ('renovation', 'Nhà bếp', 'standard', 5000000),
  ('renovation', 'Nhà bếp', 'premium', 8000000),
  ('renovation', 'Phòng tắm', 'basic', 4000000),
  ('renovation', 'Phòng tắm', 'standard', 6500000),
  ('renovation', 'Phòng tắm', 'premium', 10000000),
  ('renovation', 'Sơn lại', 'basic', 150000),
  ('renovation', 'Sơn lại', 'standard', 250000),
  ('renovation', 'Sơn lại', 'premium', 400000),
  ('renovation', 'Sàn và lát gạch', 'basic', 600000),
  ('renovation', 'Sàn và lát gạch', 'standard', 1000000),
  ('renovation', 'Sàn và lát gạch', 'premium', 1800000)
on conflict (project_type, building_type, finish_level) do nothing;

insert into public.materials (name, unit, qty_per_m2, unit_price)
select seed.name, seed.unit, seed.qty_per_m2, seed.unit_price
from (values
  ('Xi măng', 'bao 50kg', 4.500::numeric, 95000::bigint),
  ('Thép xây dựng', 'kg', 32.000::numeric, 18000::bigint),
  ('Cát', 'm³', 0.600::numeric, 200000::bigint),
  ('Đá 1x2', 'm³', 0.500::numeric, 300000::bigint),
  ('Gạch ống', 'viên', 80.000::numeric, 2000::bigint)
) as seed(name, unit, qty_per_m2, unit_price)
where not exists (select 1 from public.materials existing where existing.name = seed.name);

insert into public.cost_guides (author_name, title, summary, category, content)
select seed.author_name, seed.title, seed.summary, seed.category, seed.content
from (values
  ('BuildCost', 'Chi phí xây nhà phố: cách tính theo m² sàn', 'Hiểu đơn giá, hệ số tầng và khu vực trước khi dự toán', 'Xây mới',
   'Chi phí xây nhà thường được ước tính bằng đơn giá trên mỗi m² sàn nhân tổng diện tích sàn.' || E'\n\n' ||
   'Đơn giá phụ thuộc loại công trình, mức hoàn thiện và khu vực. Nên dự trù thêm 10-20% cho chi phí phát sinh.' || E'\n\n' ||
   '(Số liệu trong BuildCost chỉ mang tính minh họa.)'),
  ('BuildCost', 'Cải tạo bếp tốn bao nhiêu?', 'Các hạng mục và khoản dễ phát sinh khi cải tạo bếp', 'Cải tạo',
   'Cải tạo bếp gồm tháo dỡ, điện nước, tủ bếp, ốp lát và sơn. Tủ bếp thường chiếm tỷ trọng lớn nhất.' || E'\n\n' ||
   'Hãy kiểm tra đường ống cũ trước khi chốt ngân sách.'),
  ('BuildCost', 'Chọn mức hoàn thiện phù hợp', 'So sánh cơ bản, trung bình và cao cấp', 'Hoàn thiện',
   'Mức hoàn thiện ảnh hưởng mạnh đến tổng chi phí: vật liệu ốp lát, thiết bị vệ sinh, cửa và sơn.' || E'\n\n' ||
   'Nên chọn cao cấp cho khu vực dùng nhiều (bếp, phòng tắm) và cơ bản cho khu vực phụ.')
) as seed(author_name, title, summary, category, content)
where not exists (select 1 from public.cost_guides existing where existing.title = seed.title);

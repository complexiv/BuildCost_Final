# BuildCost — Construction Cost Estimator

Đồ án Web Design and Development. BuildCost hỗ trợ lập dự toán sơ bộ cho xây mới/cải tạo, lưu dự án, theo dõi lịch sử, so sánh phương án và tra cứu nhà cung cấp vật liệu.

## Công nghệ

- React 18 + Vite
- React Router
- Supabase Auth + PostgreSQL + Row Level Security (RLS)
- Supabase Edge Functions kết nối ExchangeRate-API, Unsplash và Geoapify (Geocoding + Places)

Dự án hiện dùng Supabase làm backend-as-a-service, **không có server Express riêng**.

## Cấu trúc

```text
buildcost/
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── api.js
│   │   ├── auth.jsx
│   │   ├── calc.js
│   │   ├── money.jsx
│   │   └── supabase.js
│   ├── .env.example
│   └── package.json
└── supabase/
    ├── schema.sql
    ├── seed.sql
    └── functions/
        ├── _shared/http.ts
        ├── unsplash/index.ts
        ├── exchange-rate/index.ts
        ├── geocoding/index.ts
        └── places/index.ts
```

## Cài đặt lần đầu

Yêu cầu Node.js 18 trở lên và một project Supabase.

### 1. Tạo database

Trong Supabase Dashboard:

1. Mở **SQL Editor**.
2. Chạy toàn bộ `supabase/schema.sql`.
3. Chạy tiếp toàn bộ `supabase/seed.sql`.

`schema.sql` tạo các bảng `profiles`, `regions`, `unit_prices`, `materials`, `projects`, `estimates`, `cost_guides`, các index, RLS policies, trigger tạo profile và RPC lưu/cập nhật dự án cùng báo giá.

Nếu database đã được tạo trước đó, chạy lại `supabase/schema.sql` để bổ sung các cột còn thiếu trong `projects` và `estimates`. Các dự án cũ chưa xác định được loại hình sẽ hiển thị “Chưa xác định”; dữ liệu tổng chi phí/bảng phân bổ bị thiếu sẽ hiển thị chưa có số liệu trong lịch sử. Các dự toán mới sẽ lưu đầy đủ.

`seed.sql` thêm dữ liệu mẫu cho khu vực, đơn giá, vật liệu và bài hướng dẫn. Đơn giá seed chỉ là **số liệu minh họa**, không phải báo giá thị trường.

### 2. Cấu hình Supabase

Tạo file `frontend/.env.local` dựa trên `frontend/.env.example`:

```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-or-publishable-key
```

Lấy Project URL và public/anon key trong Supabase Dashboard → Project Settings → API.

Chỉ dùng public/anon/publishable key trong frontend. **Không bao giờ đưa `service_role` key, secret key hoặc database password vào biến `VITE_*` hay commit vào Git.** Nếu một secret key từng bị đưa lên kho Git hoặc chia sẻ công khai, hãy rotate/revoke key đó trong dashboard nhà cung cấp.

### 3. Cài dependencies và chạy ứng dụng

Mở terminal tại thư mục project:

```bash
cd frontend
npm install
npm run dev
```

Vite mặc định chạy tại `http://localhost:5173`.

## Tài khoản và phân quyền

1. Mở ứng dụng, đăng ký tài khoản.
2. Nếu Supabase bật email confirmation, mở email và xác nhận trước khi đăng nhập.
3. Để cấp quyền Admin cho tài khoản đồ án, chạy câu SQL dưới đây trong Supabase SQL Editor, thay email bằng email tài khoản của bạn:

```sql
update public.profiles
set role = 'admin'
where id = (
  select id
  from auth.users
  where email = 'your-email@example.com'
);
```

RLS giới hạn dự án và báo giá theo chủ sở hữu. Các thao tác quản trị đơn giá, vật liệu và bài hướng dẫn yêu cầu role `admin`.

## Chức năng hiện có

- Trang giới thiệu và trang chủ công khai.
- Đăng ký, đăng nhập, đăng xuất và lưu phiên bằng Supabase Auth.
- Hồ sơ người dùng, lựa chọn tiền tệ và cập nhật mật khẩu.
- Máy tính chi phí xây mới và cải tạo; xem khoảng chi phí và phân bổ theo hạng mục.
- Lưu dự án và các lần dự toán; xem, sửa, xóa lịch sử.
- Ước tính khối lượng vật liệu theo diện tích, số tầng và hao hụt.
- So sánh tối đa 3 dự án.
- Cost Guide và trang chi tiết bài viết.
- Admin CRUD đơn giá, vật liệu và bài hướng dẫn.
- Tìm khu vực từ địa chỉ và tìm cửa hàng vật liệu bằng Geoapify Geocoding + Places.
- Giao diện sáng/tối và bố cục responsive.

## API bên thứ ba và Supabase Edge Functions

Frontend gọi các dịch vụ bên thứ ba thông qua Supabase Edge Functions. Các API key không được đặt trong `frontend/.env.local` hoặc bundle trình duyệt.

| Edge Function | Dịch vụ | Supabase Secret |
|---|---|---|
| `unsplash` | Unsplash Search Photos | `UNSPLASH_ACCESS_KEY` |
| `exchange-rate` | ExchangeRate-API | `EXCHANGERATE_API_KEY` |
| `geocoding` | Geoapify Geocoding | `GEOAPIFY_API_KEY` |
| `places` | Geoapify Places | `GEOAPIFY_API_KEY` |

`geocoding` và `places` dùng chung một Geoapify API key. Không cần tạo key riêng cho từng function.

### Cấu hình Secrets trên Supabase

Trong Supabase Dashboard → Edge Functions → Secrets, thêm ba cặp tên/giá trị:

- `UNSPLASH_ACCESS_KEY`: Unsplash Access Key.
- `EXCHANGERATE_API_KEY`: ExchangeRate-API key.
- `GEOAPIFY_API_KEY`: Geoapify API key.

Không đưa Unsplash Secret Key vào frontend. Chức năng tìm ảnh hiện tại chỉ cần Access Key. Không commit các key lên Git.

### Deploy Edge Functions

Cài Supabase CLI, mở terminal tại thư mục gốc `buildcost/`, sau đó chạy:

```bash
supabase login
supabase link --project-ref YOUR_PROJECT_REF
supabase functions deploy unsplash
supabase functions deploy exchange-rate
supabase functions deploy geocoding
supabase functions deploy places
```

Thay `YOUR_PROJECT_REF` bằng Project Ref trong Supabase Dashboard. Secrets đã lưu trên Dashboard sẽ được các Edge Functions đọc bằng `Deno.env.get(...)`. Khi cập nhật giá trị secret, Supabase áp dụng cho function runtime mà không cần thay key trong frontend.

### Luồng gọi API

- `/external/images` → Edge Function `unsplash`.
- `/external/rates` → Edge Function `exchange-rate`.
- `/external/geo` → `geocoding`, sau đó đối chiếu khu vực trong bảng `regions`.
- `/external/suppliers` → `geocoding`, sau đó `places` để tìm cửa hàng vật liệu trong bán kính.

Các dịch vụ miễn phí có giới hạn sử dụng và phụ thuộc vào dữ liệu nhà cung cấp. Kết quả cửa hàng có thể chưa đầy đủ hoặc đã thay đổi. Tuân thủ điều khoản sử dụng và ghi nguồn dữ liệu bản đồ.

## Công thức dự toán

`Đơn giá/m² × hệ số khu vực × diện tích × số tầng`

Với cải tạo, số tầng được tính là 1. Khoảng chi phí được hiển thị từ -10% đến +20% quanh giá trị cơ sở. Cơ cấu chi phí chia theo tỷ lệ cố định trong `frontend/src/calc.js`.

Các con số chỉ phục vụ lập ngân sách sơ bộ. Kết quả không thay thế bản vẽ, bóc tách khối lượng, tư vấn kỹ thuật hoặc báo giá từ nhà thầu.

## Triển khai

Có thể triển khai frontend Vite lên dịch vụ static hosting như Vercel hoặc Netlify:

1. Đặt Root Directory là `frontend`.
2. Build command: `npm run build`.
3. Output directory: `dist`.
4. Khai báo các biến môi trường tương tự `frontend/.env.local` trong trang quản lý hosting.
5. Trong Supabase → Authentication → URL Configuration, đặt Site URL là domain production và thêm `http://localhost:5173/**` cùng domain production vào Redirect URLs nếu cần luồng xác nhận email.

`frontend/vercel.json` có cấu hình rewrite cho SPA trên Vercel.

## Ghi chú dữ liệu

Schema này dành cho cấu trúc Supabase của BuildCost. Nó không tự chuyển dữ liệu từ MySQL hoặc database khác. Nếu đã có dữ liệu trong một hệ thống cũ, cần lập kế hoạch import riêng và ánh xạ lại user ID.

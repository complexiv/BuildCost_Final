import { Link } from 'react-router-dom';

export default function About() {
  return (
    <div className="info-page">
      <section className="info-hero">
        <span className="eyebrow">VỀ BUILDCOST</span>
        <h1>Giúp việc lên kế hoạch xây nhà bớt phức tạp.</h1>
        <p>BuildCost là công cụ tham khảo giúp bạn hình dung chi phí, lưu lại phương án và chuẩn bị tốt hơn cho những cuộc trao đổi với đơn vị thi công.</p>
      </section>
      <section className="info-grid">
        <article className="card stack">
          <span className="feature-icon">01</span>
          <h2>Ước tính minh bạch</h2>
          <p className="muted">Điều chỉnh thông tin công trình để xem khoảng chi phí tham khảo theo quy mô, mức hoàn thiện và khu vực.</p>
        </article>
        <article className="card stack">
          <span className="feature-icon">02</span>
          <h2>Dễ dàng đối chiếu</h2>
          <p className="muted">Lưu các phương án và so sánh những dự án của bạn trong cùng một bảng tổng quan.</p>
        </article>
        <article className="card stack">
          <span className="feature-icon">03</span>
          <h2>Tham khảo thực tế</h2>
          <p className="muted">Tìm các cửa hàng vật liệu được OpenStreetMap ghi nhận quanh địa chỉ công trình.</p>
        </article>
      </section>
      <section className="info-note">
        <h2>Một điểm khởi đầu, không phải báo giá thi công</h2>
        <p>Các con số trên BuildCost được cung cấp để tham khảo và lập kế hoạch sơ bộ. Chi phí thực tế phụ thuộc vào bản vẽ, vật liệu, điều kiện mặt bằng và báo giá tại thời điểm thi công. Hãy xác nhận với chuyên gia hoặc nhà thầu trước khi đưa ra quyết định.</p>
        <Link className="btn btn-primary" to="/construction">Thử công cụ dự toán</Link>
      </section>
    </div>
  );
}

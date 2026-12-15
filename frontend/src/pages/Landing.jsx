import { Link } from 'react-router-dom';

const FEATURES = [
  { icon: '01', title: 'Ước tính chi phí', text: 'Tham khảo ngân sách xây mới hoặc cải tạo theo diện tích, mức hoàn thiện và khu vực.' },
  { icon: '02', title: 'So sánh dự án', text: 'Đặt các dự án đã lưu cạnh nhau để xem nhanh quy mô và khoảng chi phí.' },
  { icon: '03', title: 'Tìm nhà cung cấp', text: 'Tra cứu cửa hàng vật liệu gần địa chỉ công trình trên bản đồ OpenStreetMap.' },
];

export default function Landing() {
  return (
    <div className="landing-page">
      <section className="landing-hero">
        <div className="landing-hero-copy">
          <span className="eyebrow"><span className="eyebrow-mark">✦</span> LẬP KẾ HOẠCH XÂY NHÀ DỄ DÀNG HƠN</span>
          <h1>Biến ý tưởng xây nhà thành kế hoạch rõ ràng.</h1>
          <p>Ước tính ngân sách ban đầu, so sánh phương án và tìm cửa hàng vật liệu quanh công trình — tất cả trong một nơi.</p>
          <div className="landing-actions">
            <Link className="btn btn-primary" to="/construction">Bắt đầu dự toán <span aria-hidden="true">→</span></Link>
            <Link className="btn btn-light" to="/about">Khám phá BuildCost</Link>
          </div>
          <p className="landing-disclaimer">Miễn phí · Dễ sử dụng · Kết quả chỉ mang tính tham khảo</p>
        </div>
        <div className="landing-hero-art" role="img" aria-label="Minh họa kế hoạch xây dựng một ngôi nhà">
          <div className="hero-note"><span className="hero-note-icon">↗</span><span><strong>Lên kế hoạch tự tin hơn</strong><small>Chi phí · Vật liệu · Khu vực</small></span></div>
        </div>
      </section>

      <section className="landing-features" aria-labelledby="landing-features-title">
        <div className="landing-section-heading">
          <span className="eyebrow">CÔNG CỤ CỦA BẠN</span>
          <h2 id="landing-features-title">Từ dự toán đầu tiên đến kế hoạch hoàn chỉnh</h2>
          <p>Một điểm khởi đầu đơn giản để bạn chủ động hơn trước khi làm việc với nhà thầu.</p>
        </div>
        <div className="feature-grid">
          {FEATURES.map((feature) => (
            <article className="feature-card" key={feature.title}>
              <span className="feature-icon">{feature.icon}</span>
              <h3>{feature.title}</h3>
              <p>{feature.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="landing-cta">
        <div><span className="eyebrow">SẴN SÀNG BẮT ĐẦU?</span><h2>Kế hoạch tốt bắt đầu từ một con số tham khảo.</h2></div>
        <Link className="btn btn-primary" to="/construction">Tạo dự toán miễn phí <span aria-hidden="true">→</span></Link>
      </section>
    </div>
  );
}

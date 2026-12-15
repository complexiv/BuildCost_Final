import { useState } from 'react';
import { Alert, Field } from '../components/ui.jsx';

export default function Contact() {
  const [submitted, setSubmitted] = useState(false);

  const submit = (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const subject = `Liên hệ BuildCost: ${form.get('topic')}`;
    const body = [
      `Họ tên: ${form.get('name')}`,
      `Email phản hồi: ${form.get('email')}`,
      '',
      String(form.get('message')),
    ].join('\n');
    window.location.href = `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    setSubmitted(true);
  };

  return (
    <div className="contact-page">
      <section className="info-hero">
        <span className="eyebrow">LIÊN HỆ</span>
        <h1>Chúng tôi sẵn sàng lắng nghe bạn.</h1>
        <p>Gửi câu hỏi hoặc góp ý. Biểu mẫu sẽ mở ứng dụng email trên thiết bị của bạn để bạn xem lại và gửi thư.</p>
      </section>
      <div className="contact-grid">
        <form className="card stack" onSubmit={submit}>
          <div className="contact-form-heading"><h2>Gửi lời nhắn</h2><p className="muted small">Các trường có dấu * là bắt buộc.</p></div>
          {submitted && <Alert kind="success">Bản nháp email đã được mở. Vui lòng kiểm tra và gửi thư từ ứng dụng email của bạn.</Alert>}
          <div className="form-grid">
            <Field label="Họ và tên *"><input name="name" autoComplete="name" required maxLength="100" placeholder="Tên của bạn" /></Field>
            <Field label="Email *"><input name="email" type="email" autoComplete="email" required maxLength="254" placeholder="ban@email.com" /></Field>
            <Field label="Chủ đề *">
              <select name="topic" required defaultValue="general">
                <option value="general">Câu hỏi chung</option>
                <option value="estimate">Công cụ dự toán</option>
                <option value="feedback">Góp ý sản phẩm</option>
                <option value="other">Khác</option>
              </select>
            </Field>
            <Field label="Nội dung *"><textarea name="message" rows="5" required maxLength="3000" placeholder="Bạn cần chúng tôi hỗ trợ điều gì?" /></Field>
          </div>
          <button className="btn btn-primary" type="submit">Mở ứng dụng email</button>
        </form>
        <aside className="contact-aside card stack">
          <span className="feature-icon">?</span>
          <h2>Chia sẻ thêm thông tin</h2>
          <p className="muted">Mô tả ngắn gọn điều bạn đang cần sẽ giúp chúng tôi hiểu rõ hơn về câu hỏi hoặc góp ý.</p>
          <div className="contact-aside-note"><strong>Lưu ý</strong><p>BuildCost hiện chưa gửi thư tự động. Nội dung chỉ được chuyển sang bản nháp email trên thiết bị của bạn.</p></div>
        </aside>
      </div>
    </div>
  );
}

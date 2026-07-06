/**
 * طباعة بطاقة كوبون أنيقة قابلة للنشر/الطباعة.
 * تفتح نافذة طباعة مستقلة فيها بطاقة بتصميم احترافي تحمل الكود والقيمة.
 */
export function printCoupon(opts: {
  code: string;
  amount: number;
  description?: string | null;
}) {
  const { code, amount, description } = opts;
  const win = window.open("", "_blank", "width=720,height=560");
  if (!win) return;

  const html = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8" />
<title>Coupon ${code}</title>
<style>
  @import url('https://fonts.googleapis.com/css2?family=Tajawal:wght@400;500;700;800&display=swap');
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body {
    font-family: 'Tajawal', sans-serif;
    display: flex; align-items: center; justify-content: center;
    min-height: 100vh; background: #0f172a; padding: 32px;
  }
  .card {
    width: 560px; border-radius: 28px; overflow: hidden;
    background: linear-gradient(135deg, #6d28d9 0%, #9333ea 45%, #db2777 100%);
    color: #fff; box-shadow: 0 30px 60px rgba(0,0,0,.35);
    position: relative;
  }
  .card::before, .card::after {
    content: ''; position: absolute; width: 44px; height: 44px;
    background: #0f172a; border-radius: 50%; top: 50%; transform: translateY(-50%);
  }
  .card::before { right: -22px; }
  .card::after { left: -22px; }
  .top { padding: 40px 44px 28px; }
  .brand { font-size: 15px; letter-spacing: 2px; opacity: .85; font-weight: 500; }
  .value { font-size: 64px; font-weight: 800; margin-top: 8px; line-height: 1; }
  .value small { font-size: 24px; font-weight: 700; }
  .desc { margin-top: 14px; font-size: 16px; opacity: .92; font-weight: 500; }
  .divider { border-top: 2px dashed rgba(255,255,255,.4); margin: 4px 44px; }
  .bottom { padding: 26px 44px 40px; text-align: center; }
  .label { font-size: 13px; opacity: .8; margin-bottom: 10px; letter-spacing: 1px; }
  .code {
    display: inline-block; font-family: 'Courier New', monospace; font-size: 34px;
    font-weight: 800; letter-spacing: 6px; background: rgba(255,255,255,.16);
    padding: 14px 32px; border-radius: 14px; border: 2px solid rgba(255,255,255,.3);
  }
  .hint { margin-top: 18px; font-size: 13px; opacity: .75; }
  @media print { body { background: #fff; padding: 0; } .card::before, .card::after { background: #fff; } }
</style>
</head>
<body>
  <div class="card">
    <div class="top">
      <div class="brand">POSTAURA — قسيمة رصيد</div>
      <div class="value">$${amount.toFixed(2)} <small>رصيد مجاني</small></div>
      ${description ? `<div class="desc">${escapeHtml(description)}</div>` : ""}
    </div>
    <div class="divider"></div>
    <div class="bottom">
      <div class="label">استخدم هذا الكود عند الدفع</div>
      <div class="code">${escapeHtml(code)}</div>
      <div class="hint">أدخل الكود في صفحة حسابك للحصول على الرصيد · postaura.ai</div>
    </div>
  </div>
  <script>window.onload = () => { setTimeout(() => window.print(), 400); };</script>
</body>
</html>`;

  win.document.open();
  win.document.write(html);
  win.document.close();
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// Copy for the once-per-coach "you can become an Empowr freelancer" email. Plain module (tested).
const DASHBOARD_URL = "https://eccp.empowrcic.org/dashboard";
const escapeHtml = (s: string) => s.replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export function freelancerReadyEmail(fullName: string) {
  const first = fullName.trim().split(/\s+/)[0] || "there";
  return {
    subject: "Congratulations: you can now become an Empowr freelancer",
    html: `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"></head>
<body style="font-family:sans-serif;color:#1B1B1B;max-width:480px;margin:0 auto;padding:32px 16px;">
  <p style="font-size:15px;">Hi ${escapeHtml(first)},</p>
  <p style="font-size:15px;line-height:1.6;">Congratulations on completing your Empowr Certified Coaching Programme (ECCP) training. You can now become an Empowr freelancer, so you can accept paid shifts. It takes about five minutes.</p>
  <p style="text-align:center;margin:32px 0;">
    <a href="${DASHBOARD_URL}" style="display:inline-block;background:#4a70c2;color:#fff;font-weight:700;font-size:15px;text-decoration:none;padding:14px 28px;border-radius:999px;">Start freelancer onboarding</a>
  </p>
  <p style="font-size:14px;line-height:1.6;color:#6B7280;">Sign in to ECCP and press <strong>Start freelancer onboarding</strong>. If you're under 18, a parent or guardian gives their consent as part of it.</p>
  <hr style="border:none;border-top:1px solid #E5E7EB;margin:32px 0;">
  <p style="font-size:12px;color:#9CA3AF;">Empowr CIC · empowrcic.org</p>
</body>
</html>`,
    text: `Hi ${first},

Congratulations on completing your Empowr Certified Coaching Programme (ECCP) training. You can now become an Empowr freelancer, so you can accept paid shifts. It takes about five minutes.

Start freelancer onboarding: ${DASHBOARD_URL}

Sign in to ECCP and press "Start freelancer onboarding". If you're under 18, a parent or guardian gives their consent as part of it.

Empowr CIC`,
  };
}

/* ================= Nhóm "Điều hành" trong KPI55 (chỉ Admin) =================
 * Mở HUD / Văn phòng của bot Mèo ngay trong KPI55 mà không gõ mật khẩu HUD.
 * 1) KPI55 (đã đăng nhập Google, vai trò admin) gọi action 'dhTicket' -> 1 vé ngẫu nhiên, dùng 1 lần, sống 5 phút (CacheService).
 * 2) Bot Mèo nhận vé qua link, gọi lại action 'dh_verify' -> trả email + vai trò rồi xoá vé.
 * Không cần khoá bí mật nào: vé chỉ có ở Apps Script, dùng xong là mất.
 *
 * CÀI (đã dán vào cuối Mã.gs ngày 23/12/2026):
 *   - doPost, ngay sau dòng bckd_push:  if (req && req.action === 'dh_verify') return dhVerifyOut_(req);
 *   - trong switch, cạnh case 'bckd':    case 'dhTicket': out = dhTicket_(session_(req)); break;
 *   - Triển khai → Quản lý triển khai → Phiên bản mới.
 */
function dhTicket_(user) {
  if (!user || user.role !== 'admin') return { ok: false, error: 'Chỉ Admin mở được Điều hành.' };
  const t = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '');
  CacheService.getScriptCache().put('dh_' + t, JSON.stringify({ email: user.email, role: user.role }), 300);
  return { ok: true, t: t };
}

function dhVerifyOut_(req) {
  let out = { ok: false };
  const t = String((req && req.t) || '');
  if (/^[0-9a-f]{64}$/.test(t)) {
    const c = CacheService.getScriptCache(), k = 'dh_' + t, v = c.get(k);
    if (v) { c.remove(k); const o = JSON.parse(v); out = { ok: true, email: o.email, role: o.role }; }
  }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

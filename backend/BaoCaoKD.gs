/* ================= Báo cáo kinh doanh KV 5.5 (bộ 14 slide, chỉ Admin xem) =================
 * Mèo (bot Gapo trên VPS) dựng bộ slide từ Power BI mỗi sáng rồi đẩy lên đây; trang "Báo cáo kinh doanh" của KPI55 đọc ra.
 *
 * CÀI 1 LẦN:
 * 1) Dán file này vào dự án Apps Script "KPI55 API" (Tệp → + → Tập lệnh, đặt tên BaoCaoKD).
 * 2) Khoá: mở HUD của Mèo → /panel/kpi55 → "Hiện khoá", copy.
 *    Apps Script: Cài đặt dự án (bánh răng) → Thuộc tính tập lệnh → Thêm: BCKD_KEY = khoá vừa copy.
 * 3) Trong hàm doPost của Code.gs (Mã.gs):
 *    a) NGAY SAU dòng đọc yêu cầu (dòng có JSON.parse(e.postData.contents), biến thường tên req), thêm 1 dòng:
 *         if (req && req.action === 'bckd_push') return bckdPushOut_(req);
 *       (Mèo không có phiên đăng nhập nên phải xử lý trước bước kiểm tra phiên.)
 *    b) Trong switch, cạnh case 'ai', thêm:
 *         case 'bckd':     out = bckdGet_(session_(req), req); break;
 * 4) Triển khai → Quản lý triển khai → sửa (bút chì) → Phiên bản mới → Triển khai (link /exec giữ nguyên).
 * 5) Trên HUD Mèo bấm "Đẩy lại KPI55 ngay" để thử; vào KPI55 → menu "Báo cáo kinh doanh".
 *
 * Lưu trữ: 1 file HTML trong Drive của anh ("KPI55 – Báo cáo kinh doanh.html"), ghi đè mỗi lần Mèo đẩy.
 * Quyền xem: chỉ tài khoản vai trò admin trong tab Users. Mèo chỉ ghi được khi đúng khoá BCKD_KEY.
 */
const BCKD_NAME_ = 'KPI55 – Báo cáo kinh doanh.html';
const BCKD_MAX_ = 4 * 1024 * 1024; // trang tối đa 4 MB

function bckdPushOut_(req) {
  return ContentService.createTextOutput(JSON.stringify(bckdPush_(req))).setMimeType(ContentService.MimeType.JSON);
}

// So khoá không lộ thời gian (tránh dò từng ký tự)
function bckdSame_(a, b) {
  a = String(a || ''); b = String(b || '');
  if (!a || a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

function bckdFile_() {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty('BCKD_FILE_ID');
  if (id) { try { const f = DriveApp.getFileById(id); if (!f.isTrashed()) return f; } catch (e) { /* tạo lại */ } }
  const f = DriveApp.createFile(BCKD_NAME_, '<!doctype html><title>Báo cáo kinh doanh</title>', MimeType.HTML);
  props.setProperty('BCKD_FILE_ID', f.getId());
  return f;
}

function bckdPush_(req) {
  const props = PropertiesService.getScriptProperties();
  const key = props.getProperty('BCKD_KEY');
  if (!key) return { ok: false, error: 'Apps Script chưa cài BCKD_KEY' };
  if (!bckdSame_(req.key, key)) return { ok: false, error: 'Sai khoá BCKD_KEY' };
  const html = String(req.html || '');
  const date = String(req.date || '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return { ok: false, error: 'Thiếu ngày dữ liệu' };
  if (html.length < 1000 || !/^<!doctype html>/i.test(html)) return { ok: false, error: 'Trang báo cáo không hợp lệ' };
  if (html.length > BCKD_MAX_) return { ok: false, error: 'Trang báo cáo quá lớn' };
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    bckdFile_().setContent(html);
    props.setProperties({ BCKD_DATE: date, BCKD_AT: Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'HH:mm dd/MM/yyyy') });
  } finally { lock.releaseLock(); }
  return { ok: true, date: date };
}

function bckdGet_(user, req) {
  if (!user || user.role !== 'admin') return { ok: false, error: 'Chỉ Admin xem được Báo cáo kinh doanh.' };
  const props = PropertiesService.getScriptProperties();
  const date = props.getProperty('BCKD_DATE') || '';
  const at = props.getProperty('BCKD_AT') || '';
  if (!date) return { ok: true, html: '', date: '', at: '' };
  if (req && req.op === 'meta') return { ok: true, date: date, at: at };
  return { ok: true, html: bckdFile_().getBlob().getDataAsString('UTF-8'), date: date, at: at };
}

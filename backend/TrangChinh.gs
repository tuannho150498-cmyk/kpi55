/* ================= Trang chính realtime (chỉ Admin) =================
 * Số trong ngày của 12 PGD đọc từ tab "BC ngày" + tổng back roll FCIS do bot Mèo đẩy lên sau mỗi lần quét (5 phút).
 *
 * CÀI 1 LẦN:
 * 1) Dán file này vào dự án Apps Script "KPI55 API" (+ → Tập lệnh, đặt tên TrangChinh).
 * 2) Trong hàm doPost của Mã.gs:
 *    a) ngay sau dòng có 'dh_verify', thêm:   if (req && req.action === 'rt_push') return rtPushOut_(req);
 *    b) trong switch, cạnh case 'dhTicket', thêm:   case 'rt': out = rtGet_(session_(req), req); break;
 * 3) Triển khai → Quản lý triển khai → bút chì → Phiên bản mới → Triển khai (link /exec giữ nguyên).
 * Dùng chung khoá BCKD_KEY và hàm bckdSame_ của BaoCaoKD.gs, không phải thêm khoá mới.
 */
const RT_BC_ID_ = '1nFV7S1JbEfDyjxsVhnoI7rTdTfqfY-cqgGcrJ3dMgBc';
const RT_BC_GID_ = 1966649724;
const RT_CACHE_ = 60; // giây

function rtPushOut_(req) {
  return ContentService.createTextOutput(JSON.stringify(rtPush_(req))).setMimeType(ContentService.MimeType.JSON);
}
function rtPush_(req) {
  const props = PropertiesService.getScriptProperties(), key = props.getProperty('BCKD_KEY');
  if (!key) return { ok: false, error: 'Apps Script chưa cài BCKD_KEY' };
  if (!bckdSame_(req.key, key)) return { ok: false, error: 'Sai khoá BCKD_KEY' };
  const date = String(req.date || ''), at = Number(req.at) || 0, br = {};
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !at) return { ok: false, error: 'Thiếu ngày hoặc giờ quét' };
  const src = req.br && typeof req.br === 'object' ? req.br : {};
  Object.keys(src).slice(0, 30).forEach(c => {
    if (!/^\d{2,4}$/.test(c)) return;
    const o = src[c] || {}, n = x => Math.max(0, Math.round(Number(x) || 0));
    br[c] = { v: n(o.v), n: n(o.n), z: n(o.z) };
  });
  props.setProperty('RT_BR', JSON.stringify({ date: date, at: at, br: br }));
  return { ok: true };
}

const rtNorm_ = s => String(s == null ? '' : s).normalize('NFC').replace(/\s+/g, ' ').trim().toUpperCase();
function rtSheet_() {
  const c = CacheService.getScriptCache();
  const sh = SpreadsheetApp.openById(RT_BC_ID_).getSheets().filter(s => s.getSheetId() === RT_BC_GID_)[0];
  if (!sh) throw new Error('Không thấy tab BC ngày');
  const rg = sh.getRange(1, 1, Math.min(40, sh.getMaxRows()), 26), out = rtParse_(rg.getValues(), rg.getDisplayValues());
  out.at = Date.now();
  c.put('rt_bc', JSON.stringify(out), RT_CACHE_);
  return out;
}
// V: giá trị thô, D: chữ hiển thị. Đổi cột trên sheet thì báo lỗi, không trả số sai.
function rtParse_(V, D) {
  const iTop = D.findIndex(r => rtNorm_(r[1]) === 'PGD' && rtNorm_(r[0]) === 'STT');
  if (iTop < 0) throw new Error('BC ngày: không thấy dòng tiêu đề STT · PGD');
  const a = D[iTop].map(rtNorm_), b = (D[iTop + 1] || []).map(rtNorm_);
  const want = [[a, 12, 'ROLL BACK HÔM NAY'], [a, 13, 'RFW'], [a, 15, 'ĐÓNG HĐ'], [a, 16, 'NET'], [b, 5, 'SL KHM'], [b, 8, 'TỔNG GNN'], [b, 9, 'TỔNG HĐMM'], [b, 17, 'NET'], [b, 19, 'GN'], [b, 20, 'HĐMM'], [b, 25, 'MT RFW']];
  const bad = want.filter(w => w[0][w[1]] !== w[2]);
  if (bad.length) throw new Error('BC ngày đã đổi cột: ' + bad.map(w => w[2]).join(', '));
  const n = x => (typeof x === 'number' && isFinite(x) ? x : 0), pgd = {};
  for (let i = iTop + 2; i < V.length; i++) {
    const m = String(D[i][1]).match(/^[A-Z]{2,4}\d+\.\s*(\d+)/);
    if (!m || !/^\d{1,2}$/.test(String(D[i][0]).trim())) continue;
    const r = V[i];
    pgd[m[1]] = { khm: n(r[5]), gn: n(r[8]), hd: n(r[9]), br: n(r[12]), rfw: n(r[13]), dong: n(r[15]), net: n(r[16]), mNet: n(r[17]), mGn: n(r[19]), mHd: n(r[20]), mRfw: n(r[25]) };
  }
  if (Object.keys(pgd).length !== 12) throw new Error('BC ngày: đọc được ' + Object.keys(pgd).length + '/12 PGD');
  let date = '';
  D.slice(0, iTop).forEach(r => r.forEach(x => { const m = !date && String(x).trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/); if (m) date = m[3] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2); }));
  return { date: date, pgd: pgd };
}
function rtGet_(user, req) {
  if (!user || user.role !== 'admin') return { ok: false, error: 'Chỉ Admin xem được Trang chính.' };
  const hit = req && req.fresh ? null : CacheService.getScriptCache().get('rt_bc');
  const bc = hit ? JSON.parse(hit) : rtSheet_();
  const fc = JSON.parse(PropertiesService.getScriptProperties().getProperty('RT_BR') || 'null');
  return { ok: true, now: Date.now(), today: Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'yyyy-MM-dd'), bc: bc, fcis: fc };
}

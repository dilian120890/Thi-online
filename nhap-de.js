/* Đọc ngân hàng đề từ nhiều dạng tệp → danh sách câu {dang, chuDe, muc, nd, A, B, C, D, dapAn, diem, hd}
   Dạng: TN (nhiều lựa chọn), DS (đúng/sai 4 ý), TLN (trả lời ngắn), TL (tự luận) */
const NhapDe = (() => {
  const bo = s => String(s == null ? '' : s).normalize('NFC').trim();
  const khongDau = s => bo(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd');

  function dangTuChu(s) {
    const k = khongDau(s).replace(/[^a-z]/g, '');
    if (!k) return '';
    if (['tn', 'mcq', 'nhieuluachon', 'tracnghiem', 'nlc', 'i', 'phani'].includes(k) || k.includes('nhieuluachon')) return 'TN';
    if (['ds', 'dungsai', 'ii', 'phanii'].includes(k) || k.includes('dungsai')) return 'DS';
    if (['tln', 'traloingan', 'iii', 'phaniii'].includes(k) || k.includes('traloingan')) return 'TLN';
    if (['tl', 'tuluan', 'iv', 'phaniv'].includes(k) || k.includes('tuluan')) return 'TL';
    return '';
  }

  /* ---------- 1. Bảng (Excel / CSV / Google Sheet) ---------- */
  const TEN_COT = {
    dang: ['dang', 'loai', 'loaicau', 'dangcau'], chuDe: ['chude', 'bai', 'chuong', 'noidungkienthuc'], muc: ['muc', 'mucdo', 'level'],
    nd: ['noidung', 'cauhoi', 'cau', 'cauhoicaudan', 'caudan', 'de'], A: ['a', 'phuongana', 'ya'], B: ['b', 'phuonganb', 'yb'], C: ['c', 'phuonganc', 'yc'], D: ['d', 'phuongand', 'yd'],
    dapAn: ['dapan', 'dapandung', 'ketqua'], diem: ['diem', 'sodiem'], hd: ['huongdancham', 'huongdan', 'goiy', 'hdc', 'rubric'], tuKhoa: ['tukhoa', 'tukhoacham', 'tukhoachamtudong', 'quytaccham']
  };
  function tuBang(rows) {
    rows = rows.filter(r => r && r.some(c => bo(c)));
    if (!rows.length) return [];
    let h = -1, map = {};
    for (let i = 0; i < Math.min(rows.length, 10); i++) {
      const m = {};
      rows[i].forEach((c, j) => { const k = khongDau(c).replace(/[^a-z]/g, ''); Object.keys(TEN_COT).forEach(f => { if (m[f] == null && TEN_COT[f].includes(k)) m[f] = j; }); });
      if (m.nd != null && (m.dang != null || m.A != null)) { h = i; map = m; break; }
    }
    if (h < 0) throw new Error('Không tìm thấy dòng tiêu đề. Bảng cần có các cột: Dạng, Chủ đề, Mức, Nội dung, A, B, C, D, Đáp án, Điểm.');
    return rows.slice(h + 1).map(r => {
      const g = f => map[f] == null ? '' : bo(r[map[f]]);
      let dang = dangTuChu(g('dang'));
      if (!dang) dang = g('A') && g('B') ? (/^[ĐDS\s,;]+$/i.test(g('dapAn')) && g('dapAn').replace(/[^ĐDS]/gi, '').length >= 2 ? 'DS' : 'TN') : (g('dapAn').length < 60 && g('dapAn') ? 'TLN' : 'TL');
      return { dang, chuDe: g('chuDe'), muc: g('muc').replace(/[^0-9]/g, ''), nd: g('nd'), A: g('A'), B: g('B'), C: g('C'), D: g('D'), dapAn: g('dapAn'), diem: g('diem'), hd: g('hd'), tuKhoa: g('tuKhoa') };
    }).filter(c => c.nd);
  }

  function docCSV(text) {
    text = text.replace(/^﻿/, '');
    const dau = (text.split('\n')[0].match(/;/g) || []).length > (text.split('\n')[0].match(/,/g) || []).length ? ';' : (text.split('\n')[0].includes('\t') ? '\t' : ',');
    const rows = []; let r = [], c = '', q = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (q) { if (ch === '"') { if (text[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += ch; }
      else if (ch === '"') q = true;
      else if (ch === dau) { r.push(c); c = ''; }
      else if (ch === '\n') { r.push(c); rows.push(r); r = []; c = ''; }
      else if (ch !== '\r') c += ch;
    }
    if (c || r.length) { r.push(c); rows.push(r); }
    return rows;
  }

  /* ---------- 2. JSON ---------- */
  function tuJSON(d) {
    if (!Array.isArray(d)) throw new Error('Tệp JSON cần là một danh sách.');
    if (d.length && (d[0].mcq || d[0].ds || d[0].tln)) return tuDeCN(d);
    return tuBang([Object.keys(d[0] || {})].concat(d.map(o => Object.values(o))));
  }
  /* Định dạng 30 đề Công nghệ 6: [{mcq:[{bai,lv,q,o,a}], ds:[{bai,dan,y:[[ý,true]]}], tln:[{bai,q,a}], tl1:{id,bai,y:[[ý,hd]]}, tl2:{id,bai,q,hd:[[ý,điểm]]}}] → gộp và bỏ trùng */
  function tuDeCN(des) {
    const out = [], da = new Set();
    const them = c => { const k = c.dang + '|' + c.nd; if (!da.has(k)) { da.add(k); out.push(c); } };
    des.forEach(e => {
      (e.mcq || []).forEach(m => { const o = m.o.slice(); them({ dang: 'TN', chuDe: m.bai || '', muc: String(m.lv || ''), nd: m.q, A: o[0] || '', B: o[1] || '', C: o[2] || '', D: o[3] || '', dapAn: 'ABCD'[m.a], diem: 0.25, hd: '' }); });
      (e.ds || []).forEach(s => { const y = s.y; them({ dang: 'DS', chuDe: s.bai || '', muc: '', nd: s.dan, A: y[0][0], B: y[1][0], C: y[2][0], D: y[3][0], dapAn: y.map(x => x[1] ? 'Đ' : 'S').join(','), diem: 1, hd: '' }); });
      (e.tln || []).forEach(t => them({ dang: 'TLN', chuDe: t.bai || '', muc: String(t.lv || ({ B: 1, H1: 2, H2: 2, V: 3 })[t.k] || ''), nd: t.q, A: '', B: '', C: '', D: '', dapAn: t.a, diem: 0.5, hd: '' }));
      [e.tl1, e.tl2].forEach((t, j) => {
        if (!t) return;
        const nd = t.q ? t.q : t.y.map((y, k) => 'abc'[k] + ') ' + y[0] + ' (0,5 điểm)').join('\n');
        const hd = t.hd ? t.hd.map(h => '- ' + h[0] + ' (' + String(h[1]).replace('.', ',') + ' đ)').join('\n') : t.y.map((y, k) => 'abc'[k] + ') ' + y[1]).join('\n');
        them({ dang: 'TL', chuDe: t.bai || '', muc: j ? '3' : '2', nd, A: '', B: '', C: '', D: '', dapAn: '', diem: 1.5, hd });
      });
    });
    return out;
  }

  /* ---------- 3. Văn bản dán từ Word ----------
     PHẦN I/II/III/IV đặt dạng mặc định; dòng [Mức 2] [Chủ đề: Bài 3] áp dụng cho các câu bên dưới;
     thẻ ngay trên dòng "Câu" chỉ áp dụng cho câu đó. Đáp án TN: dấu * trước phương án hoặc dòng "Đáp án: B".
     Đúng/Sai: ý a) … (Đ) hoặc dòng "Đáp án: Đ, S, S, Đ". */
  function docThe(s, dich) {
    return s.replace(/\[([^\]]+)\]/g, (m0, t) => {
      const k = khongDau(t); let x;
      if ((x = k.match(/^muc\s*(?:do)?\s*:?\s*(\d)/))) dich.muc = x[1];
      else if (/^(biet|nhan biet)$/.test(k)) dich.muc = '1';
      else if (/^(hieu|thong hieu)$/.test(k)) dich.muc = '2';
      else if (/^van dung/.test(k)) dich.muc = '3';
      else if ((x = k.match(/^diem\s*:?\s*([\d.,]+)/))) dich.diem = x[1].replace(',', '.');
      else if (dangTuChu(t)) dich.dang = dangTuChu(t);
      else dich.chuDe = t.replace(/^(chủ đề|chu de)\s*:?\s*/i, '').trim();
      return '';
    }).trim();
  }
  function tuVanBan(text) {
    const lines = text.replace(/\r/g, '').split('\n');
    const out = []; let goiY = '', the = {}, c = null, cho = null;
    const xong = () => {
      if (!c) return;
      const coDS = c.ya.filter(Boolean).length >= 2 && (c.dang === 'DS' || goiYCua(c) === 'DS' || c.ya.some(y => y && y[1] != null) || c.daDS);
      if (!c.dang) c.dang = coDS ? 'DS' : c.o.filter(Boolean).length >= 2 ? 'TN' : (['TLN', 'TL'].includes(c.goiY) ? c.goiY : (c.dapAn && c.dapAn.length < 80 && !c.hd ? 'TLN' : 'TL'));
      if (c.dang !== 'DS' && c.yaRaw.length) c.nd += '\n' + c.yaRaw.join('\n');
      if (c.dang === 'TN') { ['A', 'B', 'C', 'D'].forEach((k, j) => c[k] = c.o[j] || ''); if (c.dung >= 0) c.dapAn = 'ABCD'[c.dung]; }
      else ['A', 'B', 'C', 'D'].forEach(k => c[k] = '');
      if (c.dang === 'DS') { ['A', 'B', 'C', 'D'].forEach((k, j) => c[k] = (c.ya[j] || [''])[0]); const ys = c.ya.filter(Boolean); if (ys.every(y => y[1] != null)) c.dapAn = ys.map(y => y[1] ? 'Đ' : 'S').join(','); }
      if (c.dang === 'TL' && !c.hd && c.dapAn) { c.hd = c.dapAn; c.dapAn = ''; }
      c.nd = c.nd.trim(); c.hd = c.hd.trim(); c.dapAn = String(c.dapAn).trim();
      const r = { dang: c.dang, chuDe: c.chuDe || '', muc: c.muc || '', nd: c.nd, A: c.A, B: c.B, C: c.C, D: c.D, dapAn: c.dapAn, diem: c.diem || '', hd: c.hd, tuKhoa: c.tuKhoa || '' };
      if (r.nd) out.push(r);
      c = null; cho = null;
    };
    const goiYCua = c => c.goiY;
    for (const raw of lines) {
      let s = raw.trim(), m;
      if (!s) { if (cho === 'hd' && c) c.hd += '\n'; continue; }
      const pk = khongDau(s);
      if ((m = pk.match(/^phan\s+(iv|i{1,3})\b/))) { xong(); goiY = dangTuChu(m[1]); the = { chuDe: the.chuDe }; continue; }
      if (/^(\[[^\]]*\]\s*)+$/.test(s)) { xong(); docThe(s, the); continue; }
      if (/^(\[[^\]]*\]\s*)*(câu|cau)\s*\d+/i.test(s)) {
        xong();
        const rieng = Object.assign({}, the);
        s = docThe(s, rieng);
        m = s.match(/^(?:câu|cau)\s*\d+\s*[.:)]?\s*(?:\(\s*([\d.,]+)\s*(?:điểm|đ)\s*\)\s*[.:]?)?\s*(.*)$/i);
        c = { dang: rieng.dang || '', chuDe: rieng.chuDe, muc: rieng.muc, diem: (m && m[1] ? m[1].replace(',', '.') : '') || rieng.diem || '', nd: m ? m[2] : s,
          o: [], ya: [], yaRaw: [], dung: -1, dapAn: '', hd: '', goiY };
        if (!c.dang && (goiY === 'TN' || goiY === 'DS')) c.goiY = goiY;
        cho = 'nd'; continue;
      }
      if (!c) continue;
      if (cho !== 'hd' && (m = s.match(/^(\*?)\s*([A-D])\s*[.)]\s*(.*)$/))) {
        let t = m[3], dung = !!m[1];
        if (/^\*/.test(t)) { dung = true; t = t.slice(1); }
        if (/\s\*$/.test(t)) { dung = true; t = t.replace(/\s*\*$/, ''); }
        c.o['ABCD'.indexOf(m[2])] = t.trim();
        if (dung) c.dung = 'ABCD'.indexOf(m[2]);
        cho = 'o'; continue;
      }
      if (cho !== 'hd' && (m = s.match(/^([a-d])\s*[.)]\s*(.*)$/))) {
        let t = m[2], v = null;
        const dd = t.match(/\s*[([]\s*(đ|đúng|s|sai|d|dung)\s*[)\]]\s*\.?$/i);
        if (dd) { v = /^(đ|đúng|d|dung)$/i.test(dd[1]); t = t.slice(0, dd.index); }
        c.ya['abcd'.indexOf(m[1])] = [t.trim(), v]; c.yaRaw.push(s);
        cho = 'ya'; continue;
      }
      if ((m = s.match(/^(đáp án|dap an|trả lời đúng)\s*[:.]?\s*(.*)$/i))) {
        const v = m[2].trim();
        if (c.o.length && /^[A-D]\.?$/i.test(v)) c.dung = 'ABCD'.indexOf(v[0].toUpperCase());
        else if (c.ya.length && /^[ĐDS\s,;\-–]+$/i.test(v)) { c.daDS = true; v.toUpperCase().replace(/[^ĐDS]/g, '').split('').forEach((k, j) => { if (c.ya[j]) c.ya[j][1] = k !== 'S'; }); }
        else c.dapAn = v;
        cho = 'da'; continue;
      }
      if ((m = s.match(/^(hướng dẫn chấm|hướng dẫn|huong dan|gợi ý)\s*[:.]?\s*(.*)$/i))) { c.hd += m[2] + '\n'; cho = 'hd'; continue; }
      if (cho === 'hd') c.hd += s + '\n';
      else if (cho === 'nd') c.nd += '\n' + s;
      else if (cho === 'da') c.dapAn += ' ' + s;
      else if (cho === 'ya') c.yaRaw.push(s);
    }
    xong();
    return out;
  }

  /* Kiểm tra từng câu, trả về danh sách lỗi để cô sửa trước khi lưu */
  function kiemTra(ds) {
    const loi = [];
    ds.forEach((c, i) => {
      const n = 'Câu ' + (i + 1) + ' (' + c.dang + '): ';
      if (!['TN', 'DS', 'TLN', 'TL'].includes(c.dang)) loi.push(n + 'không rõ dạng câu');
      if (c.dang === 'TN') {
        if (!c.A || !c.B) loi.push(n + 'thiếu phương án A, B');
        if (!/^[A-D]$/i.test(c.dapAn)) loi.push(n + 'chưa có đáp án đúng (A/B/C/D)');
        else if (!c[c.dapAn.toUpperCase()]) loi.push(n + 'đáp án ' + c.dapAn + ' trỏ vào phương án trống');
      }
      if (c.dang === 'DS') {
        const k = String(c.dapAn).toUpperCase().replace(/[^ĐDS]/g, '');
        const soY = ['A', 'B', 'C', 'D'].filter(x => c[x]).length;
        if (soY < 2) loi.push(n + 'cần các ý a), b), c), d)');
        if (k.length !== soY) loi.push(n + 'đáp án Đúng/Sai chưa đủ cho ' + soY + ' ý');
      }
      if (c.dang === 'TLN' && !c.dapAn) loi.push(n + 'chưa có đáp án');
    });
    return loi;
  }

  async function docTep(file) {
    const ten = file.name.toLowerCase();
    if (ten.endsWith('.json')) return tuJSON(JSON.parse(await file.text()));
    if (ten.endsWith('.csv') || ten.endsWith('.tsv')) return tuBang(docCSV(await file.text()));
    if (ten.endsWith('.txt') || ten.endsWith('.md')) return tuVanBan(await file.text());
    if (/\.xlsx?$|\.ods$/.test(ten)) {
      if (!window.XLSX) await new Promise((ok, loi) => { const s = document.createElement('script'); s.src = 'https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js'; s.onload = ok; s.onerror = () => loi(new Error('Không tải được bộ đọc Excel. Cô kiểm tra mạng.')); document.head.append(s); });
      const wb = XLSX.read(await file.arrayBuffer());
      let all = [];
      for (const n of wb.SheetNames) { try { all = all.concat(tuBang(XLSX.utils.sheet_to_json(wb.Sheets[n], { header: 1, defval: '' }))); } catch (e) { if (wb.SheetNames.length === 1) throw e; } }
      return all;
    }
    if (ten.endsWith('.docx')) {
      if (!window.mammoth) await new Promise((ok, loi) => { const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/mammoth@1.8.0/mammoth.browser.min.js'; s.onload = ok; s.onerror = () => loi(new Error('Không tải được bộ đọc Word. Cô kiểm tra mạng.')); document.head.append(s); });
      const r = await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
      return tuVanBan(r.value);
    }
    throw new Error('Chưa đọc được loại tệp này. Cô dùng tệp Excel (.xlsx), .csv, Word (.docx), .txt hoặc .json.');
  }

  /* ---------- Danh sách học sinh ----------
     Đọc được bảng có cột "Mã HS", "Họ và tên", (Lớp), (Email), (Giới tính); hoặc danh sách chia theo dòng "LỚP 6G1" / "KHỐI 6" như danh sách toàn trường. */
  function dsTuBang(rows, tenTrang) {
    let h = -1, c = {};
    for (let i = 0; i < Math.min(rows.length, 30); i++) {
      const m = {};
      (rows[i] || []).forEach((v, j) => {
        const k = khongDau(v);
        if (m.ma == null && /^ma\b|ma (so )?(hs|hoc sinh)|^ma$|^id$/.test(k)) m.ma = j;
        else if (m.ten == null && /ho (va )?ten|^ten hoc sinh/.test(k)) m.ten = j;
        else if (m.lop == null && /^lop\b/.test(k)) m.lop = j;
        else if (m.email == null && /mail/.test(k)) m.email = j;
        else if (m.gt == null && /gioi tinh/.test(k)) m.gt = j;
      });
      if (m.ma != null && m.ten != null) { h = i; c = m; break; }
    }
    if (h < 0) return { ds: [], thieuMa: [] };
    const nhom = s => { const x = bo(s).match(/^(lớp|khối|lop|khoi)\s*[:.]?\s*(\S+)\s*$/i); return x ? (/^l/i.test(x[1]) ? x[2].toUpperCase() : 'Khối ' + x[2]) : ''; };
    let lop = nhom(String(tenTrang || '').replace(/^khôi/i, 'Khối'));
    const ds = [], thieuMa = [];
    for (let i = h + 1; i < rows.length; i++) {
      const r = rows[i] || [];
      const o = r.map(bo).filter(Boolean);
      if (o.length === 1 && nhom(o[0])) { lop = nhom(o[0]); continue; }
      const ten = bo(r[c.ten]).replace(/\s+/g, ' '), ma = bo(r[c.ma]).replace(/\s+/g, '');
      if (!ten || /^\d+$/.test(ten) || /^(hs|tổng|cộng)/i.test(ten)) continue;
      const hs = { ma, ten, lop: c.lop != null && bo(r[c.lop]) ? bo(r[c.lop]).toUpperCase() : lop, email: c.email != null ? bo(r[c.email]).toLowerCase() : '', gt: c.gt != null ? bo(r[c.gt]) : '' };
      if (!ma) thieuMa.push(hs); else ds.push(hs);
    }
    return { ds, thieuMa };
  }
  async function docDanhSach(file) {
    const ten = file.name.toLowerCase();
    let out = { ds: [], thieuMa: [] };
    const gop = r => { out.ds = out.ds.concat(r.ds); out.thieuMa = out.thieuMa.concat(r.thieuMa); };
    if (ten.endsWith('.csv') || ten.endsWith('.tsv') || ten.endsWith('.txt')) gop(dsTuBang(docCSV(await file.text()), ''));
    else if (/\.xlsx?$|\.ods$/.test(ten)) {
      if (!window.XLSX) await new Promise((ok, loi) => { const s = document.createElement('script'); s.src = 'https://cdn.sheetjs.com/xlsx-0.20.3/package/dist/xlsx.full.min.js'; s.onload = ok; s.onerror = () => loi(new Error('Không tải được bộ đọc Excel. Cô kiểm tra mạng.')); document.head.append(s); });
      const wb = XLSX.read(await file.arrayBuffer());
      wb.SheetNames.forEach(n => gop(dsTuBang(XLSX.utils.sheet_to_json(wb.Sheets[n], { header: 1, defval: '', raw: false }), n)));
    } else throw new Error('Cô dùng tệp Excel (.xlsx) hoặc .csv cho danh sách học sinh.');
    if (!out.ds.length && !out.thieuMa.length) throw new Error('Không tìm thấy học sinh. Bảng cần có cột "Mã học sinh" và "Họ và tên".');
    const trung = {}; out.ds.forEach(h => { const k = h.ma.toUpperCase(); trung[k] = (trung[k] || 0) + 1; });
    out.trungMa = Object.keys(trung).filter(k => trung[k] > 1);
    return out;
  }

  return { docTep, tuVanBan, tuBang, docCSV, tuJSON, kiemTra, dsTuBang, docDanhSach };
})();
if (typeof module !== 'undefined') module.exports = NhapDe;

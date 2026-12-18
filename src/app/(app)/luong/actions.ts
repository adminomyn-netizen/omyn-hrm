"use server";

import { revalidatePath } from "next/cache";
import { coQuyenCongLuongCua, layNguoiDungHienTai } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { guiChoNguoiDung } from "@/lib/push";
import { congChuanTheoKy, type ThamSo } from "@/lib/luong/tinh-luong";
import { layBangCongThang } from "@/lib/bang-cong";
import { tongGiamTruThang } from "@/lib/vi-pham";
import { tongGioTheoLoai } from "@/lib/tang-ca";
import { dbHr } from "@/lib/hr-db";
import { buocKeTiep, duocDatKhauTru10, duocDuyetLuong } from "@/lib/luong/nguoi-duyet";
import { dongBoKpiVaoLuong } from "@/lib/luong/kpi-vao-luong";
import { cotKetQua, dongBoKyTuHoSo, tuDong, type Dong } from "@/lib/luong/dong-bo-ky";

export type KetQuaLuong = { loi?: string; ok?: boolean; thongBao?: string };
const KHONG_QUYEN: KetQuaLuong = { loi: "Chỉ Quản trị và Kỹ thuật mới được xem và sửa lương." };

const chuoi = (fd: FormData, k: string, toiDa = 300) => String(fd.get(k) ?? "").trim().slice(0, toiDa);
const uuid = (s: string) => /^[0-9a-f-]{36}$/i.test(s);
/** Số nguyên không âm từ ô tiền ("12.500.000" → 12500000). */
const tien = (fd: FormData, k: string) => {
  const s = String(fd.get(k) ?? "").replace(/[^\d]/g, "");
  return s ? Math.min(Number(s), 9_000_000_000_000) : 0;
};
/** Số thập phân bước 0,5 (ngày công, giờ). */
const buoc05 = (fd: FormData, k: string, toiDa: number) => {
  const n = Number(String(fd.get(k) ?? "0").replace(",", "."));
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.min(Math.round(n * 2) / 2, toiDa);
};
const bool = (fd: FormData, k: string) => String(fd.get(k) ?? "") === "1";
const lamMoi = () => {
  revalidatePath("/luong");
  revalidatePath("/dashboard");
};

/** Quản trị/Kỹ thuật, hoặc người được mở quyền công lương (chưa đổi mật khẩu tạm thì không). Duyệt bảng lương và khấu trừ 10% vẫn chỉ chị Lâm/chị Linh (nguoi-duyet.ts). */
async function chiQuanTri() {
  const nd = await layNguoiDungHienTai();
  if (!nd) return null;
  if (nd.vaiTro === "admin" || nd.vaiTro === "ky_thuat") return nd;
  return !nd.phaiDoiMatKhau && (await coQuyenCongLuongCua(nd)) ? nd : null;
}

async function docThamSo(): Promise<{ p: ThamSo; chuaXacNhan: number }> {
  const { data } = await createAdminClient().from("tham_so_luong").select("khoa, gia_tri, xac_nhan_luc");
  const p: ThamSo = {};
  let chua = 0;
  for (const t of data ?? []) {
    p[t.khoa] = Number(t.gia_tri);
    if (!t.xac_nhan_luc) chua++;
  }
  return { p, chuaXacNhan: chua };
}

/** Kỳ còn sửa được dòng lương khi đang "mở" hoặc "đã lập". Từ khi duyệt trở đi bị khoá. */
async function kyDangSua(kyId: string) {
  const { data } = await createAdminClient().from("ky_luong").select("id, thang, nam, trang_thai").eq("id", kyId).maybeSingle();
  if (!data) return { loi: "Không tìm thấy kỳ lương." as const };
  if (!["mo", "da_lap"].includes(data.trang_thai)) return { loi: "Kỳ lương đã khoá sửa (từ khi đã duyệt). Không đổi được số liệu." as const };
  return { ky: data };
}

// ─────────────── thỏa thuận lương ───────────────
export async function luuThoaThuan(fd: FormData): Promise<KetQuaLuong> {
  const nd = await chiQuanTri();
  if (!nd) return KHONG_QUYEN;
  const nvId = chuoi(fd, "nhan_vien_id", 40);
  if (!uuid(nvId)) return { loi: "Thiếu nhân viên." };
  const luong = tien(fd, "luong_thoa_thuan");
  const kpi = Math.round(Number(chuoi(fd, "ty_le_kpi", 3)) || 0);
  const phuThuoc = Math.round(Number(chuoi(fd, "so_nguoi_phu_thuoc", 2)) || 0);
  const kieu = chuoi(fd, "kieu_cong", 20);
  if (luong <= 0) return { loi: "Nhập lương thỏa thuận lớn hơn 0." };
  if (kpi < 0 || kpi > 50) return { loi: "% KPI nền từ 0 đến 50." };
  if (phuThuoc < 0 || phuThuoc > 20) return { loi: "Số người phụ thuộc từ 0 đến 20." };
  if (!["van_phong", "van_hanh"].includes(kieu)) return { loi: "Kiểu công không hợp lệ." };

  const { error } = await createAdminClient().from("luong_thoa_thuan").upsert({
    nhan_vien_id: nvId, luong_thoa_thuan: luong, ty_le_kpi: kpi, phu_cap: tien(fd, "phu_cap"), phu_cap_mien_thue: bool(fd, "phu_cap_mien_thue"),
    an_ca: bool(fd, "an_ca"), dong_bh: bool(fd, "dong_bh"), so_nguoi_phu_thuoc: phuThuoc, kieu_cong: kieu, ghi_chu: chuoi(fd, "ghi_chu") || null, cap_nhat_luc: new Date().toISOString(),
    // Ô khấu trừ 10% chỉ chị Lâm/chị Linh đổi được; người khác lưu thì giữ nguyên giá trị cũ (không gửi cột này).
    ...(duocDatKhauTru10(nd.id) ? { khau_tru_10: bool(fd, "khau_tru_10") } : {}),
  });
  if (error) return { loi: "Chưa lưu được thỏa thuận lương. Thử lại sau." };
  lamMoi();
  return { ok: true };
}

// ─────────────── kỳ lương ───────────────
export async function taoKyLuong(fd: FormData): Promise<KetQuaLuong> {
  if (!(await chiQuanTri())) return KHONG_QUYEN;
  const thang = Number(chuoi(fd, "thang", 2));
  const nam = Number(chuoi(fd, "nam", 4));
  if (!Number.isInteger(thang) || thang < 1 || thang > 12 || !Number.isInteger(nam) || nam < 2024 || nam > 2100) return { loi: "Chọn tháng và năm hợp lệ." };
  const { error } = await createAdminClient().from("ky_luong").insert({ ten_ky: `Tháng ${thang}/${nam}`, thang, nam });
  if (error) return { loi: error.message.includes("duplicate") ? "Kỳ lương này đã có." : "Chưa tạo được kỳ lương. Thử lại sau." };
  lamMoi();
  return { ok: true };
}

export async function xoaKyLuong(fd: FormData): Promise<KetQuaLuong> {
  if (!(await chiQuanTri())) return KHONG_QUYEN;
  const kyId = chuoi(fd, "ky_id", 40);
  if (!uuid(kyId)) return { loi: "Thiếu kỳ lương." };
  const db = createAdminClient();
  const { data: ky } = await db.from("ky_luong").select("trang_thai").eq("id", kyId).maybeSingle();
  if (!ky) return { loi: "Không tìm thấy kỳ lương." };
  if (ky.trang_thai !== "mo") return { loi: "Chỉ xoá được kỳ còn ở bước Mở." };
  const { count } = await db.from("bang_luong").select("id", { count: "exact", head: true }).eq("ky_luong_id", kyId);
  if ((count ?? 0) > 0) return { loi: "Kỳ đã có dòng lương nên không xoá được." };
  const { error } = await db.from("ky_luong").delete().eq("id", kyId);
  if (error) return { loi: "Chưa xoá được kỳ. Thử lại sau." };
  lamMoi();
  return { ok: true };
}

/** Lập dòng lương cho mọi nhân viên còn làm đã có thỏa thuận (chụp lại thỏa thuận hiện tại). Dòng đã có không bị ghi đè. */
export async function lapBangLuong(fd: FormData): Promise<KetQuaLuong> {
  if (!(await chiQuanTri())) return KHONG_QUYEN;
  const kyId = chuoi(fd, "ky_id", 40);
  if (!uuid(kyId)) return { loi: "Thiếu kỳ lương." };
  const kt = await kyDangSua(kyId);
  if ("loi" in kt) return { loi: kt.loi };
  const { ky } = kt;
  if (!ky.thang || !ky.nam) return { loi: "Kỳ lương thiếu tháng/năm." };

  const db = createAdminClient();
  const [{ p }, nv, tt, co, cc] = await Promise.all([
    docThamSo(),
    db.from("nhan_vien").select("id, ho_ten, trang_thai, ngay_vao_lam").neq("trang_thai", "Đã nghỉ"),
    db.from("luong_thoa_thuan").select("*"),
    db.from("bang_luong").select("nhan_vien_id").eq("ky_luong_id", kyId),
    layBangCongThang(ky.nam, ky.thang),
  ]);
  const congTheoNguoi = new Map(cc.dong.map((d) => [d.nhanVienId, d.tong]));
  const giamTru = await tongGiamTruThang(ky.nam, ky.thang);
  // Giờ tăng ca đã xác nhận và thưởng/hoa hồng trong tháng của kỳ lương: đổ thẳng vào dòng lương (không nhập hai lần).
  const dauThang = `${ky.nam}-${String(ky.thang).padStart(2, "0")}-01`;
  const dauThangSau = ky.thang === 12 ? `${ky.nam + 1}-01-01` : `${ky.nam}-${String(ky.thang + 1).padStart(2, "0")}-01`;
  const [tcTho, thTho] = await Promise.all([
    dbHr().from("tang_ca").select("nhan_vien_id, so_gio, loai_ngay").gte("ngay", dauThang).lt("ngay", dauThangSau),
    dbHr().from("thuong_hoa_hong").select("nhan_vien_id, loai, so_tien").gte("ngay", dauThang).lt("ngay", dauThangSau),
  ]);
  const tcTheo = new Map<string, { so_gio: number; loai_ngay: string }[]>();
  for (const r of (tcTho.data ?? []) as { nhan_vien_id: string; so_gio: number; loai_ngay: string }[]) tcTheo.set(r.nhan_vien_id, [...(tcTheo.get(r.nhan_vien_id) ?? []), r]);
  const thTheo = new Map<string, { hoaHong: number; thuongKhac: number }>();
  for (const r of (thTho.data ?? []) as { nhan_vien_id: string; loai: string; so_tien: number }[]) {
    const c = thTheo.get(r.nhan_vien_id) ?? { hoaHong: 0, thuongKhac: 0 };
    if (r.loai === "Hoa hồng") c.hoaHong += Number(r.so_tien); else c.thuongKhac += Number(r.so_tien);
    thTheo.set(r.nhan_vien_id, c);
  }
  const ttMap = new Map((tt.data ?? []).map((t) => [t.nhan_vien_id, t]));
  const daCo = new Set((co.data ?? []).map((c) => c.nhan_vien_id));
  const thieu: string[] = [];
  const moi: Record<string, unknown>[] = [];
  for (const n of nv.data ?? []) {
    if (daCo.has(n.id)) continue;
    const t = ttMap.get(n.id);
    if (!t) {
      thieu.push(n.ho_ten);
      continue;
    }
    const congChuan = congChuanTheoKy(t.kieu_cong as "van_phong" | "van_hanh", ky.nam, ky.thang, p.t7_nghi_moi_thang ?? 2, cc.thu7Lam ? cc.thu7Lam.length : null);
    const gioOt = tongGioTheoLoai(tcTheo.get(n.id) ?? []);
    const thuong = thTheo.get(n.id) ?? { hoaHong: 0, thuongKhac: 0 };
    // Công hưởng và ngày làm lấy từ bảng công tháng (X, N, CT, P, L…): cùng một hàm với bảng chấm công nên không lệch nhau.
    const tong = congTheoNguoi.get(n.id);
    const congHuong = Math.min(tong?.congHuong ?? 0, congChuan);
    const ngayCham = Math.min(tong?.congLam ?? 0, congChuan);
    const dong: Dong = {
      luong_thoa_thuan: Number(t.luong_thoa_thuan), ty_le_kpi: t.ty_le_kpi, thu_viec: n.trang_thai === "Thử việc", cong_chuan: congChuan, cong_huong: congHuong, ngay_lam: ngayCham,
      ty_le_ht_kpi: 100, phu_cap: Number(t.phu_cap), phu_cap_mien_thue: t.phu_cap_mien_thue, an_ca: t.an_ca, dong_bh: t.dong_bh, khau_tru_10: t.khau_tru_10, so_nguoi_phu_thuoc: t.so_nguoi_phu_thuoc,
      gio_ot_thuong: gioOt.thuong, gio_ot_nghi_tuan: gioOt.nghiTuan, gio_ot_le: gioOt.le, hoa_hong: thuong.hoaHong, thuong_khac: thuong.thuongKhac, khau_tru_khac: 0, giam_tru_kpi: giamTru.get(n.id) ?? 0,
    };
    moi.push({ ky_luong_id: kyId, nhan_vien_id: n.id, kieu_cong: t.kieu_cong, ...dong, ...cotKetQua(tuDong(dong), p) });
  }
  if (moi.length > 0) {
    const { error } = await db.from("bang_luong").insert(moi as never);
    if (error) return { loi: "Chưa lập được bảng lương. Thử lại sau." };
    if (ky.trang_thai === "mo") await db.from("ky_luong").update({ trang_thai: "da_lap", chuyen_luc: new Date().toISOString() }).eq("id", kyId);
  }
  if (moi.length > 0 && ky.nam && ky.thang) await dongBoKpiVaoLuong(`${ky.nam}-${String(ky.thang).padStart(2, "0")}`).catch(() => undefined);
  lamMoi();
  const tb = `Đã lập ${moi.length} dòng lương.` + (thieu.length ? ` ${thieu.length} người chưa có thỏa thuận lương nên chưa có dòng: ${thieu.slice(0, 5).join(", ")}${thieu.length > 5 ? "…" : ""}.` : "");
  return { ok: true, thongBao: tb };
}

export async function luuDongLuong(fd: FormData): Promise<KetQuaLuong> {
  if (!(await chiQuanTri())) return KHONG_QUYEN;
  const id = chuoi(fd, "id", 40);
  if (!uuid(id)) return { loi: "Thiếu dòng lương." };
  const db = createAdminClient();
  const { data: cu } = await db.from("bang_luong").select("*").eq("id", id).maybeSingle();
  if (!cu) return { loi: "Không tìm thấy dòng lương." };
  const kt = await kyDangSua(cu.ky_luong_id);
  if ("loi" in kt) return { loi: kt.loi };

  const congChuan = Number(cu.cong_chuan);
  const moi: Dong = {
    ...(cu as unknown as Dong),
    cong_huong: Math.min(buoc05(fd, "cong_huong", 31), congChuan),
    ngay_lam: buoc05(fd, "ngay_lam", 31),
    ty_le_ht_kpi: Math.min(Math.max(0, Math.round((Number(chuoi(fd, "ty_le_ht_kpi", 8).replace(",", ".")) || 0) * 100) / 100), 200), // 2 số lẻ (0102: phiếu KPI theo số việc)
    gio_ot_thuong: buoc05(fd, "gio_ot_thuong", 100), gio_ot_nghi_tuan: buoc05(fd, "gio_ot_nghi_tuan", 100), gio_ot_le: buoc05(fd, "gio_ot_le", 100),
    hoa_hong: tien(fd, "hoa_hong"), thuong_khac: tien(fd, "thuong_khac"), khau_tru_khac: tien(fd, "khau_tru_khac"),
  };
  const { p } = await docThamSo();
  const { error } = await db.from("bang_luong").update({
    cong_huong: moi.cong_huong, ngay_lam: moi.ngay_lam, ty_le_ht_kpi: moi.ty_le_ht_kpi, gio_ot_thuong: moi.gio_ot_thuong, gio_ot_nghi_tuan: moi.gio_ot_nghi_tuan, gio_ot_le: moi.gio_ot_le,
    hoa_hong: moi.hoa_hong, thuong_khac: moi.thuong_khac, khau_tru_khac: moi.khau_tru_khac, ghi_chu: chuoi(fd, "ghi_chu") || null, ...cotKetQua(tuDong(moi), p),
  }).eq("id", id);
  if (error) return { loi: "Chưa lưu được dòng lương. Thử lại sau." };
  lamMoi();
  return { ok: true };
}

/** Lấy lại công hưởng + ngày đi làm của MỘT dòng từ bảng công tháng (dùng sau khi đổi ngày lễ, thêm đơn nghỉ...). Nếu dòng có "chính thức từ ngày" thì tính lại luôn công thử việc.
 *  Chỉ chạy khi nhân sự bấm; đồng bộ tự động không ghi đè công đã nhập tay. */
async function laiCongMotDong(dongId: string, ngayChinhThuc: string | null | undefined): Promise<KetQuaLuong> {
  const db = createAdminClient();
  const { data: cu } = await db.from("bang_luong").select("*").eq("id", dongId).maybeSingle();
  if (!cu) return { loi: "Không tìm thấy dòng lương." };
  const kt = await kyDangSua(cu.ky_luong_id);
  if ("loi" in kt) return { loi: kt.loi };
  const { ky } = kt;
  if (!ky.nam || !ky.thang) return { loi: "Kỳ lương này không gắn với một tháng cụ thể." };
  const bang = await layBangCongThang(ky.nam, ky.thang);
  const nguoi = bang.dong.find((x) => x.nhanVienId === cu.nhan_vien_id);
  if (!nguoi) return { loi: "Không thấy người này trong bảng công tháng." };
  const congChuan = Number(cu.cong_chuan);
  const congHuong = Math.min(nguoi.tong.congHuong, congChuan);
  const ngayLam = Math.min(nguoi.tong.congLam, congChuan);
  let congThuViec: number | null = null;
  if (ngayChinhThuc) {
    const tu = `${ky.nam}-${String(ky.thang).padStart(2, "0")}-01`;
    if (ngayChinhThuc > tu) {
      // Công hưởng của các ngày TRƯỚC ngày chính thức (bước 0,5).
      const truoc = nguoi.o.reduce((t, o, i) => (`${ky.nam}-${String(ky.thang).padStart(2, "0")}-${String(i + 1).padStart(2, "0")}` < ngayChinhThuc ? t + o.cong : t), 0);
      congThuViec = Math.min(Math.round(truoc * 2) / 2, congHuong);
    }
  }
  const { p } = await docThamSo();
  const moi = { ...(cu as unknown as Dong), cong_huong: congHuong, ngay_lam: ngayLam, cong_thu_viec: congThuViec };
  const { error } = await dbHr().from("bang_luong").update({ cong_huong: congHuong, ngay_lam: ngayLam, cong_thu_viec: congThuViec, ngay_chinh_thuc: congThuViec === null ? null : ngayChinhThuc, ...cotKetQua(tuDong(moi), p) }).eq("id", dongId);
  if (error) return { loi: "Chưa lưu được. Thử lại sau." };
  lamMoi();
  return { ok: true, thongBao: congThuViec === null ? `Đã lấy lại công từ bảng công: ${congHuong} công hưởng, ${ngayLam} ngày đi làm.` : `Đã lấy lại công từ bảng công: ${congHuong} công hưởng = ${congThuViec} công thử việc + ${congHuong - congThuViec} công chính thức.` };
}

/** Lấy lại công của một dòng lương từ bảng công tháng (giữ nguyên ngày chính thức nếu đã đặt). */
export async function layLaiCongTuBangCong(fd: FormData): Promise<KetQuaLuong> {
  if (!(await chiQuanTri())) return KHONG_QUYEN;
  const id = chuoi(fd, "id", 40);
  if (!uuid(id)) return { loi: "Thiếu dòng lương." };
  const { data: cu } = await dbHr().from("bang_luong").select("ngay_chinh_thuc").eq("id", id).maybeSingle();
  return laiCongMotDong(id, (cu as { ngay_chinh_thuc: string | null } | null)?.ngay_chinh_thuc);
}

/** Đặt (hoặc xoá) "chính thức từ ngày" cho một dòng lương: công trước ngày đó tính mức thử việc, từ ngày đó tính mức chính thức. Công được lấy từ bảng công tháng. */
export async function datNgayChinhThuc(fd: FormData): Promise<KetQuaLuong> {
  if (!(await chiQuanTri())) return KHONG_QUYEN;
  const id = chuoi(fd, "id", 40);
  if (!uuid(id)) return { loi: "Thiếu dòng lương." };
  const ngay = chuoi(fd, "ngay", 10);
  if (ngay && (!/^\d{4}-\d{2}-\d{2}$/.test(ngay) || Number.isNaN(Date.parse(ngay)))) return { loi: "Chọn ngày chính thức." };
  return laiCongMotDong(id, ngay || null);
}

/** Cập nhật cả kỳ rồi tính lại (ép tính lại mọi dòng, dùng sau khi đổi tham số). Xem `dongBoKyTuHoSo`. */
export async function tinhLaiKy(fd: FormData): Promise<KetQuaLuong> {
  if (!(await chiQuanTri())) return KHONG_QUYEN;
  const kyId = chuoi(fd, "ky_id", 40);
  if (!uuid(kyId)) return { loi: "Thiếu kỳ lương." };
  const kt = await kyDangSua(kyId);
  if ("loi" in kt) return { loi: kt.loi };
  const { p } = await docThamSo();
  const r = await dongBoKyTuHoSo(kyId, p, true);
  if (r.loi) return { loi: r.loi };
  lamMoi();
  return { ok: true, thongBao: `Đã cập nhật từ hồ sơ và tính lại ${r.tong} dòng.` };
}

/** Chuyển kỳ sang bước kế tiếp (chỉ đi tiến). Duyệt chỉ được khi mọi tham số đã được xác nhận. */
export async function chuyenKyLuong(fd: FormData): Promise<KetQuaLuong> {
  const nd = await chiQuanTri();
  if (!nd) return KHONG_QUYEN;
  const kyId = chuoi(fd, "ky_id", 40);
  if (!uuid(kyId)) return { loi: "Thiếu kỳ lương." };
  const db = createAdminClient();
  const { data: ky } = await db.from("ky_luong").select("trang_thai").eq("id", kyId).maybeSingle();
  if (!ky) return { loi: "Không tìm thấy kỳ lương." };
  const den = buocKeTiep(ky.trang_thai);
  if (!den) return { loi: "Kỳ lương đã ở bước cuối." };
  if (den === "da_duyet" && !duocDuyetLuong(nd.id)) return { loi: "Chỉ chị Lâm hoặc chị Linh được duyệt bảng lương." };
  const { count } = await db.from("bang_luong").select("id", { count: "exact", head: true }).eq("ky_luong_id", kyId);
  if (den === "da_lap" && (count ?? 0) === 0) return { loi: "Chưa có dòng lương nào. Bấm \"Lập bảng lương\" trước." };
  if (den === "da_duyet") {
    const { chuaXacNhan } = await docThamSo();
    if (chuaXacNhan > 0) return { loi: `Còn ${chuaXacNhan} tham số tính lương chưa được xác nhận. Vào tab Tham số để xác nhận trước khi duyệt.` };
  }
  const { error } = await db.from("ky_luong").update({ trang_thai: den, chuyen_luc: new Date().toISOString(), ...(den === "da_chi" ? { da_thanh_toan: true } : {}) }).eq("id", kyId);
  if (error) return { loi: "Chưa chuyển được bước. Thử lại sau." };
  // Lưu vết ai chuyển bước nào, lúc nào (đặc biệt là người duyệt).
  await db.from("nhat_ky").insert({ nguoi_thuc_hien: nd.id, bang: "ky_luong", hanh_dong: den === "da_duyet" ? "DUYET" : "CHUYEN_BUOC", ban_ghi: kyId, truoc: { trang_thai: ky.trang_thai }, sau: { trang_thai: den, nguoi: nd.hoTen } });
  if (den === "da_duyet" || den === "da_chi") {
    // Gửi phiếu lương cho từng người (như nút "Gửi bảng lương" bên Lark): thông báo chung chung, không ghi số tiền để khỏi lộ trên màn hình khoá.
    const [{ data: ky2 }, { data: dong }] = await Promise.all([db.from("ky_luong").select("thang, nam").eq("id", kyId).maybeSingle(), db.from("bang_luong").select("nhan_vien:nhan_vien_id(user_id)").eq("ky_luong_id", kyId)]);
    const users = (dong ?? []).map((d) => (d.nhan_vien as { user_id?: string | null } | null)?.user_id).filter((u): u is string => !!u);
    const ky_ = ky2 ? `${String(ky2.thang).padStart(2, "0")}/${ky2.nam}` : "";
    await guiChoNguoiDung(users, den === "da_duyet" ? { tieuDe: `Phiếu lương tháng ${ky_} đã có`, noiDung: "Mở để xem chi tiết công và các khoản. Thắc mắc báo nhân sự trong 1 ngày làm việc.", url: "/luong", tag: `luong-${kyId}` } : { tieuDe: `Lương tháng ${ky_} đã được chi`, noiDung: "Kiểm tra tài khoản và xem phiếu lương trong OMYN.", url: "/luong", tag: `luong-chi-${kyId}` });
  }
  lamMoi();
  return { ok: true };
}

// ─────────────── tham số ───────────────
export async function luuThamSo(fd: FormData): Promise<KetQuaLuong> {
  if (!(await chiQuanTri())) return KHONG_QUYEN;
  const khoa = chuoi(fd, "khoa", 60);
  const gia = Number(String(fd.get("gia_tri") ?? "").replace(/\./g, "").replace(",", "."));
  if (!/^[a-z0-9_]+$/.test(khoa) || !Number.isFinite(gia) || gia < 0) return { loi: "Giá trị không hợp lệ." };
  const { error } = await createAdminClient().from("tham_so_luong").update({ gia_tri: gia, xac_nhan_boi: null, xac_nhan_luc: null, cap_nhat_luc: new Date().toISOString() }).eq("khoa", khoa);
  if (error) return { loi: "Chưa lưu được tham số. Thử lại sau." };
  lamMoi();
  return { ok: true, thongBao: "Đã lưu. Tham số này cần xác nhận lại." };
}

export async function xacNhanThamSo(): Promise<KetQuaLuong> {
  const nd = await chiQuanTri();
  if (!nd) return KHONG_QUYEN;
  const { error } = await createAdminClient().from("tham_so_luong").update({ xac_nhan_boi: nd.id, xac_nhan_luc: new Date().toISOString() }).is("xac_nhan_luc", null);
  if (error) return { loi: "Chưa xác nhận được. Thử lại sau." };
  lamMoi();
  return { ok: true };
}

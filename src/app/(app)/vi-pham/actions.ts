"use server";

import { revalidatePath } from "next/cache";
import { coQuyenCongLuongCua, layNguoiDungHienTai } from "@/lib/auth";
import { dbHr } from "@/lib/hr-db";
import { ghiLichSuNhanSu } from "@/lib/nhan-su-lich-su";
import { NGAY_HIEU_LUC_VI_PHAM, layDanhMucViPham, quetViPhamTuChamCong } from "@/lib/vi-pham";

export type KetQuaViPham = { loi?: string; ok?: boolean; thongBao?: string };
const NGAY = /^\d{4}-\d{2}-\d{2}$/;
const chuoi = (fd: FormData, k: string, toiDa: number) => String(fd.get(k) ?? "").trim().slice(0, toiDa);
const dong = (n: number) => n.toLocaleString("vi-VN");
const TRANG_THAI: Record<string, string> = { cho_xac_nhan: "Chờ xác nhận", da_xac_nhan: "Đã xác nhận", huy: "Đã huỷ" };

async function quanTri() {
  const nd = await layNguoiDungHienTai();
  if (!nd || nd.phaiDoiMatKhau || !(await coQuyenCongLuongCua(nd))) return null;
  return nd;
}
const lamMoi = () => {
  revalidatePath("/vi-pham");
  revalidatePath("/luong");
};

/** Nhân sự ghi một lỗi (có căn cứ: biên bản, xác nhận của quản lý…). Ghi tay coi như đã xác nhận, tính vào Lương KPI của tháng phát sinh. */
export async function themViPham(fd: FormData): Promise<KetQuaViPham> {
  const nd = await quanTri();
  if (!nd) return { loi: "Chỉ Quản trị và Kỹ thuật mới ghi được vi phạm." };
  const nhanVienId = chuoi(fd, "nhan_vien_id", 40), ngay = chuoi(fd, "ngay", 10), ma = chuoi(fd, "ma", 40);
  const canCu = chuoi(fd, "can_cu", 500), ghiChu = chuoi(fd, "ghi_chu", 500);
  if (!nhanVienId) return { loi: "Chọn nhân viên." };
  if (!NGAY.test(ngay)) return { loi: "Chọn ngày vi phạm." };
  if (ngay < NGAY_HIEU_LUC_VI_PHAM) return { loi: "Quy chế khen thưởng và xử lý vi phạm áp dụng từ 01/12/2026." };
  const muc = (await layDanhMucViPham()).find((m) => m.ma === ma && m.hoat_dong);
  if (!muc) return { loi: "Chọn lỗi vi phạm." };
  if (canCu.length < 3) return { loi: "Ghi căn cứ (biên bản, người xác nhận, ảnh/chấm công…). Quy chế yêu cầu mọi vi phạm phải có căn cứ." };
  const soTienNhap = String(fd.get("so_tien") ?? "").replace(/\D/g, "");
  const soTien = soTienNhap ? Number(soTienNhap) : muc.muc_tien;
  if (!(soTien >= 0 && soTien <= 10_000_000)) return { loi: "Số tiền không hợp lệ." };
  const { data, error } = await dbHr().from("vi_pham").insert({
    nhan_vien_id: nhanVienId, ngay, ma, so_tien: soTien, nguon: "thu_cong", trang_thai: "da_xac_nhan", can_cu: canCu, ghi_chu: ghiChu || null, tao_boi: nd.id, xu_ly_boi: nd.id, xu_ly_luc: new Date().toISOString(),
  }).select("id").single();
  if (error) return { loi: "Chưa lưu được. Thử lại sau." };
  await ghiLichSuNhanSu({ nhanVienId, doiTuong: "Giảm thưởng vi phạm", doiTuongId: (data as { id: string }).id, hanhDong: "Thêm", moTa: `${ngay.split("-").reverse().join("/")}: ${muc.ten} — ${dong(soTien)} đ (trừ vào Lương KPI). Căn cứ: ${canCu}`, nguoi: { id: nd.id, hoTen: nd.hoTen } });
  lamMoi();
  return { ok: true };
}

/** Xác nhận / huỷ / đưa về chờ một lỗi; có thể sửa số tiền khi xác nhận. */
export async function xuLyViPham(fd: FormData): Promise<KetQuaViPham> {
  const nd = await quanTri();
  if (!nd) return { loi: "Chỉ Quản trị và Kỹ thuật mới xử lý được vi phạm." };
  const id = chuoi(fd, "id", 40), hanhDong = chuoi(fd, "hanh_dong", 20), lyDo = chuoi(fd, "ly_do", 300);
  const moi = hanhDong === "xac_nhan" ? "da_xac_nhan" : hanhDong === "huy" ? "huy" : hanhDong === "cho" ? "cho_xac_nhan" : null;
  if (!id || !moi) return { loi: "Thao tác không hợp lệ." };
  if (moi === "huy" && lyDo.length < 3) return { loi: "Ghi lý do huỷ (vd: đã có đơn, lỗi máy chấm công)." };
  const db = dbHr();
  const { data: cu } = await db.from("vi_pham").select("*").eq("id", id).maybeSingle();
  if (!cu) return { loi: "Không tìm thấy vi phạm." };
  const c = cu as { nhan_vien_id: string; ngay: string; ma: string; so_tien: number; trang_thai: string; ghi_chu: string | null };
  const soTienNhap = String(fd.get("so_tien") ?? "").replace(/\D/g, "");
  const soTien = soTienNhap ? Number(soTienNhap) : Number(c.so_tien);
  if (!(soTien >= 0 && soTien <= 10_000_000)) return { loi: "Số tiền không hợp lệ." };
  const ghiChu = moi === "huy" ? [c.ghi_chu, `Huỷ: ${lyDo}`].filter(Boolean).join(" ") : c.ghi_chu;
  const { error } = await db.from("vi_pham").update({ trang_thai: moi, so_tien: soTien, ghi_chu: ghiChu, xu_ly_boi: nd.id, xu_ly_luc: new Date().toISOString() }).eq("id", id);
  if (error) return { loi: "Chưa lưu được. Thử lại sau." };
  await ghiLichSuNhanSu({
    nhanVienId: c.nhan_vien_id, doiTuong: "Giảm thưởng vi phạm", doiTuongId: id, hanhDong: "Sửa",
    moTa: `${c.ngay.split("-").reverse().join("/")}: ${TRANG_THAI[c.trang_thai]} → ${TRANG_THAI[moi]}${soTien !== Number(c.so_tien) ? `, ${dong(Number(c.so_tien))} → ${dong(soTien)} đ` : ""}${lyDo ? `. Lý do: ${lyDo}` : ""}`,
    truoc: { trang_thai: c.trang_thai, so_tien: Number(c.so_tien) }, sau: { trang_thai: moi, so_tien: soTien }, nguoi: { id: nd.id, hoTen: nd.hoTen },
  });
  lamMoi();
  return { ok: true };
}

/** Quét lại chấm công của tháng để đề xuất lỗi đi muộn / về sớm / quên chấm công. */
export async function quetLaiViPham(fd: FormData): Promise<KetQuaViPham> {
  if (!(await quanTri())) return { loi: "Chỉ Quản trị và Kỹ thuật mới quét được." };
  const nam = Number(fd.get("nam")), thang = Number(fd.get("thang"));
  if (!(nam >= 2024 && thang >= 1 && thang <= 12)) return { loi: "Thiếu tháng/năm." };
  try {
    const kq = await quetViPhamTuChamCong(nam, thang);
    lamMoi();
    return { ok: true, thongBao: `Đã quét: thêm ${kq.them} đề xuất${kq.go ? `, gỡ ${kq.go} đề xuất không còn đúng` : ""}.` };
  } catch {
    return { loi: "Chưa quét được. Thử lại sau." };
  }
}

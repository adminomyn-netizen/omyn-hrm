export const dynamic = "force-dynamic";

import { yeuCauVaiTro } from "@/lib/auth";
import { docTatCa } from "@/lib/hr-db";
import { ngayKyHdld, type TrangThaiBao } from "@/lib/theo-doi-nhan-su";
import { BangTheoDoiNhanSu, type DongTheoDoi } from "@/components/theo-doi-nhan-su/BangTheoDoiNhanSu";

type Nv = { id: string; ho_ten: string; chuc_danh: string | null; ngay_vao_lam: string | null; trang_thai: string | null; khoi: { ten: string } | null };
type Hd = { nhan_vien_id: string; loai: string; tu_ngay: string | null; trang_thai: string | null };
type Bh = { nhan_vien_id: string; dong_tu_thang: string | null; luong_dong_bh: number | string | null; trang_thai_bao: TrangThaiBao; ghi_chu: string | null };

/** Theo dõi nhân sự & BHXH (thay bảng tính "Theo dõi nhân sự 2026" của Nhân sự). Họ tên, khối, chức vụ, ngày vào, trạng thái, ngày ký HĐLĐ đọc thẳng từ hồ sơ;
 * chỉ 4 cột BHXH lưu riêng ở bhxh_nhan_vien. Có lương đóng bảo hiểm nên chỉ Quản trị/Kỹ thuật. */
export default async function TrangTheoDoiNhanSu() {
  await yeuCauVaiTro(["admin", "ky_thuat"]);
  const [nv, hd, bh] = await Promise.all([
    docTatCa<Nv>("nhan_vien", "id, ho_ten, chuc_danh, ngay_vao_lam, trang_thai, khoi(ten)"),
    docTatCa<Hd>("hop_dong_lao_dong", "id, nhan_vien_id, loai, tu_ngay, trang_thai", (q) => q.not("nhan_vien_id", "is", null)),
    docTatCa<Bh>("bhxh_nhan_vien", "id, nhan_vien_id, dong_tu_thang, luong_dong_bh, trang_thai_bao, ghi_chu"),
  ]);
  const hdTheoNguoi = new Map<string, Hd[]>();
  for (const h of hd) hdTheoNguoi.set(h.nhan_vien_id, [...(hdTheoNguoi.get(h.nhan_vien_id) ?? []), h]);
  const bhTheoNguoi = new Map(bh.map((b) => [b.nhan_vien_id, b]));
  const dong: DongTheoDoi[] = nv.map((n) => {
    const b = bhTheoNguoi.get(n.id);
    return {
      id: n.id,
      hoTen: n.ho_ten,
      khoi: n.khoi?.ten ?? null,
      chucVu: n.chuc_danh,
      ngayVao: n.ngay_vao_lam,
      trangThai: n.trang_thai,
      ngayKyHdld: ngayKyHdld(hdTheoNguoi.get(n.id) ?? []),
      bhxh: b ? { dongTuThang: b.dong_tu_thang, luongDongBh: b.luong_dong_bh == null ? null : Number(b.luong_dong_bh), trangThaiBao: b.trang_thai_bao, ghiChu: b.ghi_chu } : null,
    };
  });
  return <BangTheoDoiNhanSu dong={dong} />;
}

export const dynamic = "force-dynamic";

import { yeuCauVaiTro } from "@/lib/auth";
import { dbHr } from "@/lib/hr-db";
import { thangHienTaiHCM } from "@/lib/data";
import { layDanhMucViPham, layViPhamThang, quetViPhamTuChamCong } from "@/lib/vi-pham";
import { GiamThuongViPham } from "@/components/vi-pham/GiamThuongViPham";

/** Giảm thưởng theo lỗi vi phạm (Quy chế khen thưởng và xử lý vi phạm Omyn, từ 01/12/2026). Chỉ Quản trị/Kỹ thuật. */
export default async function TrangViPham({ searchParams }: { searchParams: Promise<{ nam?: string; thang?: string }> }) {
  await yeuCauVaiTro(["admin", "ky_thuat"]);
  const macDinh = thangHienTaiHCM();
  const { nam: n, thang: t } = await searchParams;
  const nam = Number(n) >= 2024 && Number(n) <= 2100 ? Number(n) : macDinh.nam;
  const thang = Number(t) >= 1 && Number(t) <= 12 ? Number(t) : macDinh.thang;
  // Mỗi lần mở trang thì quét chấm công để có đề xuất mới nhất (chỉ thêm đề xuất chờ xác nhận, không tự tính vào lương).
  try {
    await quetViPhamTuChamCong(nam, thang);
  } catch {
    /* quét lỗi vẫn hiện danh sách cũ */
  }
  const [ds, danhMuc, nv] = await Promise.all([
    layViPhamThang(nam, thang),
    layDanhMucViPham(),
    dbHr().from("nhan_vien").select("id, ho_ten").neq("trang_thai", "Đã nghỉ").order("ho_ten"),
  ]);
  return <GiamThuongViPham nam={nam} thang={thang} hienTai={macDinh} ds={ds} danhMuc={danhMuc} nhanVien={(nv.data ?? []) as { id: string; ho_ten: string }[]} />;
}

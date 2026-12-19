export const dynamic = "force-dynamic";

import Link from "next/link";
import { notFound } from "next/navigation";
import { HanhTrinhNhanSu } from "@/components/nhan-su/HanhTrinhNhanSu";
import { HopDongTaiSan } from "@/components/nhan-su/HopDongTaiSan";
import { HoSoNhanVien } from "@/components/nhan-su/HoSoNhanVien";
import { PhieuKpiNhanSu } from "@/components/nhan-su/PhieuKpiNhanSu";
import { TieuDeTrang } from "@/components/ui/TieuDeTrang";
import { yeuCauVaiTro } from "@/lib/auth";
import { layHoSoDayDu } from "@/lib/data-ho-so";
import { NghiViecCuaNhanSu } from "@/components/nghi-viec/NghiViecCuaNhanSu";

/** Hồ sơ đầy đủ của một nhân viên (Quản trị/Kỹ thuật): hành trình nhân sự (CV → phỏng vấn → offer → thử việc → hợp đồng → KPI), sơ yếu lý lịch, người thân, giấy tờ scan. */
export default async function TrangHoSo({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await yeuCauVaiTro(["admin", "ky_thuat"]);
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const du = await layHoSoDayDu(id);
  if (!du) notFound();
  return (
    <>
      <TieuDeTrang tieuDe={du.nhanVien.ho_ten} phu={<Link href="/nhan-su" className="text-nhan-dam hover:underline">← Về danh sách hồ sơ nhân sự</Link>} />
      <HanhTrinhNhanSu nhanVienId={du.nhanVien.id} quanTri />
      <HoSoNhanVien du={du} quanTri />
      <HopDongTaiSan nhanVienId={du.nhanVien.id} hoSo={du.hoSo as Record<string, unknown> | null} dangLam={du.nhanVien.trang_thai !== "Đã nghỉ"} />
      <PhieuKpiNhanSu nhanVienId={du.nhanVien.id} />
      <NghiViecCuaNhanSu nhanVienId={du.nhanVien.id} />
    </>
  );
}

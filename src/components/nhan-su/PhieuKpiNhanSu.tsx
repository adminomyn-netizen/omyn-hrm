import Link from "next/link";
import { MucTrang } from "@/components/ui/MucTrang";
import { NhanTrangThai } from "@/components/ui/NhanTrangThai";
import { NHAN_TRANG_THAI_PHIEU } from "@/lib/kpi-phieu";
import { docPhieuCuaNguoi } from "@/lib/kpi-phieu-data";

const SO = (n: number) => n.toLocaleString("vi-VN");

/** Trên hồ sơ nhân sự (trang chỉ Quản trị/Kỹ thuật vào được): các Phiếu chấm KPI tháng của người này. Không có phiếu nào thì không hiện. */
export async function PhieuKpiNhanSu({ nhanVienId }: { nhanVienId: string }) {
  const ds = await docPhieuCuaNguoi(nhanVienId);
  if (ds.length === 0) return null;
  return (
    <div className="mt-6">
      <MucTrang tieuDe="Phiếu KPI tháng" phai={<Link href="/kpi/phieu" className="font-medium text-nhan-dam underline-offset-4 hover:underline">Phiếu chấm KPI</Link>}>
        <ul className="divide-y divide-vien">
          {ds.map((p) => (
            <li key={p.id}>
              <Link href={`/kpi/phieu/${p.thang}/${nhanVienId}`} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2.5 text-[14px] hover:bg-giay-tram">
                <span className="font-medium text-muc">Tháng {Number(p.thang.slice(5))}/{p.thang.slice(0, 4)}</span>
                <span className="flex flex-wrap items-center gap-3 text-muc-2">
                  <NhanTrangThai kieu={p.trangThai === "da_chot" ? "tot" : "cho"}>{NHAN_TRANG_THAI_PHIEU[p.trangThai]}</NhanTrangThai>
                  <span className="tabular-nums">Hưởng {p.tyLeHuong == null ? "–" : `${SO(p.tyLeHuong)}%`}</span>
                  <span className="tabular-nums">KPI thực nhận {p.kpiThucNhan == null ? "–" : `${SO(p.kpiThucNhan)} đ`}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </MucTrang>
    </div>
  );
}

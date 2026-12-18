export const dynamic = "force-dynamic";

import Link from "next/link";
import { TabHieuSuat } from "@/components/hieu-suat/TabHieuSuat";
import { NhanTrangThai } from "@/components/ui/NhanTrangThai";
import { TieuDeTrang } from "@/components/ui/TieuDeTrang";
import { coQuyenCongLuongCua, layNguoiDungDaDuyet } from "@/lib/auth";
import { coCheCuaNguoi, thangGanDay } from "@/lib/kpi";
import { docCoChe, homNayHcm, nguoiChamDuoc, taiNen } from "@/lib/kpi-data";
import { NHAN_TRANG_THAI_PHIEU } from "@/lib/kpi-phieu";
import { docPhieuCuaNhieuNguoi, type Phieu } from "@/lib/kpi-phieu-data";

const SO = (n: number) => n.toLocaleString("vi-VN");
const nhanThang = (t: string) => `${Number(t.slice(5))}/${t.slice(0, 4)}`;

function O({ p, href, xemTien }: { p: Phieu | undefined; href: string; xemTien: boolean }) {
  return (
    <Link href={href} className="block rounded-nho border border-vien bg-giay-sang px-3 py-2.5 hover:bg-giay-tram">
      <NhanTrangThai kieu={p?.trangThai === "da_chot" ? "tot" : p ? "cho" : "tram"}>{p ? NHAN_TRANG_THAI_PHIEU[p.trangThai] : "Chưa lập"}</NhanTrangThai>
      {p?.tyLeHuong != null && (
        <span className="mt-1 block text-[13px] tabular-nums text-muc-2">
          Hưởng {SO(p.tyLeHuong)}%{xemTien && p.kpiThucNhan != null ? ` · ${SO(p.kpiThucNhan)} đ` : ""}
        </span>
      )}
    </Link>
  );
}

/** Danh sách Phiếu chấm KPI tháng (cơ chế theo số việc, QĐ 0112/2026): phiếu của tôi theo tháng; người chấm thấy những người mình chấm được. */
export default async function TrangDsPhieuKpi() {
  const nd = await layNguoiDungDaDuyet();
  const [nen, coChe] = await Promise.all([taiNen(), docCoChe()]);
  const homNay = homNayHcm();
  const thangDs = thangGanDay(homNay);
  const toi = nen.nguoi.find((n) => n.id === nen.toi.nhanVienId);
  const coCheToi = toi ? coCheCuaNguoi(coChe, toi) : undefined;
  const cuaToi = coCheToi?.cachTinh === "so_viec" ? toi : undefined;
  const cham = nguoiChamDuoc(nen).filter((n) => n.id !== nen.toi.nhanVienId && coCheCuaNguoi(coChe, n)?.cachTinh === "so_viec");
  const phieu = await docPhieuCuaNhieuNguoi([...(cuaToi ? [cuaToi.id] : []), ...cham.map((n) => n.id)]);
  const xemTienNguoiKhac = await coQuyenCongLuongCua(nd);
  const tim = (nvId: string, thang: string) => phieu.find((p) => p.nhanVienId === nvId && p.thang === thang);
  const phieuCuCuaToi = cuaToi ? phieu.filter((p) => p.nhanVienId === cuaToi.id && !thangDs.some((t) => t.ma === p.thang)) : [];

  return (
    <>
      <TabHieuSuat dang="kpi" />
      <TieuDeTrang
        tieuDe="Phiếu chấm KPI tháng"
        phu={<><Link href="/kpi/thang" className="text-nhan-dam hover:underline">← KPI theo vị trí (tháng)</Link><span className="mx-2 text-vien-dam">·</span>Ngày 01 tự kê và nộp phiếu tháng trước · 01–02 chấm · 03 chốt · trả cùng kỳ lương</>}
      />

      {!cuaToi && cham.length === 0 && (
        <p className="rounded-nho border border-vien bg-giay-sang p-4 text-[14px] text-muc-2">Vị trí của bạn chưa áp dụng phiếu chấm KPI theo số việc. Xem điểm KPI ở <Link href="/kpi/thang" className="text-nhan-dam underline-offset-4 hover:underline">KPI theo vị trí (tháng)</Link>.</p>
      )}

      <div className="space-y-10">
        {cuaToi && (
          <section aria-label="Phiếu của tôi" className="space-y-3">
            <h2 className="chu-tieu-de text-[22px] text-muc">Phiếu của tôi</h2>
            <ul className="grid gap-3 sm:grid-cols-3">
              {thangDs.map((t) => (
                <li key={t.ma}>
                  <p className="mb-1.5 text-[13px] font-medium text-muc-2">{t.nhan} · {nhanThang(t.ma)}</p>
                  <O p={tim(cuaToi.id, t.ma)} href={`/kpi/phieu/${t.ma}/${cuaToi.id}`} xemTien />
                </li>
              ))}
            </ul>
            {phieuCuCuaToi.length > 0 && (
              <ul className="divide-y divide-vien rounded-nho border border-vien bg-giay-sang text-[14px]">
                {phieuCuCuaToi.map((p) => (
                  <li key={p.id}><Link href={`/kpi/phieu/${p.thang}/${p.nhanVienId}`} className="flex flex-wrap justify-between gap-2 px-3 py-2.5 hover:bg-giay-tram">
                    <span className="text-muc">Tháng {nhanThang(p.thang)}</span>
                    <span className="text-muc-2">{NHAN_TRANG_THAI_PHIEU[p.trangThai]}{p.tyLeHuong != null ? ` · hưởng ${SO(p.tyLeHuong)}%` : ""}{p.kpiThucNhan != null ? ` · ${SO(p.kpiThucNhan)} đ` : ""}</span>
                  </Link></li>
                ))}
              </ul>
            )}
          </section>
        )}

        {cham.length > 0 && (
          <section aria-label="Phiếu cần chấm" className="space-y-3">
            <h2 className="chu-tieu-de text-[22px] text-muc">Phiếu cần chấm</h2>
            <ul className="space-y-4">
              {cham.map((n) => (
                <li key={n.id} className="the-noi rounded-nho border border-vien bg-giay-sang p-4">
                  <p className="text-[15px] font-semibold text-muc">{n.hoTen}<span className="ml-2 text-[13px] font-normal text-muc-3">{n.chucDanh ?? ""}</span></p>
                  <div className="mt-3 grid gap-3 sm:grid-cols-3">
                    {thangDs.map((t) => (
                      <div key={t.ma}>
                        <p className="mb-1.5 text-[13px] font-medium text-muc-2">{t.nhan} · {nhanThang(t.ma)}</p>
                        <O p={tim(n.id, t.ma)} href={`/kpi/phieu/${t.ma}/${n.id}`} xemTien={xemTienNguoiKhac} />
                      </div>
                    ))}
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </>
  );
}

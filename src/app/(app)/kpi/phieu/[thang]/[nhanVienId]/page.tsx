export const dynamic = "force-dynamic";

import Link from "next/link";
import { PhieuKpiThang } from "@/components/kpi/PhieuKpiThang";
import { TabHieuSuat } from "@/components/hieu-suat/TabHieuSuat";
import { NhanTrangThai } from "@/components/ui/NhanTrangThai";
import { TieuDeTrang } from "@/components/ui/TieuDeTrang";
import { NUT_PHU } from "@/components/ui/dinh-dang";
import { NHAN_TRANG_THAI_PHIEU } from "@/lib/kpi-phieu";
import { taiPhieuXem } from "../../tai-phieu";

const SO = (n: number) => n.toLocaleString("vi-VN");
const luc = (s: string | null) => (s ? new Date(s).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) : null);

/** Phiếu chấm KPI tháng (Phụ lục QĐ 0112/2026/QĐ-OMYN): người lao động tự kê và nộp ngày 01; người chấm đối chiếu, chấm ngày 01–02; hai bên chốt ngày 03. */
export default async function TrangPhieuKpi({ params }: { params: Promise<{ thang: string; nhanVienId: string }> }) {
  const { thang, nhanVienId } = await params;
  const x = await taiPhieuXem(thang, nhanVienId);
  const { q, coChe, phieu, trangThai } = x;
  const nhanThang = `${Number(thang.slice(5))}/${thang.slice(0, 4)}`;
  const tt = trangThai ? NHAN_TRANG_THAI_PHIEU[trangThai] : "Chưa lập";

  return (
    <>
      <TabHieuSuat dang="kpi" />
      <TieuDeTrang
        tieuDe="Phiếu chấm KPI tháng"
        phu={<><Link href="/kpi/phieu" className="text-nhan-dam hover:underline">← Phiếu chấm KPI</Link><span className="mx-2 text-vien-dam">·</span>{q.nguoi!.hoTen} · tháng {nhanThang}</>}
      >
        {phieu && <Link href={`/kpi/phieu/${thang}/${nhanVienId}/in`} className={NUT_PHU}>In phiếu</Link>}
      </TieuDeTrang>

      {!coChe || coChe.cachTinh !== "so_viec" ? (
        <p className="rounded-nho border border-vien bg-giay-sang p-4 text-[14px] text-muc-2">
          {coChe ? <>Cơ chế KPI của người này chấm theo % hoàn thành, không dùng phiếu số việc. Chấm ở <Link href="/kpi/thang" className="text-nhan-dam underline-offset-4 hover:underline">KPI theo vị trí (tháng)</Link>.</> : "Người này chưa có cơ chế KPI."}
        </p>
      ) : (
        <div className="space-y-6">
          <section aria-label="Thông tin phiếu" className="grid gap-x-8 gap-y-2 rounded-nho border border-vien bg-giay-sang p-4 text-[14px] text-muc-2 sm:grid-cols-2">
            <p>Họ và tên: <strong className="text-muc">{q.nguoi!.hoTen}</strong></p>
            <p>Vị trí: <strong className="text-muc">{q.nguoi!.chucDanh || coChe.ten}</strong></p>
            <p>Kỳ đánh giá: <strong className="text-muc">Tháng {nhanThang}</strong></p>
            <p>Lương thỏa thuận: <strong className="text-muc">{q.xemTien ? (x.luong == null ? "chưa có thỏa thuận lương" : `${SO(x.luong)} đồng`) : "ẩn"}</strong></p>
            <p className="flex flex-wrap items-center gap-2 sm:col-span-2">
              Trạng thái: <NhanTrangThai kieu={trangThai === "da_chot" ? "tot" : trangThai ? "cho" : "tram"}>{tt}</NhanTrangThai>
              <span className="text-[13px] text-muc-3">
                {[phieu?.nopLuc && `nộp ${luc(phieu.nopLuc)}`, phieu?.chamLuc && `chấm ${luc(phieu.chamLuc)}`, phieu?.chotLuc && `chốt ${luc(phieu.chotLuc)}`].filter(Boolean).join(" · ")}
              </span>
            </p>
          </section>

          {x.lechKpiNen != null && (
            <p className="rounded-nho bg-canh-bao-nen px-3 py-2.5 text-[14px] text-canh-bao">
              Thỏa thuận lương đang để KPI {SO(x.lechKpiNen)}%, cơ chế quy định {SO(x.quyPt)}%. Phiếu lương tính KPI nền theo thỏa thuận lương nên sẽ lệch phiếu này; sửa ở Lương → Thỏa thuận lương nếu cần.
            </p>
          )}
          {x.cheDo === "nv" && <p className="text-[14px] text-muc-2">Kê số việc phải làm và số việc đạt của từng chỉ tiêu trong tháng {nhanThang}, ghi minh chứng, rồi bấm Nộp phiếu. Đã nộp vẫn sửa được cho tới khi người chấm lưu kết quả.</p>}
          {x.cheDo === "cham" && <p className="text-[14px] text-muc-2">Số tự kê của người lao động đã điền sẵn: đối chiếu minh chứng, sửa số việc đạt nếu cần, xác nhận chỉ tiêu không phát sinh, ghi ngày công.{x.goiYNgayTuLuong ? " Ngày công lấy sẵn từ dòng lương tháng này (công hưởng trừ công thử việc)." : ""} Lưu kết quả, hai bên thống nhất rồi Chốt.</p>}
          {x.cheDo === "xem" && q.chamDuoc && trangThai === "nhap" && <p className="text-[14px] text-muc-2">Người lao động chưa nộp phiếu tháng này.</p>}
          {x.cheDo === "xem" && !phieu && q.laChinhMinh && !x.suaDuoc && <p className="text-[14px] text-muc-2">Tháng này đã quá hạn kê phiếu (chỉ kê cho tháng này và 2 tháng trước).</p>}
          {x.cheDo === "xem" && !phieu && !q.laChinhMinh && <p className="text-[14px] text-muc-2">Người lao động chưa lập phiếu tháng này.</p>}

          {(phieu || x.cheDo !== "xem") && (
            <PhieuKpiThang
              key={`${thang}-${nhanVienId}-${trangThai ?? "moi"}`}
              cheDo={x.cheDo} nhanVienId={nhanVienId} thang={thang} trangThai={trangThai} dong={x.dong}
              luong={q.xemTien ? x.luong : null} quyPt={x.quyPt} nguong={x.nguong} ngayThucTe={x.ngayThucTe} ngayChuan={x.ngayChuan}
              ghiChuNv={phieu?.ghiChuNv ?? ""} ghiChuNguoiCham={phieu?.ghiChuNguoiCham ?? ""} moLaiDuoc={q.moLaiDuoc && q.chamDuoc && x.suaDuoc}
            />
          )}

          <details className="the-noi rounded-nho border border-vien bg-giay-sang p-4">
            <summary className="cursor-pointer text-[14px] font-medium text-nhan-dam">Nguyên tắc và quy trình đánh giá</summary>
            <div className="mt-3 space-y-4 text-[14px] text-muc-2">
              {coChe.nguyenTac && <p className="whitespace-pre-line">{coChe.nguyenTac}</p>}
              {coChe.quyTrinh && <p className="whitespace-pre-line">{coChe.quyTrinh}</p>}
            </div>
          </details>
        </div>
      )}
    </>
  );
}

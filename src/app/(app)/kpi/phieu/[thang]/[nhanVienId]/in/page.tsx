export const dynamic = "force-dynamic";

import Link from "next/link";
import { notFound } from "next/navigation";
import { NutIn } from "@/components/luong/NutIn";
import { tinhPhieu } from "@/lib/kpi-phieu";
import { CONG_TY } from "@/lib/mau-hop-dong-omyn";
import { taiPhieuXem } from "../../../tai-phieu";

const SO = (n: number) => n.toLocaleString("vi-VN");
const CHAM = "……………";

/** Bản in Phiếu chấm KPI tháng đúng mẫu Phụ lục QĐ 0112/2026/QĐ-OMYN, có chỗ ký NGƯỜI LAO ĐỘNG / PHÓ TỔNG GIÁM ĐỐC. */
export default async function TrangInPhieuKpi({ params }: { params: Promise<{ thang: string; nhanVienId: string }> }) {
  const { thang, nhanVienId } = await params;
  const x = await taiPhieuXem(thang, nhanVienId);
  const { q, coChe, phieu } = x;
  if (!phieu || !coChe || coChe.cachTinh !== "so_viec") notFound();
  const soChinh = phieu.trangThai === "da_cham" || phieu.trangThai === "da_chot";
  // Bảng và tỷ lệ lấy cùng một bộ số: đã chấm/chốt = số chính thức, chưa chấm = số tự kê.
  const kq = tinhPhieu(x.dong.map((d) => soChinh
    ? { tyTrong: d.tyTrong, phaiLam: d.phaiLam, dat: d.dat, khongPhatSinh: d.khongPhatSinh }
    : { tyTrong: d.tyTrong, phaiLam: d.tuPhaiLam, dat: d.tuDat, khongPhatSinh: d.tuKhongPhatSinh }), { luong: x.luong, quyPt: x.quyPt, nguong: x.nguong, thucTe: x.ngayThucTe, chuan: x.ngayChuan });
  const coTien = q.xemTien && x.luong != null;
  const duThang = x.ngayThucTe != null && x.ngayChuan != null && x.ngayThucTe < x.ngayChuan;

  return (
    <div className="mx-auto max-w-[780px]">
      <div className="khong-in mb-4 flex flex-wrap items-center justify-between gap-2">
        <Link href={`/kpi/phieu/${thang}/${nhanVienId}`} className="text-[14px] text-nhan-dam hover:underline">← Về phiếu</Link>
        <NutIn />
      </div>
      {phieu.trangThai !== "da_chot" && <p className="khong-in mb-4 rounded-nho bg-canh-bao-nen px-3 py-2.5 text-[13px] text-canh-bao">Phiếu chưa chốt: số trên bản in là số {soChinh ? "người chấm đang chấm" : "người lao động tự kê"}.</p>}
      <article className="the-noi p-8 text-[15px] leading-relaxed text-muc">
        <p className="text-[13px] font-semibold">{CONG_TY}</p>
        <div className="mt-4 text-center">
          <p className="text-[13px] font-semibold">PHỤ LỤC</p>
          <h1 className="chu-tieu-de mt-1 text-[20px] font-semibold">PHIẾU CHẤM KPI THÁNG</h1>
          <p className="mt-0.5 text-[13px] italic">(Kèm theo Quyết định số 0112/2026/QĐ-OMYN)</p>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-x-6 gap-y-1">
          <p>Họ và tên: <strong>{q.nguoi!.hoTen}</strong></p>
          <p>Vị trí: {q.nguoi!.chucDanh || coChe.ten}</p>
          <p>Kỳ đánh giá: Tháng {thang.slice(5)}/{thang.slice(0, 4)}</p>
          <p>Lương thỏa thuận: {coTien ? `${SO(x.luong!)} đồng` : CHAM}</p>
        </div>
        <table className="mt-4 w-full border-collapse text-[14px]">
          <thead>
            <tr className="text-center">
              {["STT", "Chỉ tiêu", "Tỷ trọng", "Việc phải làm", "Việc đạt", "Tỷ lệ đạt"].map((h) => <th key={h} className="border border-muc-3 px-2 py-1.5 font-semibold">{h}</th>)}
            </tr>
          </thead>
          <tbody>
            {x.dong.map((d, i) => {
              const kps = soChinh ? d.khongPhatSinh : d.tuKhongPhatSinh;
              const phai = soChinh ? d.phaiLam : d.tuPhaiLam, dat = soChinh ? d.dat : d.tuDat;
              const t = kq.dong[i]?.tyLeDat;
              return (
                <tr key={d.nhomId}>
                  <td className="border border-muc-3 px-2 py-1.5 text-center align-top">{i + 1}</td>
                  <td className="border border-muc-3 px-2 py-1.5 align-top">{d.ten}{kps && <span className="italic"> (không phát sinh)</span>}</td>
                  <td className="border border-muc-3 px-2 py-1.5 text-center align-top">{SO(d.tyTrong)}%</td>
                  <td className="border border-muc-3 px-2 py-1.5 text-center align-top">{kps ? 0 : phai ?? ""}</td>
                  <td className="border border-muc-3 px-2 py-1.5 text-center align-top">{kps ? 0 : dat ?? ""}</td>
                  <td className="border border-muc-3 px-2 py-1.5 text-center align-top">{t == null ? "" : `${SO(t)}%`}</td>
                </tr>
              );
            })}
            <tr className="font-semibold">
              <td className="border border-muc-3 px-2 py-1.5" />
              <td className="border border-muc-3 px-2 py-1.5">Tổng cộng</td>
              <td className="border border-muc-3 px-2 py-1.5 text-center">{SO(x.dong.reduce((a, d) => a + d.tyTrong, 0))}%</td>
              <td className="border border-muc-3 px-2 py-1.5" />
              <td className="border border-muc-3 px-2 py-1.5" />
              <td className="border border-muc-3 px-2 py-1.5 text-center">{SO(kq.tong)}%</td>
            </tr>
          </tbody>
        </table>
        <div className="mt-4 space-y-1">
          <p>Tổng tỷ lệ đạt (tỷ lệ hưởng): <strong>{SO(kq.tyLeHuong)}%</strong></p>
          <p>Số ngày làm việc thực tế: {duThang ? SO(x.ngayThucTe!) : CHAM} / Số ngày làm việc tiêu chuẩn: {duThang ? SO(x.ngayChuan!) : CHAM} <span className="italic">(chỉ ghi khi làm không đủ tháng)</span></p>
          <p>
            KPI thực nhận = Lương thỏa thuận × {SO(x.quyPt)}% × (Ngày thực tế ÷ Ngày tiêu chuẩn) × Tỷ lệ hưởng ={" "}
            {coTien && kq.du ? <strong>{SO(kq.kpiThucNhan ?? 0)} đồng</strong> : `${CHAM} đồng`}
          </p>
        </div>
        {phieu.dong.some((d) => d.minhChung) && (
          <div className="mt-4 text-[13px]">
            <p className="font-semibold">Minh chứng người lao động kê:</p>
            {x.dong.filter((d) => d.minhChung).map((d) => <p key={d.nhomId} className="mt-0.5">– {d.ten}: {d.minhChung}</p>)}
          </div>
        )}
        <div className="mt-8 grid grid-cols-2 gap-6 text-center">
          <div><div className="font-semibold">NGƯỜI LAO ĐỘNG</div><div className="italic">(Ký, ghi rõ họ tên)</div><div className="mt-20 font-semibold">{q.nguoi!.hoTen}</div></div>
          <div><div className="font-semibold">PHÓ TỔNG GIÁM ĐỐC</div><div className="italic">(Ký, ghi rõ họ tên)</div></div>
        </div>
      </article>
    </div>
  );
}

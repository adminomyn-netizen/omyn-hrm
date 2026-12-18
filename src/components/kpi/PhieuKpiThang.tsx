"use client";

import { useRef, useState, useTransition } from "react";
import { chamPhieu, luuPhieuNguoiLaoDong, moLaiPhieu } from "@/app/(app)/kpi/phieu/actions";
import { NHAN_O, NUT_CHINH, NUT_PHU, O_NHAP, O_NHIEU_DONG } from "@/components/ui/dinh-dang";
import { tinhPhieu } from "@/lib/kpi-phieu";

export type DongPhieuForm = {
  nhomId: string; ten: string; tieuChi: string; tyTrong: number;
  tuPhaiLam: number | null; tuDat: number | null; tuKhongPhatSinh: boolean; minhChung: string;
  phaiLam: number | null; dat: number | null; khongPhatSinh: boolean;
};

type Props = {
  cheDo: "nv" | "cham" | "xem";
  nhanVienId: string;
  thang: string;
  trangThai: "nhap" | "da_nop" | "da_cham" | "da_chot" | null;
  dong: DongPhieuForm[];
  /** null = người xem không được thấy lương (chỉ tính tỷ lệ). */
  luong: number | null;
  quyPt: number;
  nguong: number;
  ngayThucTe: number | null;
  ngayChuan: number | null;
  ghiChuNv: string;
  ghiChuNguoiCham: string;
  moLaiDuoc: boolean;
};

const SO = (n: number) => n.toLocaleString("vi-VN");
const chuoiSo = (n: number | null | undefined) => (n == null ? "" : String(n));
const soO = (s: string) => { const t = s.trim(); return t === "" || !/^\d{1,4}$/.test(t) ? null : Number(t); };
const ngayO = (s: string) => { const t = s.trim().replace(",", "."); const n = Number(t); return t === "" || !Number.isFinite(n) ? null : n; };
const O_SO = `${O_NHAP} text-right tabular-nums`;

/** Phiếu chấm KPI tháng đúng mẫu Phụ lục QĐ 0112/2026: STT · Chỉ tiêu · Tỷ trọng · Việc phải làm · Việc đạt · Tỷ lệ đạt.
 * Người lao động kê số việc + minh chứng rồi nộp; người chấm đối chiếu (số tự kê điền sẵn), xác nhận "không phát sinh", ghi ngày công, lưu rồi chốt. Số tính lại ngay khi gõ. */
export function PhieuKpiThang(p: Props) {
  const [dang, bat] = useTransition();
  const formRef = useRef<HTMLFormElement>(null);
  const [tin, datTin] = useState<{ loi?: string; ok?: string } | null>(null);
  const nv = p.cheDo === "nv", cham = p.cheDo === "cham";
  const [o, datO] = useState(() => Object.fromEntries(p.dong.flatMap((d) => {
    const phai = cham ? (d.phaiLam ?? d.tuPhaiLam) : d.tuPhaiLam;
    const dat = cham ? (d.dat ?? d.tuDat) : d.tuDat;
    const kps = cham ? (d.phaiLam == null && d.dat == null && !d.khongPhatSinh ? d.tuKhongPhatSinh : d.khongPhatSinh) : d.tuKhongPhatSinh;
    return [[`phai|${d.nhomId}`, chuoiSo(phai)], [`dat|${d.nhomId}`, chuoiSo(dat)], [`kps|${d.nhomId}`, kps ? "1" : ""], [`mc|${d.nhomId}`, d.minhChung]];
  })) as Record<string, string>);
  const [ngay, datNgay] = useState({ thucTe: chuoiSo(p.ngayThucTe), chuan: chuoiSo(p.ngayChuan) });
  const doi = (k: string, v: string) => datO((x) => ({ ...x, [k]: v }));

  // Số dùng để tính: đang sửa thì theo ô; chỉ xem thì theo số chính thức (đã chấm) hoặc số tự kê.
  const soChinh = p.trangThai === "da_cham" || p.trangThai === "da_chot";
  const vao = p.dong.map((d) => nv || cham
    ? { tyTrong: d.tyTrong, phaiLam: o[`kps|${d.nhomId}`] ? 0 : soO(o[`phai|${d.nhomId}`]), dat: o[`kps|${d.nhomId}`] ? 0 : soO(o[`dat|${d.nhomId}`]), khongPhatSinh: !!o[`kps|${d.nhomId}`] }
    : soChinh ? { tyTrong: d.tyTrong, phaiLam: d.phaiLam, dat: d.dat, khongPhatSinh: d.khongPhatSinh }
    : { tyTrong: d.tyTrong, phaiLam: d.tuPhaiLam, dat: d.tuDat, khongPhatSinh: d.tuKhongPhatSinh });
  const thucTe = cham ? ngayO(ngay.thucTe) : p.ngayThucTe, chuan = cham ? ngayO(ngay.chuan) : p.ngayChuan;
  const kq = tinhPhieu(vao, { luong: p.luong, quyPt: p.quyPt, nguong: p.nguong, thucTe, chuan });
  const duNgay = thucTe != null && chuan != null && chuan > 0;

  // Nút type="button" + đọc FormData tay: không dùng formAction (React tự xoá ô ghi chú sau mỗi lần gửi, kể cả khi lỗi).
  const gui = (hanhDong: string, ham: (fd: FormData) => Promise<{ loi?: string; ok?: string }>, hoi?: string) => {
    if (!formRef.current || (hoi && !confirm(hoi))) return;
    const fd = new FormData(formRef.current);
    bat(async () => {
    fd.set("hanh_dong", hanhDong);
    const r = await ham(fd);
    datTin(r.loi ? { loi: r.loi } : { ok: r.ok });
    });
  };

  return (
    <form ref={formRef} className="space-y-6" onSubmit={(e) => e.preventDefault()}>
      <input type="hidden" name="nhan_vien_id" value={p.nhanVienId} />
      <input type="hidden" name="thang" value={p.thang} />

      <div className="the-noi overflow-hidden rounded-nho border border-vien bg-giay-sang">
        <div className="hidden grid-cols-[2.5rem_minmax(0,1fr)_5.5rem_8rem_8rem_6rem] gap-3 border-b border-vien px-4 py-3 text-[12.5px] font-medium uppercase tracking-wide text-muc-3 md:grid">
          <span>STT</span><span>Chỉ tiêu</span><span className="text-right">Tỷ trọng</span><span className="text-right">Việc phải làm</span><span className="text-right">Việc đạt</span><span className="text-right">Tỷ lệ đạt</span>
        </div>
        <ol className="divide-y divide-vien">
          {p.dong.map((d, i) => {
            const kps = !!o[`kps|${d.nhomId}`];
            const r = kq.dong[i];
            const tuKe = d.tuKhongPhatSinh ? "không phát sinh" : d.tuPhaiLam == null ? "chưa kê" : `${SO(d.tuDat ?? 0)}/${SO(d.tuPhaiLam)} việc đạt`;
            const hienPhai = nv || cham ? null : (soChinh ? d.phaiLam : d.tuPhaiLam);
            const hienDat = nv || cham ? null : (soChinh ? d.dat : d.tuDat);
            const hienKps = soChinh ? d.khongPhatSinh : d.tuKhongPhatSinh;
            return (
              <li key={d.nhomId} className="grid grid-cols-2 gap-3 px-4 py-4 md:grid-cols-[2.5rem_minmax(0,1fr)_5.5rem_8rem_8rem_6rem] md:items-start">
                <span className="hidden pt-2.5 text-[14px] text-muc-3 md:block">{i + 1}</span>
                <div className="col-span-2 min-w-0 md:col-span-1">
                  <p className="text-[15px] font-semibold text-muc"><span className="md:hidden">{i + 1}. </span>{d.ten}<span className="ml-2 text-[13px] font-normal text-muc-3 md:hidden">tỷ trọng {SO(d.tyTrong)}%</span></p>
                  {d.tieuChi && <p className="mt-1 whitespace-pre-line text-[13px] leading-relaxed text-muc-2">{d.tieuChi}</p>}
                  {cham && <p className="mt-1.5 text-[13px] text-muc-3">Tự kê: {tuKe}{d.minhChung ? ` · minh chứng: ${d.minhChung}` : ""}</p>}
                  {!nv && !cham && d.minhChung && <p className="mt-1.5 text-[13px] text-muc-3">Minh chứng: {d.minhChung}</p>}
                  {(nv || cham) && (
                    <label className="mt-2 inline-flex items-center gap-2 text-[13px] text-muc-2">
                      <input type="checkbox" name={`${nv ? "tu_kps" : "kps"}|${d.nhomId}`} value="1" checked={kps} onChange={(e) => doi(`kps|${d.nhomId}`, e.target.checked ? "1" : "")} className="h-4 w-4 accent-nhan" />
                      {nv ? "Tháng này không phát sinh việc" : "Xác nhận tháng không phát sinh việc (tính đủ tỷ trọng)"}
                    </label>
                  )}
                  {nv && (
                    <label className="mt-2 block">
                      <span className="sr-only">Minh chứng {d.ten}</span>
                      <textarea name={`minh_chung|${d.nhomId}`} value={o[`mc|${d.nhomId}`]} onChange={(e) => doi(`mc|${d.nhomId}`, e.target.value)} maxLength={2000} rows={2} placeholder="Minh chứng: tên việc, đường dẫn, ngày hoàn thành…" className={`${O_NHIEU_DONG} min-h-[64px] text-[14px]`} />
                    </label>
                  )}
                </div>
                <span className="hidden pt-2.5 text-right text-[14px] tabular-nums text-muc md:block">{SO(d.tyTrong)}%</span>
                {nv || cham ? (
                  <>
                    <label className="block"><span className={`${NHAN_O} md:sr-only`}>Việc phải làm</span>
                      <input name={`${nv ? "tu_phai_lam" : "phai_lam"}|${d.nhomId}`} value={kps ? "0" : o[`phai|${d.nhomId}`]} disabled={kps} onChange={(e) => doi(`phai|${d.nhomId}`, e.target.value)} inputMode="numeric" autoComplete="off" className={O_SO} />
                    </label>
                    <label className="block"><span className={`${NHAN_O} md:sr-only`}>Việc đạt</span>
                      <input name={`${nv ? "tu_dat" : "dat"}|${d.nhomId}`} value={kps ? "0" : o[`dat|${d.nhomId}`]} disabled={kps} onChange={(e) => doi(`dat|${d.nhomId}`, e.target.value)} inputMode="numeric" autoComplete="off" className={O_SO} />
                    </label>
                  </>
                ) : (
                  <>
                    <p className="text-[14px] tabular-nums text-muc md:pt-2.5 md:text-right"><span className="text-muc-3 md:hidden">Phải làm: </span>{hienKps ? "0" : hienPhai == null ? "–" : SO(hienPhai)}</p>
                    <p className="text-[14px] tabular-nums text-muc md:pt-2.5 md:text-right"><span className="text-muc-3 md:hidden">Đạt: </span>{hienKps ? "0" : hienDat == null ? "–" : SO(hienDat)}</p>
                  </>
                )}
                <p className="col-span-2 text-[14px] font-semibold tabular-nums text-muc md:col-span-1 md:pt-2.5 md:text-right">
                  <span className="font-normal text-muc-3 md:hidden">Tỷ lệ đạt: </span>{r.tyLeDat == null ? <span className="font-normal text-canh-bao">chưa đủ số</span> : `${SO(r.tyLeDat)}%`}
                </p>
              </li>
            );
          })}
        </ol>
        <div className="grid grid-cols-2 gap-3 border-t border-vien bg-giay-tram px-4 py-3 text-[15px] font-semibold text-muc md:grid-cols-[2.5rem_minmax(0,1fr)_5.5rem_8rem_8rem_6rem]">
          <span className="hidden md:block" /><span>Tổng cộng</span><span className="hidden text-right md:block">{SO(p.dong.reduce((a, d) => a + d.tyTrong, 0))}%</span><span className="hidden md:block" /><span className="hidden md:block" />
          <span className="text-right tabular-nums">{SO(kq.tong)}%</span>
        </div>
      </div>

      <section aria-label="Kết quả" className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2 rounded-nho border border-vien bg-giay-sang p-4 text-[14px] text-muc-2">
          <p>Tổng tỷ lệ đạt: <strong className="text-muc">{SO(kq.tong)}%</strong>{!kq.du && <span className="text-canh-bao"> · còn chỉ tiêu chưa đủ số</span>}</p>
          <p>Tỷ lệ hưởng: <strong className="text-muc">{SO(kq.tyLeHuong)}%</strong> <span className="text-muc-3">(tối đa 100%; dưới {SO(p.nguong)}% thì 0%)</span></p>
          {cham ? (
            <div className="grid grid-cols-2 gap-3 pt-1">
              <label className="block"><span className={NHAN_O}>Ngày làm việc thực tế</span><input name="ngay_thuc_te" value={ngay.thucTe} onChange={(e) => datNgay((x) => ({ ...x, thucTe: e.target.value }))} inputMode="decimal" autoComplete="off" className={O_SO} /></label>
              <label className="block"><span className={NHAN_O}>Ngày làm việc tiêu chuẩn</span><input name="ngay_chuan" value={ngay.chuan} onChange={(e) => datNgay((x) => ({ ...x, chuan: e.target.value }))} inputMode="decimal" autoComplete="off" className={O_SO} /></label>
              <p className="col-span-2 text-[12.5px] text-muc-3">Phép năm, nghỉ lễ và ngày nghỉ hưởng nguyên lương tính là ngày làm việc; ngày thử việc không tính.</p>
            </div>
          ) : (
            <p>Số ngày làm việc thực tế: <strong className="text-muc">{p.ngayThucTe == null ? "–" : SO(p.ngayThucTe)}</strong> / tiêu chuẩn: <strong className="text-muc">{p.ngayChuan == null ? "–" : SO(p.ngayChuan)}</strong></p>
          )}
        </div>
        <div className="space-y-2 rounded-nho border border-vien bg-giay-sang p-4 text-[14px] text-muc-2">
          {p.luong == null ? (
            <p>KPI thực nhận = Lương thỏa thuận × {SO(p.quyPt)}% × (Ngày thực tế ÷ Ngày tiêu chuẩn) × Tỷ lệ hưởng. Số tiền chỉ người lao động và người có quyền công lương xem được.</p>
          ) : (
            <>
              <p>Quỹ KPI: <strong className="text-muc">{SO(kq.quyKpi ?? 0)} đ</strong></p>
              <p className="tabular-nums">KPI thực nhận = {SO(p.luong)} × {SO(p.quyPt)}%{duNgay ? ` × (${SO(thucTe!)} ÷ ${SO(chuan!)})` : ""} × {SO(kq.tyLeHuong)}% = <strong className="text-[16px] text-muc">{SO(kq.kpiThucNhan ?? 0)} đ</strong></p>
              <p className="text-[12.5px] text-muc-3">Làm tròn đến hàng nghìn đồng.{!kq.du ? " Số tạm tính: còn chỉ tiêu chưa đủ số." : ""}</p>
            </>
          )}
        </div>
      </section>

      {(nv || p.ghiChuNv) && (
        <label className="block"><span className={NHAN_O}>Ghi chú của người lao động</span>
          {nv ? <textarea name="ghi_chu_nv" defaultValue={p.ghiChuNv} maxLength={2000} className={O_NHIEU_DONG} /> : <p className="whitespace-pre-line text-[14px] text-muc-2">{p.ghiChuNv}</p>}
        </label>
      )}
      {(cham || p.ghiChuNguoiCham) && (
        <label className="block"><span className={NHAN_O}>Nhận xét của người chấm</span>
          {cham ? <textarea name="ghi_chu_nguoi_cham" defaultValue={p.ghiChuNguoiCham} maxLength={2000} className={O_NHIEU_DONG} /> : <p className="whitespace-pre-line text-[14px] text-muc-2">{p.ghiChuNguoiCham}</p>}
        </label>
      )}

      {tin && <p role={tin.loi ? "alert" : "status"} className={`rounded-nho px-3 py-2.5 text-[14px] ${tin.loi ? "bg-loi-nen text-loi" : "bg-nhan-nhat text-nhan-dam"}`}>{tin.loi ?? tin.ok}</p>}

      {(nv || cham || (p.moLaiDuoc && p.trangThai === "da_chot")) && (
        <div className="khong-in sticky bottom-3 flex flex-wrap justify-end gap-2.5">
          {nv && <button type="button" disabled={dang} onClick={() => gui("luu", luuPhieuNguoiLaoDong)} className={NUT_PHU}>Lưu nháp</button>}
          {nv && <button type="button" disabled={dang} onClick={() => gui("nop", luuPhieuNguoiLaoDong)} className={NUT_CHINH}>{dang ? "Đang gửi" : p.trangThai === "da_nop" ? "Nộp lại phiếu" : "Nộp phiếu"}</button>}
          {cham && <button type="button" disabled={dang} onClick={() => gui("luu", chamPhieu)} className={p.trangThai === "da_cham" ? NUT_PHU : NUT_CHINH}>Lưu kết quả chấm</button>}
          {cham && p.trangThai === "da_cham" && <button type="button" disabled={dang} onClick={() => gui("chot", chamPhieu, "Chốt kết quả phiếu này? Sau khi chốt, % hoàn thành KPI đi vào dòng lương cùng tháng.")} className={NUT_CHINH}>{dang ? "Đang chốt" : "Chốt kết quả"}</button>}
          {p.moLaiDuoc && p.trangThai === "da_chot" && <button type="button" disabled={dang} onClick={() => gui("mo", moLaiPhieu, "Mở lại phiếu đã chốt để sửa?")} className={NUT_PHU}>Mở lại để sửa</button>}
        </div>
      )}
    </form>
  );
}

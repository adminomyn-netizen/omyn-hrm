"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check } from "lucide-react";
import { tuCapNhatViec } from "@/app/(app)/lo-trinh-cua-toi/actions";
import { nhomViec, type NhiemVu } from "@/components/hr/OnboardingChiTiet";
import { NUT_CHINH, NUT_PHU, O_NHAP, O_NHIEU_DONG } from "@/components/ui/dinh-dang";

const NGAY = (s: string | null) => (s ? s.split("-").reverse().join("/") : "");

/** Người thử việc tự tick việc của mình: xong, đã báo cáo 17h, dán link hoặc ghi chú, dẫn chứng. Nội dung, hạn, điểm do HCNS / người kèm. */
export function LoTrinhCuaToi({ batDau, soNgay, ngayThu, nhiemVu }: { batDau: string; soNgay: number; ngayThu: number; nhiemVu: NhiemVu[] }) {
  const router = useRouter();
  const [loi, setLoi] = useState<string>();
  const [dang, bat] = useTransition();
  const [moId, setMoId] = useState<string | null>(null);
  const [link, setLink] = useState("");
  const [ghiChu, setGhiChu] = useState("");
  const gui = (id: string, o: Record<string, string>, sau?: () => void) =>
    bat(async () => {
      const fd = new FormData();
      fd.set("id", id);
      for (const [k, v] of Object.entries(o)) fd.set(k, v);
      const k = await tuCapNhatViec(fd);
      setLoi(k.loi);
      if (!k.loi) sau?.();
      router.refresh();
    });
  const tong = nhiemVu.length; const xong = nhiemVu.filter((n) => n.xong).length; const pct = tong ? Math.round((xong / tong) * 100) : 0;
  const hnIso = new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Ho_Chi_Minh" });

  return (
    <div className="space-y-8">
      <section className="the-noi rounded-nho border border-vien bg-giay-sang p-5">
        <p className="text-[14px] text-muc-2">Bắt đầu {NGAY(batDau)} · {ngayThu < 1 ? "chưa tới ngày bắt đầu" : `đang ở ngày ${Math.min(ngayThu, soNgay)}/${soNgay}`}</p>
        <div className="mt-4">
          <div className="mb-1.5 flex justify-between text-[13px] text-muc-3"><span>Tiến độ của bạn</span><span>{xong}/{tong} việc · {pct}%</span></div>
          <div className="h-2.5 overflow-hidden rounded-tag bg-giay-tram" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}><div className="h-full rounded-tag transition-[width]" style={{ width: `${pct}%`, background: "var(--gradient-vang)" }} /></div>
        </div>
      </section>

      {loi && <p role="alert" className="rounded-nho bg-loi-nen px-3 py-2.5 text-[14px] text-loi">{loi}</p>}

      <ol className="space-y-6">
        {nhomViec(nhiemVu).map(({ ten, ds }) => {
          const x = ds.filter((n) => n.xong).length;
          if (!ds.length) return null;
          return (
            <li key={ten} className="relative border-l-2 border-vien pl-5">
              <span aria-hidden className="absolute -left-[7px] top-1.5 h-3 w-3 rounded-tag" style={{ background: x === ds.length ? "var(--gradient-vang)" : "var(--vien-dam)" }} />
              <div className="mb-2 flex items-baseline gap-3"><h3 className="text-[16px] font-semibold text-muc">{ten}</h3><span className="text-[12px] text-muc-3">{x}/{ds.length} xong</span></div>
              <ul className="space-y-2">
                {ds.map((n) => {
                  const tre = !n.xong && n.han !== null && n.han < hnIso;
                  return (
                    <li key={n.id} className="rounded-nho px-2 py-2 hover:bg-giay-tram">
                      <div className="flex items-start gap-3">
                        <button type="button" disabled={dang} onClick={() => gui(n.id, { xong: n.xong ? "0" : "1" })} aria-pressed={n.xong} aria-label={n.xong ? `Bỏ tick: ${n.noiDung}` : `Tick xong: ${n.noiDung}`}
                          className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border disabled:opacity-70 ${n.xong ? "border-transparent nut-vang" : "border-vien-dam bg-giay-sang"}`}>{n.xong && <Check strokeWidth={2.4} className="h-4 w-4" />}</button>
                        <div className="min-w-0 flex-1">
                          <p className={`text-[14px] ${n.xong ? "text-muc-3 line-through" : "text-muc"}`}>{n.noiDung}</p>
                          <p className="text-[12px] text-muc-3">{n.ngayThu ? `Ngày thứ ${n.ngayThu} · ` : ""}{n.han && <span className={tre ? "font-medium text-loi" : ""}>Hạn {NGAY(n.han)}{tre ? " · quá hạn" : ""}</span>}{n.lamCung ? ` · Làm cùng: ${n.lamCung}` : ""}{n.diem ? ` · Điểm ${n.diem}/5` : ""}</p>
                          {n.ketQuaNop && <p className="text-[12px] text-muc-2">Kết quả nộp: {n.ketQuaNop}</p>}
                          {n.tieuChiDat && <p className="text-[12px] text-muc-2">Thế nào là đạt: {n.tieuChiDat}</p>}
                          {n.nhanXet && <p className="text-[12px] text-muc-2">Người kèm: {n.nhanXet}</p>}
                          {n.ghiChu && <p className="whitespace-pre-line text-[12px] text-muc-2">Ghi chú / dẫn chứng: {n.ghiChu}</p>}
                          {n.linkKetQua && <a href={n.linkKetQua} target="_blank" rel="noreferrer" className="block break-all text-[12px] text-nhan-dam hover:underline">{n.linkKetQua}</a>}
                          <div className="mt-1.5 flex flex-wrap items-center gap-2">
                            <button type="button" disabled={dang} onClick={() => gui(n.id, { da_bao_cao: n.daBaoCao ? "0" : "1" })} aria-pressed={n.daBaoCao}
                              className={`rounded-tag border px-2.5 py-1 text-[12px] disabled:opacity-70 ${n.daBaoCao ? "border-transparent nut-vang" : "border-vien-dam text-muc-2"}`}>{n.daBaoCao ? "Đã báo cáo 17h" : "Chưa báo cáo 17h"}</button>
                            <button type="button" onClick={() => { setMoId(moId === n.id ? null : n.id); setLink(n.linkKetQua ?? ""); setGhiChu(n.ghiChu ?? ""); }} className="rounded-tag border border-vien-dam px-2.5 py-1 text-[12px] text-muc-2">{n.linkKetQua || n.ghiChu ? "Sửa kết quả, dẫn chứng" : "Thêm kết quả, dẫn chứng"}</button>
                          </div>
                          {moId === n.id && (
                            <div className="mt-2 space-y-2">
                              <input value={link} onChange={(e) => setLink(e.target.value)} className={O_NHAP} placeholder="Link kết quả (nếu có): https://..." aria-label="Link kết quả" />
                              <textarea value={ghiChu} onChange={(e) => setGhiChu(e.target.value)} className={O_NHIEU_DONG} style={{ minHeight: 72 }} placeholder="Ghi chú hoặc dẫn chứng: đã làm gì, ở đâu, ai xác nhận, số liệu…" aria-label="Ghi chú, dẫn chứng" />
                              <div className="flex justify-end gap-2"><button type="button" className={NUT_PHU} onClick={() => setMoId(null)}>Huỷ</button><button type="button" disabled={dang} className={NUT_CHINH} onClick={() => gui(n.id, { link_ket_qua: link, ghi_chu_nguoi_lam: ghiChu }, () => setMoId(null))}>Lưu</button></div>
                            </div>
                          )}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

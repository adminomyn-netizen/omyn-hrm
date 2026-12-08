"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Chon } from "@/components/ui/Chon";
import { Hop } from "@/components/ui/Hop";
import { NgayChon } from "@/components/ui/NgayChon";
import { NhanTrangThai } from "@/components/ui/NhanTrangThai";
import { TieuDeTrang } from "@/components/ui/TieuDeTrang";
import { NHAN_O, NUT_CHINH, NUT_CHU, NUT_CHU_NGUY, NUT_PHU, O_NHAP } from "@/components/ui/dinh-dang";
import { quetLaiViPham, themViPham, xuLyViPham } from "@/app/(app)/vi-pham/actions";
import type { MucViPham, ViPham } from "@/lib/vi-pham-quy-tac";

const THANG = Array.from({ length: 12 }, (_, i) => ({ gia_tri: String(i + 1), nhan: `Tháng ${i + 1}` }));
const dong = (n: number) => n.toLocaleString("vi-VN");
const ngayVN = (iso: string) => iso.split("-").reverse().join("/");
const NHAN_TT: Record<ViPham["trang_thai"], { chu: string; kieu: "cho" | "tot" | "tram" }> = {
  cho_xac_nhan: { chu: "Chờ xác nhận", kieu: "cho" },
  da_xac_nhan: { chu: "Đã xác nhận", kieu: "tot" },
  huy: { chu: "Đã huỷ", kieu: "tram" },
};

/** Danh sách lỗi vi phạm của tháng: đề xuất tự động từ chấm công (chờ xác nhận) và lỗi Nhân sự ghi tay; tổng trừ vào Lương KPI từng người. */
export function GiamThuongViPham({ nam, thang, hienTai, ds, danhMuc, nhanVien }: { nam: number; thang: number; hienTai: { nam: number; thang: number }; ds: ViPham[]; danhMuc: MucViPham[]; nhanVien: { id: string; ho_ten: string }[] }) {
  const router = useRouter();
  const [dangXuLy, start] = useTransition();
  const [loi, setLoi] = useState<string>();
  const [thongBao, setThongBao] = useState<string>();
  const [hop, setHop] = useState(false);
  const [huyId, setHuyId] = useState<string | null>(null);
  const [lyDo, setLyDo] = useState("");
  const [moi, setMoi] = useState({ nhan_vien_id: "", ngay: "", ma: "", so_tien: "", can_cu: "", ghi_chu: "" });
  const [loc, setLoc] = useState<"tat_ca" | ViPham["trang_thai"]>("tat_ca");

  const ten = new Map(nhanVien.map((n) => [n.id, n.ho_ten]));
  const tenLoi = new Map(danhMuc.map((m) => [m.ma, m]));
  const sang = (n: number, t: number) => {
    const d = new Date(n, t - 1, 1);
    router.push(`/vi-pham?nam=${d.getFullYear()}&thang=${d.getMonth() + 1}`);
  };
  const namLuaChon = Array.from({ length: 5 }, (_, i) => String(hienTai.nam - 2 + i)).map((x) => ({ gia_tri: x, nhan: x }));

  const tong = new Map<string, { xn: number; cho: number; soCho: number }>();
  for (const v of ds) {
    const c = tong.get(v.nhan_vien_id) ?? { xn: 0, cho: 0, soCho: 0 };
    if (v.trang_thai === "da_xac_nhan") c.xn += v.so_tien;
    if (v.trang_thai === "cho_xac_nhan") (c.cho += v.so_tien), c.soCho++;
    tong.set(v.nhan_vien_id, c);
  }
  const tongQuy = [...tong.values()].reduce((a, c) => a + c.xn, 0);
  const soCho = ds.filter((v) => v.trang_thai === "cho_xac_nhan").length;
  const hien = ds.filter((v) => loc === "tat_ca" || v.trang_thai === loc);

  const chay = (fd: FormData, f: (fd: FormData) => Promise<{ loi?: string; ok?: boolean; thongBao?: string }>, sau?: () => void) =>
    start(async () => {
      const kq = await f(fd);
      if (kq.loi) return setLoi(kq.loi);
      setLoi(undefined);
      setThongBao(kq.thongBao);
      sau?.();
      router.refresh();
    });
  const xuLy = (id: string, hanhDong: string, them?: Record<string, string>) => {
    const fd = new FormData();
    fd.set("id", id);
    fd.set("hanh_dong", hanhDong);
    Object.entries(them ?? {}).forEach(([k, v]) => fd.set(k, v));
    chay(fd, xuLyViPham, () => {
      setHuyId(null);
      setLyDo("");
    });
  };
  const quet = () => {
    const fd = new FormData();
    fd.set("nam", String(nam));
    fd.set("thang", String(thang));
    chay(fd, quetLaiViPham);
  };
  const luuMoi = () => {
    const fd = new FormData();
    Object.entries(moi).forEach(([k, v]) => fd.set(k, v));
    chay(fd, themViPham, () => {
      setHop(false);
      setMoi({ nhan_vien_id: "", ngay: "", ma: "", so_tien: "", can_cu: "", ghi_chu: "" });
    });
  };

  return (
    <div className="space-y-6">
      <TieuDeTrang tieuDe="Giảm thưởng vi phạm" phu={`Tháng ${thang}/${nam} · trừ vào Lương KPI của tháng, thấp nhất về 0 · khoản giảm trừ chuyển vào Quỹ phúc lợi Công đoàn`}>
        <button type="button" className={NUT_PHU} disabled={dangXuLy} onClick={quet}>Quét lại chấm công</button>
        <button type="button" className={NUT_CHINH} onClick={() => { setLoi(undefined); setHop(true); }}>Ghi vi phạm</button>
      </TieuDeTrang>

      <div className="flex flex-wrap items-center gap-2.5">
        <Chon nho ariaLabel="Tháng" giaTri={String(thang)} onDoi={(v) => sang(nam, Number(v))} className="w-32" luaChon={THANG} />
        <Chon nho ariaLabel="Năm" giaTri={String(nam)} onDoi={(v) => sang(Number(v), thang)} className="w-24" luaChon={namLuaChon} />
        <Chon nho ariaLabel="Lọc trạng thái" giaTri={loc} onDoi={(v) => setLoc(v as typeof loc)} className="w-44" luaChon={[{ gia_tri: "tat_ca", nhan: "Tất cả" }, { gia_tri: "cho_xac_nhan", nhan: `Chờ xác nhận (${soCho})` }, { gia_tri: "da_xac_nhan", nhan: "Đã xác nhận" }, { gia_tri: "huy", nhan: "Đã huỷ" }]} />
      </div>

      {thongBao && <p role="status" className="text-[13px] text-nhan-dam">{thongBao}</p>}
      {loi && !hop && <div role="alert" className="rounded-nho bg-loi-nen px-3 py-2.5 text-[14px] text-loi">{loi}</div>}

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="the-noi the-noi-thap px-4 py-3"><div className="nhan-muc">Chờ xác nhận</div><div className="mt-1 text-[22px] tabular-nums text-muc">{soCho}</div></div>
        <div className="the-noi the-noi-thap px-4 py-3"><div className="nhan-muc">Đã xác nhận (trừ vào KPI)</div><div className="mt-1 text-[22px] tabular-nums text-muc">{dong(tongQuy)} đ</div></div>
        <div className="the-noi the-noi-thap px-4 py-3"><div className="nhan-muc">Số người có vi phạm</div><div className="mt-1 text-[22px] tabular-nums text-muc">{[...tong.values()].filter((c) => c.xn + c.cho > 0).length}</div></div>
      </div>

      {tong.size > 0 && (
        <div className="the-noi the-noi-thap overflow-x-auto">
          <table className="w-full min-w-[480px] text-[14px]">
            <thead><tr className="text-left text-[12px] font-medium text-muc-3"><th className="px-4 py-3">Nhân viên</th><th className="px-4 py-3 text-right">Đã xác nhận</th><th className="px-4 py-3 text-right">Đang chờ</th></tr></thead>
            <tbody>
              {[...tong.entries()].sort((a, b) => b[1].xn - a[1].xn).map(([id, c]) => (
                <tr key={id} className="border-t border-vien">
                  <td className="px-4 py-2.5 text-muc">{ten.get(id) ?? "—"}</td>
                  <td className="px-4 py-2.5 text-right tabular-nums">{dong(c.xn)} đ</td>
                  <td className="px-4 py-2.5 text-right tabular-nums text-muc-2">{c.soCho ? `${c.soCho} lỗi · ${dong(c.cho)} đ` : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <ul className="space-y-2.5">
        {hien.length === 0 && <li className="chu-tieu-de py-10 text-center text-[20px] text-muc-3">Chưa có vi phạm nào trong tháng này.</li>}
        {hien.map((v) => (
          <li key={v.id} className="the-noi the-noi-thap px-4 py-3">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[14px] text-muc"><span className="font-medium">{ten.get(v.nhan_vien_id) ?? "—"}</span> · <span className="tabular-nums">{ngayVN(v.ngay)}</span></div>
                <div className="mt-0.5 text-[13px] text-muc-2">{tenLoi.get(v.ma)?.ten ?? v.ma}</div>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[14px] font-medium tabular-nums text-muc">{dong(v.so_tien)} đ</span>
                <NhanTrangThai kieu={NHAN_TT[v.trang_thai].kieu}>{NHAN_TT[v.trang_thai].chu}</NhanTrangThai>
              </div>
            </div>
            {v.can_cu && <p className="mt-1.5 text-[12.5px] text-muc-3">{v.nguon === "tu_dong" ? "Tự phát hiện: " : "Căn cứ: "}{v.can_cu}</p>}
            {v.ghi_chu && <p className="mt-1 text-[12.5px] text-canh-bao">{v.ghi_chu}</p>}
            <div className="mt-2 flex flex-wrap items-center gap-4">
              {v.trang_thai !== "da_xac_nhan" && <button type="button" className={NUT_CHU} disabled={dangXuLy} onClick={() => xuLy(v.id, "xac_nhan")}>Xác nhận</button>}
              {v.trang_thai !== "huy" && <button type="button" className={NUT_CHU_NGUY} disabled={dangXuLy} onClick={() => { setHuyId(v.id); setLyDo(""); }}>Huỷ</button>}
              {v.trang_thai !== "cho_xac_nhan" && <button type="button" className={NUT_CHU} disabled={dangXuLy} onClick={() => xuLy(v.id, "cho")}>Đưa về chờ</button>}
            </div>
            {huyId === v.id && (
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <input aria-label="Lý do huỷ" value={lyDo} onChange={(e) => setLyDo(e.target.value)} placeholder="Lý do huỷ (vd: đã có đơn, lỗi máy chấm công)" className={`${O_NHAP} max-w-md flex-1`} />
                <button type="button" className={NUT_PHU} disabled={dangXuLy} onClick={() => xuLy(v.id, "huy", { ly_do: lyDo })}>Huỷ lỗi này</button>
                <button type="button" className={NUT_CHU} onClick={() => setHuyId(null)}>Thôi</button>
              </div>
            )}
          </li>
        ))}
      </ul>

      <p className="text-[12.5px] text-muc-3">Đi muộn, về sớm, quên chấm công: phần mềm tự đề xuất từ chấm công (ca 08:00 – 17:00, ngày có đơn Đi trễ / Về sớm / Giải trình công đã duyệt thì không tính). Chỉ lỗi đã xác nhận mới trừ vào Lương KPI. Giảm thưởng không thay thế kỷ luật lao động.</p>

      <Hop mo={hop} dong={() => setHop(false)} tieuDe="Ghi vi phạm" moTa="Theo Quy chế khen thưởng và xử lý vi phạm: mức trừ theo bảng, trừ vào Lương KPI của tháng phát sinh. Ghi tay coi như đã xác nhận.">
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <span className={NHAN_O}>Nhân viên</span>
              <Chon ariaLabel="Nhân viên" giaTri={moi.nhan_vien_id} onDoi={(x) => setMoi({ ...moi, nhan_vien_id: x })} luaChon={nhanVien.map((n) => ({ gia_tri: n.id, nhan: n.ho_ten }))} />
            </div>
            <div>
              <label htmlFor="vp-ngay" className={NHAN_O}>Ngày vi phạm</label>
              <NgayChon id="vp-ngay" giaTri={moi.ngay} onDoi={(x) => setMoi({ ...moi, ngay: x })} tuNam={2026} denNam={2100} />
            </div>
          </div>
          <div>
            <span className={NHAN_O}>Lỗi vi phạm</span>
            <Chon ariaLabel="Lỗi vi phạm" giaTri={moi.ma} onDoi={(x) => setMoi({ ...moi, ma: x, so_tien: String(tenLoi.get(x)?.muc_tien ?? "") })} luaChon={danhMuc.filter((m) => m.hoat_dong).map((m) => ({ gia_tri: m.ma, nhan: `${m.stt}. ${m.ten} — ${dong(m.muc_tien)} đ` }))} />
          </div>
          <div className="grid gap-3 sm:grid-cols-[160px_1fr]">
            <div>
              <label htmlFor="vp-tien" className={NHAN_O}>Số tiền (đ)</label>
              <input id="vp-tien" inputMode="numeric" value={moi.so_tien} onChange={(e) => setMoi({ ...moi, so_tien: e.target.value.replace(/\D/g, "") })} className={O_NHAP} />
            </div>
            <div>
              <label htmlFor="vp-cancu" className={NHAN_O}>Căn cứ</label>
              <input id="vp-cancu" value={moi.can_cu} onChange={(e) => setMoi({ ...moi, can_cu: e.target.value })} placeholder="Biên bản, người xác nhận, ảnh, chấm công…" className={O_NHAP} />
            </div>
          </div>
          <div>
            <label htmlFor="vp-ghichu" className={NHAN_O}>Ghi chú</label>
            <input id="vp-ghichu" value={moi.ghi_chu} onChange={(e) => setMoi({ ...moi, ghi_chu: e.target.value })} className={O_NHAP} />
          </div>
          {loi && <div role="alert" className="rounded-nho bg-loi-nen px-3 py-2.5 text-[14px] text-loi">{loi}</div>}
          <div className="flex justify-end gap-2 border-t border-vien pt-4">
            <button type="button" className={NUT_PHU} onClick={() => setHop(false)}>Đóng</button>
            <button type="button" className={NUT_CHINH} disabled={dangXuLy} onClick={luuMoi}>{dangXuLy ? "Đang lưu" : "Lưu vi phạm"}</button>
          </div>
        </div>
      </Hop>
    </div>
  );
}

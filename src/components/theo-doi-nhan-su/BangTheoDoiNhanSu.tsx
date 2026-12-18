"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Chon } from "@/components/ui/Chon";
import { Hop } from "@/components/ui/Hop";
import { NhanTrangThai } from "@/components/ui/NhanTrangThai";
import { TieuDeTrang } from "@/components/ui/TieuDeTrang";
import { NHAN_O, NUT_CHINH, NUT_CHU, NUT_PHU, O_NHAP } from "@/components/ui/dinh-dang";
import { luuBhxhNhanVien } from "@/app/(app)/theo-doi-nhan-su/actions";
import { TRANG_THAI_BAO, demTongQuan, ngaySangThang, ngayVN, nhanTrangThai, type TrangThaiBao } from "@/lib/theo-doi-nhan-su";

export type DongTheoDoi = {
  id: string;
  hoTen: string;
  khoi: string | null;
  chucVu: string | null;
  ngayVao: string | null;
  trangThai: string | null;
  ngayKyHdld: string | null;
  bhxh: { dongTuThang: string | null; luongDongBh: number | null; trangThaiBao: TrangThaiBao; ghiChu: string | null } | null;
};

const KIEU_BAO: Record<TrangThaiBao, "tot" | "cho" | "tram"> = { "Chưa báo tăng": "cho", "Đã báo tăng": "tot", "Đã báo giảm": "tram", "Không đóng": "tram" };
const KIEU_TT: Record<string, "tot" | "cho" | "tram"> = { "Đang làm": "tot", "Thử việc": "cho", "Đã nghỉ": "tram" };
const tien = (n: number) => `${n.toLocaleString("vi-VN")} đ`;
const TRONG = { nhan_vien_id: "", dong_tu_thang: "", luong_dong_bh: "", trang_thai_bao: "Chưa báo tăng", ghi_chu: "" };

/** Bảng "Theo dõi nhân sự 2026": 9 cột như bảng tính của Nhân sự; 4 cột BHXH sửa bằng hộp nhỏ ở từng dòng. */
export function BangTheoDoiNhanSu({ dong }: { dong: DongTheoDoi[] }) {
  const router = useRouter();
  const [dangLuu, start] = useTransition();
  const [loc, setLoc] = useState<"dang_lam" | "da_nghi" | "tat_ca">("dang_lam");
  const [tim, setTim] = useState("");
  const [sua, setSua] = useState<DongTheoDoi | null>(null);
  const [o, setO] = useState(TRONG);
  const [loi, setLoi] = useState<string>();

  const tq = demTongQuan(dong.map((d) => ({ trang_thai: d.trangThai })));
  const tu = tim.trim().toLowerCase();
  const hien = dong
    .filter((d) => (loc === "tat_ca" ? true : loc === "da_nghi" ? d.trangThai === "Đã nghỉ" : d.trangThai !== "Đã nghỉ"))
    .filter((d) => !tu || d.hoTen.toLowerCase().includes(tu) || (d.khoi ?? "").toLowerCase().includes(tu))
    .sort((a, b) => (a.khoi ?? "~").localeCompare(b.khoi ?? "~", "vi") || a.hoTen.localeCompare(b.hoTen, "vi"));

  const moSua = (d: DongTheoDoi) => {
    setLoi(undefined);
    setSua(d);
    setO({
      nhan_vien_id: d.id,
      dong_tu_thang: ngaySangThang(d.bhxh?.dongTuThang),
      luong_dong_bh: d.bhxh?.luongDongBh != null ? String(d.bhxh.luongDongBh) : "",
      trang_thai_bao: d.bhxh?.trangThaiBao ?? "Chưa báo tăng",
      ghi_chu: d.bhxh?.ghiChu ?? "",
    });
  };
  const luu = () => {
    const fd = new FormData();
    Object.entries(o).forEach(([k, v]) => fd.set(k, v));
    start(async () => {
      const kq = await luuBhxhNhanVien(fd);
      if (kq.loi) return setLoi(kq.loi);
      setSua(null);
      router.refresh();
    });
  };

  return (
    <div className="space-y-5">
      <TieuDeTrang tieuDe="Theo dõi nhân sự & BHXH" phu="Họ tên, khối, chức vụ, ngày vào, trạng thái và ngày ký HĐLĐ lấy thẳng từ hồ sơ nhân sự; Nhân sự chỉ ghi thêm phần BHXH." />

      <div className="grid gap-3 grid-cols-2 sm:grid-cols-4">
        <div className="the-noi the-noi-thap px-4 py-3"><div className="nhan-muc">Tổng đang làm</div><div className="mt-1 text-[22px] tabular-nums text-muc">{tq.dangLam}</div></div>
        <div className="the-noi the-noi-thap px-4 py-3"><div className="nhan-muc">Chính thức</div><div className="mt-1 text-[22px] tabular-nums text-muc">{tq.chinhThuc}</div></div>
        <div className="the-noi the-noi-thap px-4 py-3"><div className="nhan-muc">Thử việc</div><div className="mt-1 text-[22px] tabular-nums text-muc">{tq.thuViec}</div></div>
        <div className="the-noi the-noi-thap px-4 py-3"><div className="nhan-muc">Đã nghỉ (không tính)</div><div className="mt-1 text-[22px] tabular-nums text-muc-3">{tq.daNghi}</div></div>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <Chon nho ariaLabel="Lọc trạng thái" giaTri={loc} onDoi={(v) => setLoc(v as typeof loc)} className="w-44" luaChon={[{ gia_tri: "dang_lam", nhan: `Đang làm (${tq.dangLam})` }, { gia_tri: "da_nghi", nhan: `Đã nghỉ (${tq.daNghi})` }, { gia_tri: "tat_ca", nhan: "Tất cả" }]} />
        <input aria-label="Tìm theo tên hoặc khối" value={tim} onChange={(e) => setTim(e.target.value)} placeholder="Tìm theo tên hoặc khối" className={`${O_NHAP} h-9 max-w-xs`} />
      </div>

      <div className="the-noi the-noi-thap overflow-x-auto">
        <table className="w-full min-w-[1080px] text-[14px]">
          <thead>
            <tr className="text-left text-[12px] font-medium text-muc-3">
              <th className="px-4 py-3">Họ và tên</th><th className="px-4 py-3">Khối</th><th className="px-4 py-3">Chức vụ</th><th className="px-4 py-3">Ngày vào làm</th><th className="px-4 py-3">Trạng thái</th>
              <th className="px-4 py-3">Ngày ký HĐLĐ</th><th className="px-4 py-3">Đóng BHXH từ tháng</th><th className="px-4 py-3 text-right">Lương đóng BH</th><th className="px-4 py-3">Ghi chú</th><th className="px-4 py-3"><span className="sr-only">Sửa</span></th>
            </tr>
          </thead>
          <tbody>
            {hien.length === 0 && <tr><td colSpan={10} className="px-4 py-8 text-center text-muc-3">Không có ai khớp bộ lọc.</td></tr>}
            {hien.map((d) => (
              <tr key={d.id} className="border-t border-vien align-top">
                <td className="px-4 py-2.5 font-medium text-muc">{d.hoTen}</td>
                <td className="px-4 py-2.5 text-muc-2">{d.khoi ?? "Chưa gán khối"}</td>
                <td className="px-4 py-2.5 text-muc-2">{d.chucVu ?? "—"}</td>
                <td className="px-4 py-2.5 tabular-nums">{ngayVN(d.ngayVao) || "—"}</td>
                <td className="px-4 py-2.5"><NhanTrangThai kieu={KIEU_TT[d.trangThai ?? ""] ?? "tram"}>{nhanTrangThai(d.trangThai)}</NhanTrangThai></td>
                <td className="px-4 py-2.5 tabular-nums">{ngayVN(d.ngayKyHdld)}</td>
                <td className="px-4 py-2.5">
                  <span className="tabular-nums">{ngaySangThang(d.bhxh?.dongTuThang)}</span>
                  <span className="mt-0.5 block"><NhanTrangThai kieu={KIEU_BAO[d.bhxh?.trangThaiBao ?? "Chưa báo tăng"]}>{d.bhxh?.trangThaiBao ?? "Chưa báo tăng"}</NhanTrangThai></span>
                </td>
                <td className="px-4 py-2.5 text-right tabular-nums">{d.bhxh?.luongDongBh != null ? tien(d.bhxh.luongDongBh) : ""}</td>
                <td className="max-w-[220px] px-4 py-2.5 text-[13px] text-muc-2">{d.bhxh?.ghiChu ?? ""}</td>
                <td className="px-4 py-2.5 text-right"><button type="button" className={NUT_CHU} onClick={() => moSua(d)}>Sửa BHXH</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-[12.5px] text-muc-3">Ngày ký HĐLĐ là ngày bắt đầu của hợp đồng lao động gần nhất không phải thử việc (hợp đồng còn chờ ký chưa tính). Muốn đổi tên, khối, chức vụ, ngày vào hay hợp đồng thì sửa trong hồ sơ nhân sự. Mỗi lần lưu BHXH đều ghi lại ai sửa, lúc nào, trước và sau.</p>

      <Hop mo={!!sua} dong={() => setSua(null)} tieuDe={sua ? `BHXH: ${sua.hoTen}` : "BHXH"} moTa="Tháng bắt đầu đóng, lương đóng bảo hiểm và tình trạng báo tăng/giảm với cơ quan BHXH.">
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="bh-thang" className={NHAN_O}>Đóng BHXH từ tháng</label>
              <input id="bh-thang" inputMode="numeric" value={o.dong_tu_thang} onChange={(e) => setO({ ...o, dong_tu_thang: e.target.value })} placeholder="MM/YYYY, ví dụ 12/2026" className={O_NHAP} />
            </div>
            <div>
              <label htmlFor="bh-luong" className={NHAN_O}>Lương đóng BH (đ)</label>
              <input id="bh-luong" inputMode="numeric" value={o.luong_dong_bh ? Number(o.luong_dong_bh).toLocaleString("vi-VN") : ""} onChange={(e) => setO({ ...o, luong_dong_bh: e.target.value.replace(/\D/g, "") })} className={O_NHAP} />
            </div>
          </div>
          <div>
            <span className={NHAN_O}>Trạng thái báo BHXH</span>
            <Chon ariaLabel="Trạng thái báo BHXH" giaTri={o.trang_thai_bao} onDoi={(x) => setO({ ...o, trang_thai_bao: x })} luaChon={TRANG_THAI_BAO.map((t) => ({ gia_tri: t, nhan: t }))} />
          </div>
          <div>
            <label htmlFor="bh-ghichu" className={NHAN_O}>Ghi chú</label>
            <input id="bh-ghichu" value={o.ghi_chu} onChange={(e) => setO({ ...o, ghi_chu: e.target.value })} className={O_NHAP} />
          </div>
          {loi && <div role="alert" className="rounded-nho bg-loi-nen px-3 py-2.5 text-[14px] text-loi">{loi}</div>}
          <div className="flex justify-end gap-2 border-t border-vien pt-4">
            <button type="button" className={NUT_PHU} onClick={() => setSua(null)}>Đóng</button>
            <button type="button" className={NUT_CHINH} disabled={dangLuu} onClick={luu}>{dangLuu ? "Đang lưu" : "Lưu BHXH"}</button>
          </div>
        </div>
      </Hop>
    </div>
  );
}

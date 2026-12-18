"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Chon } from "@/components/ui/Chon";
import { Hop } from "@/components/ui/Hop";
import { NgayChon } from "@/components/ui/NgayChon";
import { NHAN_O, NUT_CHINH, NUT_CHU, NUT_CHU_NGUY, NUT_PHU, O_NHAP } from "@/components/ui/dinh-dang";
import { suaBienDong, themBienDong, xoaBienDong } from "@/app/(app)/bien-dong-nhan-su/actions";
import { LOAI_BIEN_DONG, ngayVN } from "@/lib/theo-doi-nhan-su";

export type DongBienDong = { id: string; ngay: string; nhanVienId: string; hoTen: string; khoi: string | null; loai: string; noiDung: string | null; baoBhxh: string | null; ghiChu: string | null };
type NvChon = { id: string; ho_ten: string; trang_thai: string | null };

const homNay = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Ho_Chi_Minh" });
const TRONG = { id: "", ngay: "", nhan_vien_id: "", loai: "", noi_dung: "", bao_bhxh: "", ghi_chu: "" };

/** Nhật ký biến động (thay bảng tính "Biến động nhân sự 2026"): mới nhất lên đầu; thêm, sửa, xoá đều để lại lịch sử. */
export function NhatKyBienDong({ ds, nhanVien }: { ds: DongBienDong[]; nhanVien: NvChon[] }) {
  const router = useRouter();
  const [dangLuu, start] = useTransition();
  const [hop, setHop] = useState(false);
  const [o, setO] = useState(TRONG);
  const [loi, setLoi] = useState<string>();
  const [xoaId, setXoaId] = useState<string | null>(null);

  const moThem = () => {
    setLoi(undefined);
    setO({ ...TRONG, ngay: homNay() });
    setHop(true);
  };
  const moSua = (d: DongBienDong) => {
    setLoi(undefined);
    setO({ id: d.id, ngay: d.ngay, nhan_vien_id: d.nhanVienId, loai: d.loai, noi_dung: d.noiDung ?? "", bao_bhxh: d.baoBhxh ?? "", ghi_chu: d.ghiChu ?? "" });
    setHop(true);
  };
  const luu = () => {
    const fd = new FormData();
    Object.entries(o).forEach(([k, v]) => fd.set(k, v));
    start(async () => {
      const kq = await (o.id ? suaBienDong(fd) : themBienDong(fd));
      if (kq.loi) return setLoi(kq.loi);
      setHop(false);
      router.refresh();
    });
  };
  const xoa = (id: string) => {
    const fd = new FormData();
    fd.set("id", id);
    start(async () => {
      const kq = await xoaBienDong(fd);
      if (kq.loi) return setLoi(kq.loi);
      setLoi(undefined);
      setXoaId(null);
      router.refresh();
    });
  };

  return (
    <section className="mt-8 space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="chu-tieu-de text-[24px] leading-tight text-muc">Nhật ký biến động</h2>
          <p className="mt-1 text-[13px] text-muc-3">Tuyển mới, ký HĐLĐ, chuyển chính thức, điều chuyển, thay đổi lương, nghỉ việc. Mới nhất lên đầu; khối lấy theo hồ sơ hiện tại.</p>
        </div>
        <button type="button" className={NUT_CHINH} onClick={moThem}>Ghi biến động</button>
      </div>
      {loi && !hop && <div role="alert" className="rounded-nho bg-loi-nen px-3 py-2.5 text-[14px] text-loi">{loi}</div>}
      <div className="the-noi the-noi-thap overflow-x-auto">
        <table className="w-full min-w-[960px] text-[14px]">
          <thead>
            <tr className="text-left text-[12px] font-medium text-muc-3">
              <th className="px-4 py-3">Ngày</th><th className="px-4 py-3">Họ và tên</th><th className="px-4 py-3">Khối</th><th className="px-4 py-3">Loại biến động</th><th className="px-4 py-3">Nội dung</th><th className="px-4 py-3">Báo BHXH</th><th className="px-4 py-3">Ghi chú</th><th className="px-4 py-3"><span className="sr-only">Thao tác</span></th>
            </tr>
          </thead>
          <tbody>
            {ds.length === 0 && <tr><td colSpan={8} className="px-4 py-8 text-center text-muc-3">Chưa có biến động nào. Bấm &ldquo;Ghi biến động&rdquo; để thêm dòng đầu tiên.</td></tr>}
            {ds.map((d) => (
              <tr key={d.id} className="border-t border-vien align-top">
                <td className="px-4 py-2.5 tabular-nums">{ngayVN(d.ngay)}</td>
                <td className="px-4 py-2.5 font-medium text-muc">{d.hoTen}</td>
                <td className="px-4 py-2.5 text-muc-2">{d.khoi ?? "Chưa gán khối"}</td>
                <td className="px-4 py-2.5">{d.loai}</td>
                <td className="max-w-[240px] px-4 py-2.5 text-[13px] text-muc-2">{d.noiDung ?? ""}</td>
                <td className="px-4 py-2.5 text-[13px]">{d.baoBhxh ?? ""}</td>
                <td className="max-w-[200px] px-4 py-2.5 text-[13px] text-muc-2">{d.ghiChu ?? ""}</td>
                <td className="whitespace-nowrap px-4 py-2.5 text-right">
                  {xoaId === d.id ? (
                    <span className="inline-flex items-center gap-3">
                      <button type="button" className={NUT_CHU_NGUY} disabled={dangLuu} onClick={() => xoa(d.id)}>Xoá thật</button>
                      <button type="button" className={NUT_CHU} onClick={() => setXoaId(null)}>Thôi</button>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-3">
                      <button type="button" className={NUT_CHU} onClick={() => moSua(d)}>Sửa</button>
                      <button type="button" className={NUT_CHU_NGUY} onClick={() => setXoaId(d.id)}>Xoá</button>
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Hop mo={hop} dong={() => setHop(false)} tieuDe={o.id ? "Sửa biến động" : "Ghi biến động"} moTa="Mỗi lần thêm, sửa hay xoá đều ghi lại ai làm, lúc nào, trước và sau.">
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="bd-ngay" className={NHAN_O}>Ngày</label>
              <NgayChon id="bd-ngay" giaTri={o.ngay} onDoi={(x) => setO({ ...o, ngay: x })} tuNam={2020} denNam={2100} />
            </div>
            <div>
              <span className={NHAN_O}>Nhân viên</span>
              <Chon ariaLabel="Nhân viên" giaTri={o.nhan_vien_id} onDoi={(x) => setO({ ...o, nhan_vien_id: x })} luaChon={nhanVien.map((n) => ({ gia_tri: n.id, nhan: n.trang_thai === "Đã nghỉ" ? `${n.ho_ten} (đã nghỉ)` : n.ho_ten }))} />
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <span className={NHAN_O}>Loại biến động</span>
              <Chon ariaLabel="Loại biến động" giaTri={o.loai} onDoi={(x) => setO({ ...o, loai: x })} luaChon={LOAI_BIEN_DONG.map((l) => ({ gia_tri: l, nhan: l }))} />
            </div>
            <div>
              <label htmlFor="bd-bhxh" className={NHAN_O}>Báo BHXH</label>
              <input id="bd-bhxh" value={o.bao_bhxh} onChange={(e) => setO({ ...o, bao_bhxh: e.target.value })} placeholder="Ví dụ: Tăng – chưa báo, Tăng từ 12/2026, Không" className={O_NHAP} />
            </div>
          </div>
          <div>
            <label htmlFor="bd-noidung" className={NHAN_O}>Nội dung</label>
            <input id="bd-noidung" value={o.noi_dung} onChange={(e) => setO({ ...o, noi_dung: e.target.value })} className={O_NHAP} />
          </div>
          <div>
            <label htmlFor="bd-ghichu" className={NHAN_O}>Ghi chú</label>
            <input id="bd-ghichu" value={o.ghi_chu} onChange={(e) => setO({ ...o, ghi_chu: e.target.value })} className={O_NHAP} />
          </div>
          {loi && <div role="alert" className="rounded-nho bg-loi-nen px-3 py-2.5 text-[14px] text-loi">{loi}</div>}
          <div className="flex justify-end gap-2 border-t border-vien pt-4">
            <button type="button" className={NUT_PHU} onClick={() => setHop(false)}>Đóng</button>
            <button type="button" className={NUT_CHINH} disabled={dangLuu} onClick={luu}>{dangLuu ? "Đang lưu" : "Lưu"}</button>
          </div>
        </div>
      </Hop>
    </section>
  );
}

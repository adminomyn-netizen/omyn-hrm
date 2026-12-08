export const dynamic = "force-dynamic";

import { yeuCauVaiTro } from "@/lib/auth";
import { TieuDeTrang } from "@/components/ui/TieuDeTrang";
import { NhanTrangThai } from "@/components/ui/NhanTrangThai";
import { dbHr } from "@/lib/hr-db";
import { GHI_CHU_QUY_PHEP_MOI, namLamViecDen, tinhQuyPhep, type DonPhep } from "@/lib/quy-phep";

/** Quỹ phép năm của từng người (quy chế từ 01/12/2026): được hưởng cả năm, đã tích luỹ đến nay, phép tồn năm trước (dùng đến 31/03),
 * đã nghỉ, chờ duyệt, còn lại. Chỉ Quản trị/Kỹ thuật. */
export default async function TrangQuyPhep({ searchParams }: { searchParams: Promise<{ nam?: string }> }) {
  await yeuCauVaiTro(["admin", "ky_thuat"]);
  const sp = await searchParams;
  const homNay = new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Ho_Chi_Minh" });
  const namNay = Number(homNay.slice(0, 4));
  const nam = /^20\d{2}$/.test(sp.nam ?? "") ? Number(sp.nam) : namNay;
  const db = dbHr();
  const [nv, don] = await Promise.all([
    db.from("nhan_vien").select("id, ho_ten, chuc_danh, ngay_vao_lam, trang_thai, khoi(ten)").neq("trang_thai", "Đã nghỉ").order("ho_ten"),
    db.from("don_tu").select("nhan_vien_id, tu_ngay, den_ngay, gio_tu, gio_den, trang_thai").eq("loai", "Nghỉ phép năm").in("trang_thai", ["Chờ duyệt", "Đã duyệt"]).gte("tu_ngay", `${nam - 1}-01-01`).lte("tu_ngay", `${nam}-12-31`),
  ]);
  const theoNguoi = new Map<string, (DonPhep & { nhan_vien_id: string })[]>();
  for (const d of (don.data ?? []) as (DonPhep & { nhan_vien_id: string })[]) theoNguoi.set(d.nhan_vien_id, [...(theoNguoi.get(d.nhan_vien_id) ?? []), d]);
  const dong = ((nv.data ?? []) as unknown as { id: string; ho_ten: string; chuc_danh: string | null; ngay_vao_lam: string | null; trang_thai: string; khoi: { ten: string } | null }[]).map((n) => {
    const ds = theoNguoi.get(n.id) ?? [];
    const q = tinhQuyPhep({ nam, homNay, ngayVao: n.ngay_vao_lam, donNam: ds.filter((d) => d.tu_ngay >= `${nam}-01-01`), donNamTruoc: ds.filter((d) => d.tu_ngay < `${nam}-01-01`) });
    return { ...n, ...q, namLam: namLamViecDen(n.ngay_vao_lam, nam) };
  });
  const th = "px-4 py-3 text-right";
  const td = "px-4 py-2.5 text-right tabular-nums";
  return (
    <>
      <TieuDeTrang tieuDe="Quỹ phép năm" phu={`Năm ${nam}. ${GHI_CHU_QUY_PHEP_MOI}`}>
        <a href={`/quy-phep?nam=${nam - 1}`} className="text-[13px] font-medium text-nhan-dam underline-offset-4 hover:underline">Năm {nam - 1}</a>
        {nam < namNay && <a href={`/quy-phep?nam=${nam + 1}`} className="text-[13px] font-medium text-nhan-dam underline-offset-4 hover:underline">Năm {nam + 1}</a>}
      </TieuDeTrang>
      <div className="the-noi the-noi-thap overflow-x-auto">
        <table className="w-full min-w-[880px] text-[14px]">
          <thead>
            <tr className="text-left text-[12px] font-medium text-muc-3">
              <th className="px-4 py-3">Nhân sự</th>
              <th className="px-4 py-3">Phòng ban</th>
              <th className={th}>Được hưởng cả năm</th>
              <th className={th}>Tích luỹ đến nay</th>
              <th className={th}>Tồn năm trước</th>
              <th className={th}>Đã nghỉ</th>
              <th className={th}>Chờ duyệt</th>
              <th className={th}>Còn lại</th>
            </tr>
          </thead>
          <tbody>
            {dong.map((d) => (
              <tr key={d.id} className="border-t border-vien">
                <td className="px-4 py-2.5">
                  <span className="text-muc">{d.ho_ten}</span>
                  <span className="block text-[12px] text-muc-3">{d.chuc_danh ?? "—"}{d.namLam >= 5 ? ` · ${d.namLam} năm` : ""}{d.trang_thai === "Thử việc" ? " · Thử việc (chưa dùng phép)" : ""}</span>
                </td>
                <td className="px-4 py-2.5 text-muc-2">{d.khoi?.ten ?? "—"}</td>
                <td className={td}>{d.duoc}</td>
                <td className={td}>{d.tichLuy}</td>
                <td className={td}>
                  {d.ton}
                  {d.ton > 0 && (
                    <span className="block text-[12px] text-muc-3">
                      {d.tonHetHan > 0 ? `huỷ ${d.tonHetHan} (quá 31/03)` : d.tonConDung > 0 ? `còn ${d.tonConDung}, hạn 31/03` : "đã dùng hết"}
                    </span>
                  )}
                </td>
                <td className={td}>{d.da}</td>
                <td className={td}>{d.cho}</td>
                <td className="px-4 py-2.5 text-right"><NhanTrangThai kieu={d.conLai < 0 ? "loi" : d.conLai <= 2 ? "cho" : "tot"}>{d.conLai} ngày</NhanTrangThai></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

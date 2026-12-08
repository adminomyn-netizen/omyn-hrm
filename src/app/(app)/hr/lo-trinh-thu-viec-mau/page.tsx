export const dynamic = "force-dynamic";

import Link from "next/link";
import { notFound } from "next/navigation";
import { DanhSachHr } from "@/components/hr/DanhSachHr";
import { LoTrinhTheoViTri, type BoChiTiet, type ViecBo } from "@/components/hr/LoTrinhTheoViTri";
import { TieuDeTrang } from "@/components/ui/TieuDeTrang";
import { yeuCauQuyenSo } from "@/lib/quyen-nghiep-vu";
import { timMucHr } from "@/lib/hr-module";
import { dbHr } from "@/lib/hr-db";

/** Lộ trình thử việc mẫu: chọn vị trí để xem/sửa lộ trình riêng của vị trí đó (nạp từ sheet của Nhân sự);
 * "Mẫu chung" là 15 việc 4 giai đoạn cũ, dùng cho vị trí chưa có bộ. Đường dẫn này thay cho trang chung /hr/[ma]. */
export default async function TrangLoTrinhMau({ searchParams }: { searchParams: Promise<{ bo?: string }> }) {
  const muc = timMucHr("lo-trinh-thu-viec-mau");
  if (!muc) notFound();
  const { chiXem, xoa } = await yeuCauQuyenSo(muc.nhom);
  const { bo: boThamSo } = await searchParams;
  const db = dbHr();
  const { data: dsBo } = await db.from("onb_bo_lo_trinh").select("*").order("thu_tu").order("ten");
  const bo = (dsBo ?? []) as Record<string, unknown>[];
  const chonId = boThamSo === "chung" ? "chung" : bo.find((b) => b.id === boThamSo)?.id ?? bo.find((b) => b.hoat_dong)?.id ?? "chung";
  const luaChonBo = bo.map((b) => ({ id: b.id as string, ten: b.hoat_dong ? (b.ten as string) : `${b.ten as string} (đang tắt)` }));
  const tieuDe = (
    <TieuDeTrang
      tieuDe={muc.ten}
      phu={
        <>
          <Link href="/hr/onboarding" className="text-nhan-dam hover:underline">← Onboarding và thử việc</Link>
          <span className="mx-2 text-vien-dam">·</span>
          Mỗi vị trí một lộ trình từng ngày. Người mới có Vị trí khớp từ khoá của bộ sẽ nhận lộ trình đó, hạn = ngày bắt đầu + số ngày; vị trí chưa có bộ nhận mẫu chung.
        </>
      }
    />
  );

  if (chonId === "chung") {
    const [dong, nv, khoi] = await Promise.all([
      db.from(muc.bang).select("*").order(muc.sapXep.cot, { ascending: !muc.sapXep.giam }).limit(500),
      db.from("nhan_vien").select("id, ho_ten, ma_nhan_vien").neq("trang_thai", "Đã nghỉ").order("ho_ten"),
      db.from("khoi").select("id, ten").order("ten"),
    ]);
    return (
      <>
        {tieuDe}
        <LoTrinhTheoViTri dsBo={luaChonBo} chon="chung" bo={null} viec={[]} chiXem={chiXem} khongXoa={!xoa} />
        <div className="mt-6">
          <DanhSachHr
            muc={muc}
            dong={(dong.data ?? []) as never}
            nv={(nv.data ?? []).map((x) => ({ id: x.id, ten: x.ma_nhan_vien ? `${x.ho_ten} (${x.ma_nhan_vien})` : x.ho_ten }))}
            khoi={(khoi.data ?? []).map((x) => ({ id: x.id, ten: x.ten }))}
            chiXem={chiXem}
            khongXoa={!xoa}
          />
        </div>
      </>
    );
  }

  const b = bo.find((x) => x.id === chonId)!;
  const { data: viec } = await db.from("onb_bo_viec").select("*").eq("bo_id", chonId).order("thu_tu").order("han_ngay");
  const chiTiet: BoChiTiet = {
    id: b.id as string, ten: b.ten as string, tuKhoa: (b.tu_khoa as string[]) ?? [], boPhan: (b.bo_phan as string | null) ?? null,
    nguoiKem: (b.nguoi_kem as string | null) ?? null, huongDan: (b.huong_dan as string | null) ?? null, nguon: (b.nguon as string | null) ?? null,
    soNgay: b.so_ngay as number, hoatDong: b.hoat_dong as boolean,
  };
  const ds: ViecBo[] = (viec ?? []).map((v) => ({
    id: v.id, giaiDoan: v.giai_doan, ngayThu: v.ngay_thu, hanNgay: v.han_ngay, noiDung: v.noi_dung, ketQuaNop: v.ket_qua_nop,
    tieuChiDat: v.tieu_chi_dat, lamCung: v.lam_cung, chang: v.chang, thuTu: v.thu_tu, hoatDong: v.hoat_dong,
  }));
  return (
    <>
      {tieuDe}
      <LoTrinhTheoViTri dsBo={luaChonBo} chon={chonId as string} bo={chiTiet} viec={ds} chiXem={chiXem} khongXoa={!xoa} />
    </>
  );
}

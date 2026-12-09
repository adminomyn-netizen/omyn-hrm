export const dynamic = "force-dynamic";

import Link from "next/link";
import { notFound } from "next/navigation";
import { NutIn } from "@/components/luong/NutIn";
import { ODienTay } from "@/components/nhan-su/ODienTay";
import { yeuCauVaiTro } from "@/lib/auth";
import { dbHr } from "@/lib/hr-db";
import { luongChucDanhIn, mauHopDong, namHopDong, ngayGach, ngayThangNam, soHopDongIn, soNgayThuViec, soThangHopDong, soTienIn } from "@/lib/hop-dong-in";
import {
  CHUC_VU_MAC_DINH, CONG_TY, DAI_DIEN_MAC_DINH, HDLD_1_2, HDLD_1_4, HDLD_CAN_CU, HDLD_DIA_CHI, HDLD_DIEU_2_DEN_3_1, HDLD_LOI_DAN, HDLD_NOI_CAP_MAC_DINH, HDLD_SAU_MUC_LUONG,
  HDTV_CAN_CU, HDTV_DIA_CHI, HDTV_DIA_DIEM, HDTV_DIEN_THOAI, HDTV_DIEU_1_DAU, HDTV_DIEU_2_DEN_TIEN_LUONG, HDTV_LOI_DAN, HDTV_LUONG_KPI, HDTV_SAU_BANG_LUONG, HDTV_TOI_DA_THU_VIEC, MST, type Khoi,
} from "@/lib/mau-hop-dong-omyn";

type Hd = {
  id: string; nhan_vien_id: string | null; ten_nguoi_ky: string | null; loai: string; so_hop_dong: string | null; tu_ngay: string; den_ngay: string | null;
  chuc_danh: string | null; cong_viec: string | null; dia_diem_lam_viec: string | null; muc_luong: number | null; hinh_thuc_tra_luong: string | null; thoi_han_tra_luong: string | null;
  phu_cap: string | null; thoi_gio_lam_viec: string | null; dieu_khoan_khac: string | null; nguoi_dai_dien: string | null; chuc_danh_dai_dien: string | null; pham_vi: string | null;
};
type HoSo = { gioi_tinh: string | null; ngay_sinh: string | null; cccd: string | null; ngay_cap_cccd: string | null; noi_cap_cccd: string | null; dia_chi_thuong_tru: string | null; dia_chi_hien_tai: string | null; dien_thoai: string | null };

const CHO = <ODienTay />;

const KhoiChu = ({ ds }: { ds: Khoi[] }) => (
  <>
    {ds.map((b, i) =>
      b.k === "dieu" ? <h2 key={i} className="mt-5 text-[15px] font-semibold">{b.t}</h2>
      : b.k === "muc" ? <p key={i} className="mt-2 font-semibold">{b.t}</p>
      : <p key={i} className="mt-1.5 text-justify">{b.t}</p>,
    )}
  </>
);
const DongBang = ({ nhan, children }: { nhan: string; children: React.ReactNode }) => (
  <tr><td className="w-[34%] py-0.5 pr-2 align-top">{nhan}</td><td className="w-4 py-0.5 align-top">:</td><td className="py-0.5 align-top">{children}</td></tr>
);
const QuocHieu = ({ gach, dongNgay }: { gach: string; dongNgay?: string }) => (
  <div className="grid grid-cols-2 gap-4 text-center">
    <div className="font-semibold">{CONG_TY}</div>
    <div>
      <div className="font-semibold">CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</div>
      <div className="font-semibold">Độc lập – Tự do – Hạnh phúc</div>
      <div>{gach}</div>
      {dongNgay && <div className="mt-1 italic">{dongNgay}</div>}
    </div>
  </div>
);
const ChuKy = ({ nld, nsd, daiDien }: { nld: string; nsd: string; daiDien: string }) => (
  <div className="mt-8 grid grid-cols-2 gap-6 text-center">
    <div><div className="font-semibold">NGƯỜI LAO ĐỘNG</div><div className="italic">{nld}</div></div>
    <div><div className="font-semibold">NGƯỜI SỬ DỤNG LAO ĐỘNG</div><div className="italic">{nsd}</div><div className="mt-20 font-semibold">{daiDien.toLocaleUpperCase("vi-VN")}</div></div>
  </div>
);

/** Bản in hợp đồng theo hai mẫu Omyn áp dụng từ 01/12/2026: 'Thử việc' → Hợp đồng thử việc, loại khác → HĐLĐ. Câu chữ điều khoản giữ nguyên văn (mau-hop-dong-omyn.ts); chỉ chỗ trống điền từ sổ hợp đồng, hồ sơ cá nhân và lương thỏa thuận, thiếu thì chừa chấm điền tay. */
export default async function TrangInHopDong({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await yeuCauVaiTro(["admin", "ky_thuat"]);
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const db = dbHr();
  const { data } = await db.from("hop_dong_lao_dong").select("*").eq("id", id).maybeSingle();
  if (!data) notFound();
  const h = data as Hd;
  const [nvRes, hsRes, ttRes] = await Promise.all([
    h.nhan_vien_id ? db.from("nhan_vien").select("ho_ten, chuc_danh").eq("id", h.nhan_vien_id).maybeSingle() : Promise.resolve({ data: null }),
    h.nhan_vien_id ? db.from("ho_so_ca_nhan").select("gioi_tinh, ngay_sinh, cccd, ngay_cap_cccd, noi_cap_cccd, dia_chi_thuong_tru, dia_chi_hien_tai, dien_thoai").eq("nhan_vien_id", h.nhan_vien_id).maybeSingle() : Promise.resolve({ data: null }),
    h.nhan_vien_id ? db.from("luong_thoa_thuan").select("luong_thoa_thuan, ty_le_kpi").eq("nhan_vien_id", h.nhan_vien_id).maybeSingle() : Promise.resolve({ data: null }),
  ]);
  const nv = nvRes.data as { ho_ten: string; chuc_danh: string | null } | null;
  const hs = (hsRes.data ?? {}) as Partial<HoSo>;
  const tt = ttRes.data as { luong_thoa_thuan: number; ty_le_kpi: number } | null;
  const ten = nv?.ho_ten || h.ten_nguoi_ky || "";
  const chucDanh = h.chuc_danh || nv?.chuc_danh || "";
  const c = (v: string | null | undefined) => v || CHO;
  const daiDien = h.nguoi_dai_dien?.trim() || DAI_DIEN_MAC_DINH;
  const chucVu = h.chuc_danh_dai_dien?.trim() || CHUC_VU_MAC_DINH;
  const lcd = luongChucDanhIn(tt, h.muc_luong);
  const mau = mauHopDong(h.loai);
  const so = soHopDongIn(h.so_hop_dong, h.loai, h.tu_ngay);
  const khongIn = [h.cong_viec && "Công việc", h.dia_diem_lam_viec && "Địa điểm", h.hinh_thuc_tra_luong && "Hình thức trả lương", h.thoi_han_tra_luong && "Thời hạn trả lương", h.phu_cap && "Phụ cấp", h.thoi_gio_lam_viec && "Thời giờ làm việc", h.dieu_khoan_khac && "Điều khoản khác"].filter(Boolean);

  return (
    <div className="mx-auto max-w-[780px]">
      <div className="khong-in mb-4 flex flex-wrap items-center justify-between gap-2">
        <Link href="/hr/hop-dong-lao-dong" className="text-[14px] text-nhan-dam hover:underline">← Sổ hợp đồng lao động</Link>
        <NutIn />
      </div>
      <p className="khong-in mb-4 rounded-nho bg-canh-bao-nen px-3 py-2.5 text-[13px] text-canh-bao">
        Mẫu {mau === "hdtv" ? "Hợp đồng thử việc" : "Hợp đồng lao động"} Omyn áp dụng từ 01/12/2026, điều khoản giữ nguyên văn. Chỗ còn dấu chấm là chưa có dữ liệu: bấm vào gõ tay ngay trên trang rồi in (chữ gõ tay không lưu lại), hoặc bổ sung ở sổ hợp đồng, hồ sơ cá nhân. Lương chức danh lấy theo mức lương điền trên hợp đồng; hợp đồng chưa điền thì lấy theo lương thỏa thuận hiện tại.
        {khongIn.length > 0 && ` Mẫu mới không có chỗ in các ô đã nhập: ${khongIn.join(", ")}.`}
      </p>
      <article className="the-noi p-8 text-[15px] leading-relaxed text-muc">
        {mau === "hdld" ? (
          <>
            <QuocHieu gach="---***---" />
            <p className="mt-4 text-right italic">Hà Nội, {ngayThangNam(h.tu_ngay, "Ngày")}</p>
            <div className="mt-4 text-center">
              <h1 className="chu-tieu-de text-[20px] font-semibold">HỢP ĐỒNG LAO ĐỘNG</h1>
              <p className="mt-1">Số: {so}</p>
            </div>
            <div className="mt-4 italic">{HDLD_CAN_CU.map((t) => <p key={t} className="mt-1 text-justify">{t}</p>)}</div>
            <p className="mt-3">Hôm nay, {ngayThangNam(h.tu_ngay)} tại Văn phòng Công ty Cổ phần Omyn Cosmetics, chúng tôi gồm:</p>

            <p className="mt-3 font-semibold">BÊN A: NGƯỜI SỬ DỤNG LAO ĐỘNG: {CONG_TY}</p>
            <table className="mt-1 w-full"><tbody>
              <DongBang nhan="Mã số doanh nghiệp">{MST}</DongBang>
              <DongBang nhan="Địa chỉ">{HDLD_DIA_CHI}</DongBang>
              <DongBang nhan="Đại diện Ông/Bà">{daiDien}</DongBang>
              <DongBang nhan="Chức vụ">{chucVu}</DongBang>
            </tbody></table>
            <p className="mt-1 italic">(Sau đây gọi tắt là Công ty)</p>

            <p className="mt-3 font-semibold">BÊN B. NGƯỜI LAO ĐỘNG</p>
            <table className="mt-1 w-full"><tbody>
              <DongBang nhan="Họ tên">{c(ten)}</DongBang>
              <DongBang nhan="Ngày sinh">{c(ngayGach(hs.ngay_sinh))} Giới tính: {c(hs.gioi_tinh)}</DongBang>
              <DongBang nhan="Số CCCD">{c(hs.cccd)} Ngày cấp: {c(ngayGach(hs.ngay_cap_cccd))}</DongBang>
              <DongBang nhan="Nơi cấp">{hs.noi_cap_cccd || HDLD_NOI_CAP_MAC_DINH}</DongBang>
              <DongBang nhan="Địa chỉ thường trú">{c(hs.dia_chi_thuong_tru)}</DongBang>
              <DongBang nhan="Số điện thoại">{c(hs.dien_thoai)}</DongBang>
            </tbody></table>
            <p className="mt-1 italic">(Sau đây gọi tắt là Người lao động)</p>
            <p className="mt-3 text-justify">{HDLD_LOI_DAN}</p>

            <h2 className="mt-5 text-[15px] font-semibold">ĐIỀU 1. THỜI HẠN VÀ CÔNG VIỆC</h2>
            {h.loai === "Không xác định thời hạn" ? (
              <>
                <p className="mt-1.5">1.1. Loại hợp đồng: Hợp đồng lao động không xác định thời hạn.</p>
                <p className="mt-1.5">Thời hạn hợp đồng: Từ ngày {c(ngayGach(h.tu_ngay))}</p>
              </>
            ) : (
              <>
                <p className="mt-1.5">1.1. Loại hợp đồng: Hợp đồng lao động xác định thời hạn {soThangHopDong(h.tu_ngay, h.den_ngay) ?? "……"} tháng.</p>
                <p className="mt-1.5">Thời hạn hợp đồng: Từ ngày {c(ngayGach(h.tu_ngay))} đến hết ngày {c(ngayGach(h.den_ngay))}</p>
              </>
            )}
            <p className="mt-1.5 text-justify">{HDLD_1_2}</p>
            <p className="mt-1.5">1.3. Vị trí công việc: {c(chucDanh)}</p>
            <p className="mt-1.5 text-justify">{HDLD_1_4}</p>
            <KhoiChu ds={HDLD_DIEU_2_DEN_3_1} />
            <p className="mt-1.5">a) Mức lương chức danh: {lcd != null ? soTienIn(lcd) : CHO} đồng/tháng.</p>
            <KhoiChu ds={HDLD_SAU_MUC_LUONG} />
            <ChuKy nld="(Ký và ghi rõ họ tên)" nsd="(Ký, ghi rõ họ tên và đóng dấu)" daiDien={daiDien} />
          </>
        ) : (
          <>
            <QuocHieu gach="--------o0o--------" dongNgay={`Hà Nội, ${ngayThangNam(h.tu_ngay)}`} />
            <div className="mt-4 italic">{HDTV_CAN_CU.map((t) => <p key={t} className="mt-1">{t}</p>)}</div>
            <div className="mt-4 text-center">
              <h1 className="chu-tieu-de text-[20px] font-semibold">HỢP ĐỒNG THỬ VIỆC</h1>
              <p className="mt-1">Số: {so}</p>
            </div>
            <p className="mt-3">Chúng tôi gồm:</p>
            <p className="mt-3 font-semibold">1. BÊN A : {CONG_TY}</p>
            <p className="mt-1">Mã số DN : {MST}</p>
            <p className="mt-1">Địa chỉ : {HDTV_DIA_CHI}</p>
            <p className="mt-1">Đại diện : {daiDien === DAI_DIEN_MAC_DINH ? `Bà ${daiDien}` : daiDien} Chức vụ: {chucVu}</p>
            <p className="mt-1">Điện thoại : {HDTV_DIEN_THOAI}</p>
            <p className="mt-1 italic">(Sau đây gọi là hoặc “Người sử dụng lao động” hoặc “Công ty”)</p>

            <p className="mt-3"><span className="font-semibold">BÊN B : {hs.gioi_tinh === "Nam" ? "ÔNG" : hs.gioi_tinh === "Nữ" ? "BÀ" : "ÔNG/BÀ"}{ten ? ` ${ten.toLocaleUpperCase("vi-VN")}` : CHO}</span> Quốc tịch: Việt Nam Giới tính: {c(hs.gioi_tinh)}</p>
            <p className="mt-1">Sinh ngày : {c(ngayGach(hs.ngay_sinh))}</p>
            <p className="mt-1">Thường trú tại : {c(hs.dia_chi_thuong_tru)}</p>
            <p className="mt-1">Hiện ở : {c(hs.dia_chi_hien_tai)}</p>
            <p className="mt-1">Số CCCD : {c(hs.cccd)} cấp ngày: {c(ngayGach(hs.ngay_cap_cccd))} bởi {c(hs.noi_cap_cccd)}</p>
            <p className="mt-1">Điện thoại : {c(hs.dien_thoai)}</p>
            <p className="mt-1 italic">(Sau đây gọi là “Người lao động”)</p>
            <p className="mt-3 text-justify">{HDTV_LOI_DAN}</p>

            <KhoiChu ds={HDTV_DIEU_1_DAU} />
            <p className="mt-1.5 text-justify">
              Thời gian thử việc: {soNgayThuViec(h.tu_ngay, h.den_ngay) ?? "….."} ngày, kể từ ngày {ngayGach(h.tu_ngay) ?? `……/…/${namHopDong(h.tu_ngay)}`} đến ngày {ngayGach(h.den_ngay) ?? `………/……/${namHopDong(h.tu_ngay)}`} (bao gồm cả hai ngày này). {HDTV_TOI_DA_THU_VIEC}
            </p>
            <p className="mt-1.5">Vị trí: {c(chucDanh)}</p>
            <p className="mt-1.5">Phòng/ban: {CHO}</p>
            <p className="mt-1.5 text-justify">{HDTV_DIA_DIEM}</p>
            <KhoiChu ds={HDTV_DIEU_2_DEN_TIEN_LUONG} />
            <table className="mx-auto mt-2 border-collapse"><tbody>
              <tr><td className="border border-vien px-3 py-1">Lương chức danh:</td><td className="border border-vien px-3 py-1">{lcd != null ? soTienIn(lcd) : CHO} VNĐ/tháng</td></tr>
              <tr><td className="border border-vien px-3 py-1">Lương KPI:</td><td className="border border-vien px-3 py-1">{HDTV_LUONG_KPI}</td></tr>
            </tbody></table>
            <KhoiChu ds={HDTV_SAU_BANG_LUONG} />
            <ChuKy nld="(Ký/ghi rõ họ tên)" nsd="(Ký/ghi rõ họ tên & đóng dấu)" daiDien={daiDien} />
          </>
        )}
      </article>
    </div>
  );
}

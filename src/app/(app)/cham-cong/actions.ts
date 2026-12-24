"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { coVaiTro, layNguoiDungHienTai } from "@/lib/auth";
import { layHoSoChamCong, ngayHomNayHCM, gioHienTaiHCM, layViTriChamCong, layBanKinhRieng } from "@/lib/data";
import { BAN_KINH_CHAM_CONG_M, TOI_DA_MANG_VAN_PHONG, kiemViTri, khoaMang, khoangCachMet, toaDoHopLe, trongMangVanPhong, type CauHinhViTri, type KetQuaViTri } from "@/lib/dinh-vi";
import { createAdminClient } from "@/lib/supabase/admin";
import { dbHr } from "@/lib/hr-db";
import { GIO_COI_LA_DI_MUON } from "@/lib/don-tu";


const KHONG_CAN = "Chức vụ của bạn không phải chấm công.";

/** Mã hồ sơ của người đang đăng nhập; `loi` khi chưa gắn hồ sơ hoặc thuộc nhóm không phải chấm công. */
async function nhanVienIdCuaToi(): Promise<{ id: string } | { loi: string }> {
  const nguoiDung = await layNguoiDungHienTai();
  if (!nguoiDung) return { loi: "Bạn chưa đăng nhập." };
  const hs = await layHoSoChamCong(nguoiDung.id, nguoiDung.vaiTro);
  if (!hs.canChamCong) return { loi: KHONG_CAN };
  if (!hs.nhanVienId) return { loi: "Tài khoản của bạn chưa gắn với hồ sơ nhân sự nào." };
  return { id: hs.nhanVienId };
}

/** Loại thiết bị rút gọn từ User-Agent (để biết có phải trình duyệt trong Zalo/Facebook, hay máy tính). Không lưu toàn bộ chuỗi. */
function loaiThietBi(ua: string): string {
  const dt = /iPhone|iPad|Android/i.test(ua) ? "dien thoai" : "may tinh";
  const trong = /Zalo/i.test(ua) ? "trong Zalo" : /FBAN|FBAV|FB_IAB/i.test(ua) ? "trong Facebook" : /Lark|Feishu/i.test(ua) ? "trong Lark" : "";
  return `${dt}${trong ? ` ${trong}` : ""}`.slice(0, 60);
}

/** Địa chỉ IP người dùng do Vercel gắn vào yêu cầu (trình duyệt không tự sửa được). */
async function ipNguoiDung(): Promise<string | null> {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0].trim() || h.get("x-real-ip") || null;
}

/** Đang dùng wifi văn phòng thì cho chấm, không cần GPS (GPS trong nhà lệch thất thường); không thì kiểm GPS như cũ. */
async function kiemChoCham(cau: CauHinhViTri, toaDo: unknown, banKinhRieng: number | null): Promise<KetQuaViTri> {
  if (cau.daXacNhan && trongMangVanPhong(await ipNguoiDung(), cau.mangVanPhong)) {
    return { ok: true, khoangCachM: toaDoHopLe(toaDo) ? Math.round(khoangCachMet(cau, toaDo)) : null };
  }
  return kiemViTri(cau, toaDo, banKinhRieng);
}

/** Ghi lại lần chấm công bị từ chối để còn truy ra nguyên nhân. Ghi lỗi thì bỏ qua, không làm hỏng việc chấm công. KHÔNG lưu toạ độ. */
async function ghiLanLoi(nhanVienId: string, loai: "vao" | "ra", vt: Extract<KetQuaViTri, { ok: false }>, toaDo: unknown, loiGps: unknown, banKinhM: number) {
  try {
    const ua = (await headers()).get("user-agent") ?? "";
    const co = toaDoHopLe(toaDo);
    await dbHr().from("cham_cong_lan_loi").insert({
      nhan_vien_id: nhanVienId,
      loai,
      ly_do: vt.loi.slice(0, 300),
      khoang_cach_m: vt.khoangCachM ?? null,
      do_chinh_xac_m: co && toaDo.doChinhXac !== null ? Math.round(toaDo.doChinhXac) : null,
      ban_kinh_m: banKinhM,
      co_toa_do: co,
      loi_gps: typeof loiGps === "string" && loiGps ? loiGps.slice(0, 200) : null,
      thiet_bi: loaiThietBi(ua),
      mang: khoaMang(await ipNguoiDung()),
    });
  } catch {
    /* ghi nhật ký thất bại thì thôi */
  }
}

/** Vị trí gửi từ trình duyệt (GPS của điện thoại/máy tính). Quá bán kính quanh văn phòng thì không cho chấm. */
export async function chamCongVao(toaDo: unknown, loiGps?: string) {
  const ket = await nhanVienIdCuaToi();
  if ("loi" in ket) return { loi: ket.loi };
  const nhanVienId = ket.id;
  const cau = await layViTriChamCong();
  const banKinhRieng = await layBanKinhRieng(nhanVienId);
  const vt = await kiemChoCham(cau, toaDo, banKinhRieng);
  if (!vt.ok) {
    await ghiLanLoi(nhanVienId, "vao", vt, toaDo, loiGps, Math.max(cau.banKinhM, banKinhRieng ?? 0));
    return { loi: vt.loi, ngoaiVung: !!vt.ngoaiVung };
  }

  const gio = gioHienTaiHCM();
  const supabase = createAdminClient();
  const { error } = await supabase.from("cham_cong").upsert(
    {
      nhan_vien_id: nhanVienId,
      ngay: ngayHomNayHCM(),
      gio_vao: gio,
      trang_thai: gio <= GIO_COI_LA_DI_MUON ? "Đúng giờ" : "Đi muộn",
      khoang_cach_vao_m: vt.khoangCachM,
    },
    { onConflict: "nhan_vien_id,ngay" },
  );
  if (error) return { loi: error.message };

  revalidatePath("/cham-cong");
  return {};
}

export async function chamCongRa(toaDo: unknown, loiGps?: string) {
  const ket = await nhanVienIdCuaToi();
  if ("loi" in ket) return { loi: ket.loi };
  const nhanVienId = ket.id;
  const cau = await layViTriChamCong();
  const banKinhRieng = await layBanKinhRieng(nhanVienId);
  const vt = await kiemChoCham(cau, toaDo, banKinhRieng);
  if (!vt.ok) {
    await ghiLanLoi(nhanVienId, "ra", vt, toaDo, loiGps, Math.max(cau.banKinhM, banKinhRieng ?? 0));
    return { loi: vt.loi, ngoaiVung: !!vt.ngoaiVung };
  }

  const supabase = createAdminClient();
  const homNay = ngayHomNayHCM();

  const { data: daCo } = await supabase
    .from("cham_cong")
    .select("id")
    .eq("nhan_vien_id", nhanVienId)
    .eq("ngay", homNay)
    .maybeSingle();
  if (!daCo) return { loi: "Bạn chưa chấm công vào hôm nay." };

  const { error } = await supabase
    .from("cham_cong")
    .update({ gio_ra: gioHienTaiHCM(), khoang_cach_ra_m: vt.khoangCachM })
    .eq("nhan_vien_id", nhanVienId)
    .eq("ngay", homNay);
  if (error) return { loi: error.message };

  revalidatePath("/cham-cong");
  return {};
}

/** Chốt vị trí văn phòng = chỗ người bấm đang đứng (Quản trị/Kỹ thuật). Cần GPS đủ chính xác (≤ 50 m); chốt xong bán kính chấm công về đúng 30 m (chị Lâm chốt 31/10/2026: GPS không quá 30 m). Hạ 30 m làm CÙNG LÚC với chốt toạ độ vì điểm cũ lệch văn phòng ~250 m: hạ trước thì cả công ty bị chặn. */
export async function datViTriChamCong(toaDo: unknown): Promise<{ ok?: true; loi?: string }> {
  if (!(await coVaiTro(["admin", "ky_thuat"]))) return { loi: "Chỉ Quản trị và Kỹ thuật mới đặt được vị trí chấm công." };
  if (!toaDoHopLe(toaDo)) return { loi: "Chưa lấy được vị trí. Bật định vị (GPS) cho trình duyệt rồi thử lại." };
  if (toaDo.doChinhXac === null || toaDo.doChinhXac > 50) return { loi: `Định vị sai lệch ${toaDo.doChinhXac === null ? "chưa rõ" : `khoảng ${Math.round(toaDo.doChinhXac)} m`}, chưa đủ chính xác để chốt vị trí (cần ≤ 50 m). Ra chỗ thoáng hoặc bật "vị trí chính xác" rồi thử lại.` };
  const nguoi = await layNguoiDungHienTai();
  const { error } = await createAdminClient().from("vi_tri_cham_cong").update({ vi_do: toaDo.viDo, kinh_do: toaDo.kinhDo, ban_kinh_m: BAN_KINH_CHAM_CONG_M, da_xac_nhan: true, cap_nhat_luc: new Date().toISOString(), cap_nhat_boi: nguoi?.id ?? null }).eq("id", 1);
  if (error) return { loi: "Chưa lưu được vị trí. Thử lại sau." };
  revalidatePath("/cham-cong");
  return { ok: true };
}

/** Tạm tắt khoá vị trí (ai cũng chấm công được ở mọi nơi) cho tới khi đặt lại vị trí. */
export async function tatKhoaViTri(): Promise<{ ok?: true; loi?: string }> {
  if (!(await coVaiTro(["admin", "ky_thuat"]))) return { loi: "Chỉ Quản trị và Kỹ thuật mới tắt được khoá vị trí." };
  const nguoi = await layNguoiDungHienTai();
  const { error } = await createAdminClient().from("vi_tri_cham_cong").update({ da_xac_nhan: false, cap_nhat_luc: new Date().toISOString(), cap_nhat_boi: nguoi?.id ?? null }).eq("id", 1);
  if (error) return { loi: "Chưa lưu được. Thử lại sau." };
  revalidatePath("/cham-cong");
  return { ok: true };
}

/** Lưu mạng đang dùng làm mạng văn phòng (Quản trị/Kỹ thuật bấm khi đang ngồi ở văn phòng, bắt wifi công ty). Giữ tối đa vài mạng gần nhất. */
export async function luuMangVanPhong(): Promise<{ ok?: true; loi?: string }> {
  if (!(await coVaiTro(["admin", "ky_thuat"]))) return { loi: "Chỉ Quản trị và Kỹ thuật mới lưu được mạng văn phòng." };
  const khoa = khoaMang(await ipNguoiDung());
  if (!khoa) return { loi: "Chưa nhận ra mạng bạn đang dùng. Thử lại sau." };
  const cau = await layViTriChamCong();
  const truoc = cau.mangVanPhong ?? [];
  if (truoc.includes(khoa)) return { ok: true };
  const sau = [...truoc, khoa].slice(-TOI_DA_MANG_VAN_PHONG);
  return capNhatMang(truoc, sau, "THEM_MANG");
}

/** Thêm một mạng lấy từ nhật ký chấm công bị chặn (vd modem văn phòng vừa đổi địa chỉ): Quản trị xác nhận đó là wifi văn phòng. Chỉ nhận mạng có thật trong nhật ký 14 ngày gần nhất. */
export async function luuMangTuLanLoi(khoa: string): Promise<{ ok?: true; loi?: string }> {
  if (!(await coVaiTro(["admin", "ky_thuat"]))) return { loi: "Chỉ Quản trị và Kỹ thuật mới lưu được mạng văn phòng." };
  const k = khoaMang(khoa);
  if (!k) return { loi: "Mạng không hợp lệ." };
  const tu = new Date(Date.now() - 14 * 86_400_000).toISOString();
  const { data } = await dbHr().from("cham_cong_lan_loi").select("id").eq("mang", k).gte("tao_luc", tu).limit(1);
  if (!data?.length) return { loi: "Không thấy mạng này trong các lần chấm công bị chặn gần đây." };
  const truoc = (await layViTriChamCong()).mangVanPhong ?? [];
  if (truoc.includes(k)) return { ok: true };
  return capNhatMang(truoc, [...truoc, k].slice(-TOI_DA_MANG_VAN_PHONG), "THEM_MANG");
}

/** Bỏ một mạng khỏi danh sách mạng văn phòng. */
export async function boMangVanPhong(khoa: string): Promise<{ ok?: true; loi?: string }> {
  if (!(await coVaiTro(["admin", "ky_thuat"]))) return { loi: "Chỉ Quản trị và Kỹ thuật mới sửa được mạng văn phòng." };
  const truoc = (await layViTriChamCong()).mangVanPhong ?? [];
  if (!truoc.includes(khoa)) return { ok: true };
  return capNhatMang(truoc, truoc.filter((x) => x !== khoa), "BO_MANG");
}

async function capNhatMang(truoc: string[], sau: string[], hanhDong: string): Promise<{ ok?: true; loi?: string }> {
  const nguoi = await layNguoiDungHienTai();
  const db = createAdminClient();
  const { error } = await db.from("vi_tri_cham_cong").update({ mang_van_phong: sau, cap_nhat_luc: new Date().toISOString(), cap_nhat_boi: nguoi?.id ?? null }).eq("id", 1);
  if (error) return { loi: "Chưa lưu được. Thử lại sau." };
  await db.from("nhat_ky").insert({ nguoi_thuc_hien: nguoi?.id ?? null, bang: "vi_tri_cham_cong", hanh_dong: hanhDong, ban_ghi: "1", truoc: { mang_van_phong: truoc }, sau: { mang_van_phong: sau, nguoi: nguoi?.hoTen ?? null } });
  revalidatePath("/cham-cong");
  return { ok: true };
}

/** Khoảng cách (m) từ một toạ độ tới văn phòng đang lưu — để Quản trị xem trước khi chốt vị trí mới. */
export async function khoangCachToiVanPhong(toaDo: unknown): Promise<{ met?: number; loi?: string }> {
  if (!(await coVaiTro(["admin", "ky_thuat"]))) return { loi: "Không có quyền." };
  if (!toaDoHopLe(toaDo)) return { loi: "Toạ độ không hợp lệ." };
  const cau = await layViTriChamCong();
  return { met: Math.round(khoangCachMet(cau, toaDo)) };
}

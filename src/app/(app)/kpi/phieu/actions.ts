"use server";

import { revalidatePath } from "next/cache";
import { dbHr } from "@/lib/hr-db";
import { thangNhapHopLe } from "@/lib/kpi";
import { homNayHcm } from "@/lib/kpi-data";
import { docSoNgay, docSoViec, tinhPhieu, type TrangThaiPhieu } from "@/lib/kpi-phieu";
import { docLuongThang, docPhieu, quyenPhieu } from "@/lib/kpi-phieu-data";
import { dongBoKpiVaoLuong } from "@/lib/luong/kpi-vao-luong";

export type KetQuaPhieu = { loi?: string; ok?: string };

const UUID = /^[0-9a-f-]{36}$/i;
const chuoi = (fd: FormData, k: string, toiDa = 2000) => String(fd.get(k) ?? "").trim().slice(0, toiDa);
const lamMoi = (thang: string, nvId: string) => {
  revalidatePath("/kpi/phieu");
  revalidatePath(`/kpi/phieu/${thang}/${nvId}`);
  revalidatePath("/kpi/thang");
  revalidatePath(`/nhan-su/${nvId}`);
};

/** Kiểm chung: mã người, tháng (tháng này hoặc 2 tháng trước), cơ chế theo số việc có chỉ tiêu. */
async function chuanBi(fd: FormData) {
  const nvId = chuoi(fd, "nhan_vien_id", 40), thang = chuoi(fd, "thang", 7);
  if (!UUID.test(nvId)) return { loi: "Thiếu người được đánh giá." } as const;
  if (!thangNhapHopLe(thang, homNayHcm())) return { loi: "Chỉ kê và chấm phiếu của tháng này hoặc 2 tháng trước." } as const;
  const q = await quyenPhieu(nvId);
  if (!q.nguoi || !q.coChe || q.coChe.cachTinh !== "so_viec" || q.coChe.nhom.length === 0) return { loi: "Người này chưa có cơ chế KPI chấm theo số việc." } as const;
  const phieu = await docPhieu(nvId, thang);
  return { nvId, thang, q, coChe: q.coChe, phieu } as const;
}

/** Người lao động tự kê phiếu của CHÍNH MÌNH (lưu nháp hoặc nộp). Chỉ khi phiếu chưa có, đang kê hoặc đã nộp (chưa chấm). */
export async function luuPhieuNguoiLaoDong(fd: FormData): Promise<KetQuaPhieu> {
  const cb = await chuanBi(fd);
  if ("loi" in cb) return { loi: cb.loi };
  const { nvId, thang, q, coChe, phieu } = cb;
  if (!q.laChinhMinh) return { loi: "Chỉ người lao động tự kê phiếu của mình." };
  if (phieu && phieu.trangThai !== "nhap" && phieu.trangThai !== "da_nop") return { loi: "Phiếu đã được chấm nên không sửa phần tự kê được nữa." };
  const nop = chuoi(fd, "hanh_dong", 10) === "nop";

  const dong = [];
  for (const h of coChe.nhom) {
    const kps = fd.get(`tu_kps|${h.id}`) === "1";
    const phai = kps ? 0 : docSoViec(chuoi(fd, `tu_phai_lam|${h.id}`, 6));
    const dat = kps ? 0 : docSoViec(chuoi(fd, `tu_dat|${h.id}`, 6));
    if (Number.isNaN(phai) || Number.isNaN(dat)) return { loi: `Chỉ tiêu “${h.ten}”: số việc là số nguyên từ 0 đến 9999.` };
    if (phai != null && dat != null && dat > phai) return { loi: `Chỉ tiêu “${h.ten}”: việc đạt không được nhiều hơn việc phải làm.` };
    if (nop && !kps && !(phai != null && phai > 0 && dat != null)) return { loi: `Chỉ tiêu “${h.ten}”: ghi đủ việc phải làm và việc đạt, hoặc đánh dấu “không phát sinh”.` };
    dong.push({ nhom_id: h.id, ty_trong: h.tyTrong, tu_phai_lam: phai, tu_dat: dat, tu_khong_phat_sinh: kps, minh_chung: chuoi(fd, `minh_chung|${h.id}`, 2000) || null });
  }
  const db = dbHr();
  const bay = new Date().toISOString();
  const trangThai: TrangThaiPhieu = nop || phieu?.trangThai === "da_nop" ? "da_nop" : "nhap";
  const dauPhieu = { nhan_vien_id: nvId, co_che_id: coChe.id, thang: `${thang}-01`, trang_thai: trangThai, ghi_chu_nv: chuoi(fd, "ghi_chu_nv") || null, cap_nhat_luc: bay, ...(nop ? { nop_luc: bay } : {}) };
  let phieuId = phieu?.id;
  if (phieuId) {
    const { data, error } = await db.from("kpi_phieu_thang").update(dauPhieu).eq("id", phieuId).in("trang_thai", ["nhap", "da_nop"]).select("id");
    if (error || !data?.length) return { loi: "Phiếu vừa được chấm hoặc đổi ở nơi khác. Tải lại trang." };
  } else {
    const { data, error } = await db.from("kpi_phieu_thang").insert(dauPhieu).select("id").single();
    if (error || !data) return { loi: "Chưa lưu được phiếu. Thử lại sau ít phút." };
    phieuId = (data as { id: string }).id;
  }
  const { error } = await db.from("kpi_phieu_dong").upsert(dong.map((d) => ({ ...d, phieu_id: phieuId, cap_nhat_luc: bay })), { onConflict: "phieu_id,nhom_id" });
  if (error) return { loi: "Chưa lưu được các dòng của phiếu. Thử lại sau ít phút." };
  lamMoi(thang, nvId);
  return { ok: nop ? "Đã nộp phiếu. Người chấm sẽ đối chiếu và chấm." : "Đã lưu nháp." };
}

/** Người chấm (Ban lãnh đạo / trưởng phòng trực tiếp, không phải chính người đó) đối chiếu, chấm số việc chính thức, xác nhận "không phát sinh",
 * ghi ngày thực tế / chuẩn; `hanh_dong=chot` thì chốt luôn (chỉ khi đã chấm, đủ mọi chỉ tiêu). Chốt xong: ghi điểm vào kpi_cham_thang để
 * xếp hạng/hành trình dùng chung, và đưa % hoàn thành KPI vào dòng lương cùng tháng (kỳ còn sửa được). */
export async function chamPhieu(fd: FormData): Promise<KetQuaPhieu> {
  const cb = await chuanBi(fd);
  if ("loi" in cb) return { loi: cb.loi };
  const { nvId, thang, q, coChe, phieu } = cb;
  if (!q.chamDuoc) return { loi: "Bạn không có quyền chấm phiếu này (không ai tự chấm phiếu của mình)." };
  if (!phieu || phieu.trangThai === "nhap") return { loi: "Người lao động chưa nộp phiếu." };
  if (phieu.trangThai === "da_chot") return { loi: "Phiếu đã chốt. Muốn sửa thì mở lại phiếu trước." };
  const chot = chuoi(fd, "hanh_dong", 10) === "chot";
  if (chot && phieu.trangThai !== "da_cham") return { loi: "Lưu kết quả chấm trước, rồi mới chốt." };

  const dong = [];
  for (const h of coChe.nhom) {
    const kps = fd.get(`kps|${h.id}`) === "1";
    const phai = kps ? 0 : docSoViec(chuoi(fd, `phai_lam|${h.id}`, 6));
    const dat = kps ? 0 : docSoViec(chuoi(fd, `dat|${h.id}`, 6));
    if (Number.isNaN(phai) || Number.isNaN(dat)) return { loi: `Chỉ tiêu “${h.ten}”: số việc là số nguyên từ 0 đến 9999.` };
    if (phai != null && dat != null && dat > phai) return { loi: `Chỉ tiêu “${h.ten}”: việc đạt không được nhiều hơn việc phải làm.` };
    const cu = phieu.dong.find((d) => d.nhomId === h.id);
    dong.push({ nhomId: h.id, ten: h.ten, tyTrong: cu?.tyTrong ?? h.tyTrong, phaiLam: phai, dat, khongPhatSinh: kps });
  }
  const thucTe = docSoNgay(chuoi(fd, "ngay_thuc_te", 6)), chuan = docSoNgay(chuoi(fd, "ngay_chuan", 6));
  if (Number.isNaN(thucTe) || Number.isNaN(chuan)) return { loi: "Số ngày làm việc là số từ 0 đến 31, bước 0,5." };
  if ((thucTe == null) !== (chuan == null)) return { loi: "Ghi cả ngày làm việc thực tế và ngày tiêu chuẩn, hoặc để trống cả hai." };
  if (chuan != null && thucTe != null && (chuan <= 0 || thucTe > chuan)) return { loi: "Ngày thực tế không được nhiều hơn ngày tiêu chuẩn; ngày tiêu chuẩn phải lớn hơn 0." };

  const luongThang = await docLuongThang(nvId, thang);
  const kq = tinhPhieu(dong, { luong: luongThang.luong, quyPt: coChe.quyKpiPt, nguong: coChe.nguongHuongPt, thucTe, chuan });
  if (chot) {
    const thieu = dong.filter((_, i) => !kq.dong[i].xong).map((d) => d.ten);
    if (thieu.length) return { loi: `Chưa chốt được: chỉ tiêu ${thieu.join(", ")} chưa có số việc phải làm (hoặc chưa xác nhận không phát sinh).` };
    if (luongThang.luong == null) return { loi: "Người này chưa có thỏa thuận lương nên chưa tính được KPI thực nhận." };
  }

  const db = dbHr();
  const bay = new Date().toISOString();
  const { error: e1 } = await db.from("kpi_phieu_dong").upsert(dong.map((d, i) => ({
    phieu_id: phieu.id, nhom_id: d.nhomId, ty_trong: d.tyTrong, phai_lam: d.phaiLam, dat: d.dat, khong_phat_sinh: d.khongPhatSinh, ty_le_dat: kq.dong[i].tyLeDat, cap_nhat_luc: bay,
  })), { onConflict: "phieu_id,nhom_id" });
  if (e1) return { loi: "Chưa lưu được kết quả chấm. Thử lại sau ít phút." };
  const { data: doi, error: e2 } = await db.from("kpi_phieu_thang").update({
    trang_thai: chot ? "da_chot" : "da_cham", ngay_thuc_te: thucTe, ngay_chuan: chuan, luong_thoa_thuan: luongThang.luong, quy_kpi_pt: coChe.quyKpiPt,
    ty_le_huong: kq.du ? kq.tyLeHuong : null, kpi_thuc_nhan: kq.du ? kq.kpiThucNhan : null, ghi_chu_nguoi_cham: chuoi(fd, "ghi_chu_nguoi_cham") || null,
    cham_luc: bay, nguoi_cham: q.userId, cap_nhat_luc: bay, ...(chot ? { chot_luc: bay, nguoi_chot: q.userId } : {}),
  }).eq("id", phieu.id).in("trang_thai", chot ? ["da_cham"] : ["da_nop", "da_cham"]).select("id");
  if (e2 || !doi?.length) return { loi: "Phiếu vừa đổi trạng thái ở nơi khác. Tải lại trang." };
  if (!chot) {
    lamMoi(thang, nvId);
    return { ok: kq.du ? "Đã lưu kết quả chấm. Hai bên thống nhất rồi bấm Chốt kết quả." : "Đã lưu. Còn chỉ tiêu chưa đủ số để chốt." };
  }

  // Ghi điểm từng nhóm (% hoàn thành) để các màn KPI theo vị trí / hành trình nhân sự dùng chung.
  const { error: e3 } = await db.from("kpi_cham_thang").upsert(dong.map((d) => ({
    nhan_vien_id: nvId, nhom_id: d.nhomId, thang: `${thang}-01`, ty_trong: d.tyTrong, nguoi_cham: q.userId, cap_nhat_luc: bay,
    ty_le: d.khongPhatSinh ? 100 : Math.round(((d.dat ?? 0) / (d.phaiLam || 1)) * 10000) / 100,
  })), { onConflict: "nhan_vien_id,nhom_id,thang" });
  const luong = await dongBoKpiVaoLuong(thang).catch(() => ({ capNhat: 0 }));
  lamMoi(thang, nvId);
  if (luong.capNhat > 0) revalidatePath("/luong");
  return { ok: `Đã chốt: hưởng ${kq.tyLeHuong.toLocaleString("vi-VN")}% quỹ KPI.${luong.capNhat > 0 ? " Đã cập nhật % hoàn thành KPI vào dòng lương." : ""}${e3 ? " (Chưa ghi được điểm vào bảng KPI theo vị trí, thử chốt lại sau.)" : ""}` };
}

/** Mở lại phiếu đã chốt để sửa (Quản trị/Kỹ thuật, không phải phiếu của mình). Dòng lương giữ số cũ tới lần chốt sau. */
export async function moLaiPhieu(fd: FormData): Promise<KetQuaPhieu> {
  const cb = await chuanBi(fd);
  if ("loi" in cb) return { loi: cb.loi };
  const { nvId, thang, q, phieu } = cb;
  if (!q.moLaiDuoc || !q.chamDuoc) return { loi: "Chỉ Quản trị mở lại được phiếu đã chốt (không mở phiếu của chính mình)." };
  if (!phieu || phieu.trangThai !== "da_chot") return { loi: "Phiếu chưa chốt." };
  const { data, error } = await dbHr().from("kpi_phieu_thang").update({ trang_thai: "da_cham", chot_luc: null, nguoi_chot: null, cap_nhat_luc: new Date().toISOString() }).eq("id", phieu.id).eq("trang_thai", "da_chot").select("id");
  if (error || !data?.length) return { loi: "Chưa mở lại được. Tải lại trang." };
  lamMoi(thang, nvId);
  return { ok: "Đã mở lại phiếu. Sửa xong bấm Chốt kết quả để cập nhật lại lương." };
}

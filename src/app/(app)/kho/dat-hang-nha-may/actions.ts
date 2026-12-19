"use server";

import { ngayHomNayHCM } from "@/lib/data";
import { dbHr } from "@/lib/hr-db";
import { CHUNG_TU_NHAP_KHAU, LOAI_DON, MOC_SAN_XUAT, cauLoi, kiemTraChuyenBuoc, kiemTraGhiMoc, kiemTraXacNhanNhapKho, laMauThu } from "@/lib/dat-hang-nha-may";
import { NHOM_DAT_HANG, congBoTheoSanPham, docDon, sangBienBan, sangDon, type DongBienBan } from "@/lib/dat-hang-nha-may-data";
import { docChu, docCo, docNgay, docSo, docUuid, ghiNhatKy, lamMoi, laUuid, nguoiDuocNhap } from "@/lib/nhat-ky";

export type KetQua = { loi?: string; ok?: boolean; id?: string };
const KHONG_QUYEN: KetQua = { loi: "Bạn không có quyền nhập ở mục Tài chính và Kho." };
const DUONG = "/kho/dat-hang-nha-may";
const lamMoiDon = (id?: string) => lamMoi(DUONG, ...(id ? [`${DUONG}/${id}`] : []));

/** Thông tin đơn đọc từ biểu mẫu. Sản phẩm, loại đơn và hàng nhập khẩu bị khoá khi đơn đã qua bước Lập kế hoạch (để không lách cổng công bố bằng cách đổi sản phẩm sau khi duyệt). */
function docBieuMauDon(fd: FormData) {
  const ma_don = docChu(fd, "ma_don", 60);
  const nha_cung_cap_id = docUuid(fd, "nha_cung_cap_id"), san_pham_id = docUuid(fd, "san_pham_id"), nguoi_phu_trach_id = docUuid(fd, "nguoi_phu_trach_id");
  const so_luong = docSo(fd, "so_luong"), moq = docSo(fd, "moq"), etd = docNgay(fd, "etd"), eta = docNgay(fd, "eta");
  const loai_don = String(fd.get("loai_don") ?? LOAI_DON[0]);
  if (!ma_don) return { loi: "Nhập mã đơn." };
  if (!nha_cung_cap_id || nha_cung_cap_id === "loi") return { loi: "Chọn nhà máy (nhà cung cấp)." };
  if (!san_pham_id || san_pham_id === "loi") return { loi: "Chọn sản phẩm." };
  if (nguoi_phu_trach_id === "loi") return { loi: "Người phụ trách không hợp lệ." };
  if (!(LOAI_DON as readonly string[]).includes(loai_don)) return { loi: "Loại đơn không hợp lệ." };
  if (so_luong === "loi" || !so_luong) return { loi: "Số lượng đặt phải là số nguyên lớn hơn 0." };
  if (moq === "loi" || moq === 0) return { loi: "MOQ phải là số nguyên lớn hơn 0 hoặc để trống." };
  if (etd === "loi" || eta === "loi") return { loi: "Ngày ETD/ETA không hợp lệ." };
  if (etd && eta && eta < etd) return { loi: "ETA (dự kiến cập cảng) phải sau hoặc bằng ETD (dự kiến xuất hàng)." };
  return {
    dong: {
      ma_don, nha_cung_cap_id, san_pham_id, loai_don, nhap_khau: docCo(fd, "nhap_khau"),
      so_luong, moq, etd, eta, nguoi_phu_trach_id, da_xac_nhan_dong_tien: docCo(fd, "da_xac_nhan_dong_tien"),
      ghi_chu: docChu(fd, "ghi_chu", 2000),
    },
  };
}

export async function luuDonDatHang(fd: FormData): Promise<KetQua> {
  const nd = await nguoiDuocNhap(NHOM_DAT_HANG);
  if (!nd) return KHONG_QUYEN;
  const id = String(fd.get("id") ?? "");
  if (id && !laUuid(id)) return { loi: "Đơn không hợp lệ." };
  const r = docBieuMauDon(fd);
  if ("loi" in r) return { loi: r.loi };
  const db = dbHr();
  if (!id) {
    const { data, error } = await db.from("kho_don_dat_hang").insert({ ...r.dong, buoc: "Lập kế hoạch" }).select("id").single();
    if (error || !data) return { loi: error?.code === "23505" ? "Mã đơn này đã có." : "Chưa lưu được đơn. Kiểm tra lại các ô rồi thử lại." };
    const donId = (data as { id: string }).id;
    const { error: e2 } = await db.from("kho_don_dat_hang_moc").insert(MOC_SAN_XUAT.map((moc, i) => ({ don_id: donId, moc, thu_tu: i + 1 })));
    if (e2) console.error("[dat hang] chưa tạo được mốc", e2.message);
    await ghiNhatKy({ nguoi: nd, bang: "kho_don_dat_hang", hanhDong: "THEM", banGhi: donId, truoc: null, sau: r.dong });
    lamMoiDon(donId);
    return { ok: true, id: donId };
  }
  const cu = await docDon(id);
  if (!cu) return { loi: "Không tìm thấy đơn." };
  if (cu.buoc === "Huỷ" || cu.buoc === "Đã về kho") return { loi: "Đơn đã huỷ hoặc đã về kho, không sửa được." };
  const khoa = cu.buoc !== "Lập kế hoạch";
  if (khoa && (r.dong.san_pham_id !== cu.san_pham_id || r.dong.loai_don !== cu.loai_don || r.dong.nhap_khau !== cu.nhap_khau))
    return { loi: "Đơn đã qua bước Lập kế hoạch: không đổi sản phẩm, loại đơn hay hàng nhập khẩu được. Lùi đơn về Lập kế hoạch nếu cần sửa." };
  // Đổi ETA hoặc bỏ xác nhận dòng tiền sau khi đã trình duyệt thì kiểm lại cổng Điều 10.2 như lúc trình duyệt.
  if (khoa && (r.dong.eta !== cu.eta || r.dong.da_xac_nhan_dong_tien !== cu.da_xac_nhan_dong_tien)) {
    const congBo = (await congBoTheoSanPham([cu.san_pham_id])).get(cu.san_pham_id) ?? [];
    const loi = kiemTraChuyenBuoc({ don: { ...sangDon(cu), ...{ eta: r.dong.eta, daXacNhanDongTien: r.dong.da_xac_nhan_dong_tien }, buoc: "Lập kế hoạch" }, den: "Trình duyệt", congBo, homNay: ngayHomNayHCM(), coBienBanDaXacNhan: false });
    if (loi.length) return { loi: `Chưa lưu: sau khi đổi, đơn không còn đạt điều kiện trình duyệt.\n${cauLoi(loi)}` };
  }
  const { error } = await db.from("kho_don_dat_hang").update(r.dong).eq("id", id);
  if (error) return { loi: error.code === "23505" ? "Mã đơn này đã có." : "Chưa lưu được đơn." };
  await ghiNhatKy({ nguoi: nd, bang: "kho_don_dat_hang", hanhDong: "SUA", banGhi: id, truoc: cu, sau: r.dong });
  lamMoiDon(id);
  return { ok: true, id };
}

export async function chuyenBuocDon(id: string, den: string): Promise<KetQua> {
  const nd = await nguoiDuocNhap(NHOM_DAT_HANG);
  if (!nd) return KHONG_QUYEN;
  if (!laUuid(id)) return { loi: "Đơn không hợp lệ." };
  const cu = await docDon(id);
  if (!cu) return { loi: "Không tìm thấy đơn." };
  const db = dbHr();
  const [congBo, bb] = await Promise.all([
    congBoTheoSanPham([cu.san_pham_id]),
    db.from("kho_bien_ban_kiem_nhan").select("id").eq("don_id", id).eq("trang_thai", "Đã xác nhận").limit(1),
  ]);
  const loi = kiemTraChuyenBuoc({ don: sangDon(cu), den, congBo: congBo.get(cu.san_pham_id) ?? [], homNay: ngayHomNayHCM(), coBienBanDaXacNhan: !!bb.data?.length });
  if (loi.length) return { loi: cauLoi(loi) };
  const { data: doi, error } = await db.from("kho_don_dat_hang").update({ buoc: den }).eq("id", id).eq("buoc", cu.buoc).select("id");
  if (error) return { loi: "Chưa chuyển được bước. Thử lại." };
  if (!doi?.length) return { loi: "Đơn vừa được người khác đổi bước. Tải lại trang rồi xem." };
  await ghiNhatKy({ nguoi: nd, bang: "kho_don_dat_hang", hanhDong: "CHUYEN_BUOC", banGhi: id, truoc: { buoc: cu.buoc }, sau: { buoc: den } });
  lamMoiDon(id);
  return { ok: true };
}

export async function luuMoc(fd: FormData): Promise<KetQua> {
  const nd = await nguoiDuocNhap(NHOM_DAT_HANG);
  if (!nd) return KHONG_QUYEN;
  const id = String(fd.get("id") ?? "");
  if (!laUuid(id)) return { loi: "Mốc không hợp lệ." };
  const ngay_ke_hoach = docNgay(fd, "ngay_ke_hoach"), ngay_thuc_te = docNgay(fd, "ngay_thuc_te");
  if (ngay_ke_hoach === "loi" || ngay_thuc_te === "loi") return { loi: "Ngày không hợp lệ." };
  const db = dbHr();
  const { data: moc } = await db.from("kho_don_dat_hang_moc").select("*").eq("id", id).maybeSingle();
  if (!moc) return { loi: "Không tìm thấy mốc." };
  const m = moc as { don_id: string; moc: string; ngay_thuc_te: string | null };
  const don = await docDon(m.don_id);
  if (!don) return { loi: "Không tìm thấy đơn." };
  if (don.buoc === "Huỷ") return { loi: "Đơn đã huỷ." };
  if (ngay_thuc_te !== m.ngay_thuc_te) {
    const congBo = (await congBoTheoSanPham([don.san_pham_id])).get(don.san_pham_id) ?? [];
    const loi = kiemTraGhiMoc({ don: sangDon(don), moc: m.moc, ngayThucTe: ngay_thuc_te, congBo, homNay: ngayHomNayHCM() });
    if (loi.length) return { loi: cauLoi(loi) };
  }
  const sau = { ngay_ke_hoach, ngay_thuc_te, ghi_chu: docChu(fd, "ghi_chu", 500) };
  const { error } = await db.from("kho_don_dat_hang_moc").update(sau).eq("id", id);
  if (error) return { loi: "Chưa lưu được mốc." };
  await ghiNhatKy({ nguoi: nd, bang: "kho_don_dat_hang_moc", hanhDong: "SUA", banGhi: id, truoc: moc, sau: { moc: m.moc, ...sau } });
  lamMoiDon(m.don_id);
  return { ok: true };
}

/** Thêm chứng từ nhập khẩu vào sổ Chứng từ xuất nhập khẩu có sẵn, gắn với đơn. */
export async function themChungTu(fd: FormData): Promise<KetQua> {
  const nd = await nguoiDuocNhap(NHOM_DAT_HANG);
  if (!nd) return KHONG_QUYEN;
  const donId = String(fd.get("don_id") ?? "");
  if (!laUuid(donId)) return { loi: "Đơn không hợp lệ." };
  const loai = String(fd.get("loai") ?? "");
  if (!([...CHUNG_TU_NHAP_KHAU.map((c) => c.loai), "Tờ khai", "Khác"] as string[]).includes(loai)) return { loi: "Loại chứng từ không hợp lệ." };
  const so = docChu(fd, "so_chung_tu", 100), ngay = docNgay(fd, "ngay"), link = docChu(fd, "link_file", 500);
  if (!so) return { loi: "Nhập số chứng từ." };
  if (ngay === "loi") return { loi: "Ngày không hợp lệ." };
  if (link && !/^https?:\/\/\S+$/i.test(link)) return { loi: "Link file phải bắt đầu bằng http:// hoặc https://." };
  const don = await docDon(donId);
  if (!don) return { loi: "Không tìm thấy đơn." };
  const db = dbHr();
  const { data: ncc } = await db.from("tc_nha_cung_cap").select("ten").eq("id", don.nha_cung_cap_id).maybeSingle();
  const dong = { so_chung_tu: so, loai, ngay, link_file: link, doi_tac: (ncc as { ten: string } | null)?.ten ?? null, don_dat_hang_id: donId, ghi_chu: `Đơn đặt hàng ${don.ma_don}` };
  const { data, error } = await db.from("tc_chung_tu_xnk").insert(dong).select("id").single();
  if (error || !data) return { loi: "Chưa lưu được chứng từ." };
  await ghiNhatKy({ nguoi: nd, bang: "tc_chung_tu_xnk", hanhDong: "THEM", banGhi: (data as { id: string }).id, truoc: null, sau: dong });
  lamMoiDon(donId);
  lamMoi("/hr/chung-tu-xuat-nhap-khau");
  return { ok: true };
}

/** Gỡ chứng từ khỏi đơn (chứng từ vẫn còn trong sổ Chứng từ xuất nhập khẩu). */
export async function goChungTu(id: string): Promise<KetQua> {
  const nd = await nguoiDuocNhap(NHOM_DAT_HANG);
  if (!nd) return KHONG_QUYEN;
  if (!laUuid(id)) return { loi: "Chứng từ không hợp lệ." };
  const db = dbHr();
  const { data: cu } = await db.from("tc_chung_tu_xnk").select("id, loai, so_chung_tu, don_dat_hang_id").eq("id", id).maybeSingle();
  const c = cu as { don_dat_hang_id: string | null } | null;
  if (!c?.don_dat_hang_id) return { loi: "Chứng từ không gắn với đơn nào." };
  const { error } = await db.from("tc_chung_tu_xnk").update({ don_dat_hang_id: null }).eq("id", id);
  if (error) return { loi: "Chưa gỡ được." };
  await ghiNhatKy({ nguoi: nd, bang: "tc_chung_tu_xnk", hanhDong: "GO_KHOI_DON", banGhi: id, truoc: cu, sau: { don_dat_hang_id: null } });
  lamMoiDon(c.don_dat_hang_id);
  return { ok: true };
}

/** Lưu Biên bản kiểm nhận ở dạng Nháp (thêm hoặc sửa). Đã xác nhận thì không sửa được. */
export async function luuBienBan(fd: FormData): Promise<KetQua> {
  const nd = await nguoiDuocNhap(NHOM_DAT_HANG);
  if (!nd) return KHONG_QUYEN;
  const id = String(fd.get("id") ?? ""), donId = String(fd.get("don_id") ?? "");
  if ((id && !laUuid(id)) || !laUuid(donId)) return { loi: "Biên bản không hợp lệ." };
  const ngay = docNgay(fd, "ngay"), nsx = docNgay(fd, "ngay_san_xuat"), hsd = docNgay(fd, "han_dung");
  const soCt = docSo(fd, "so_theo_chung_tu"), thuc = docSo(fd, "thuc_nhan"), nguoi = docUuid(fd, "nguoi_kiem_id");
  if (!ngay || ngay === "loi") return { loi: "Nhập ngày kiểm nhận." };
  if (nsx === "loi" || hsd === "loi") return { loi: "Ngày sản xuất hoặc hạn dùng không hợp lệ." };
  if (nsx && hsd && hsd <= nsx) return { loi: "Hạn dùng phải sau ngày sản xuất." };
  if (soCt === null || soCt === "loi") return { loi: "Nhập số lượng theo chứng từ (số nguyên)." };
  if (thuc === null || thuc === "loi") return { loi: "Nhập số lượng thực nhận (số nguyên)." };
  if (nguoi === "loi") return { loi: "Người kiểm không hợp lệ." };
  const link = docChu(fd, "link_video", 500);
  if (link && !/^https?:\/\/\S+$/i.test(link)) return { loi: "Link video phải bắt đầu bằng http:// hoặc https://." };
  const don = await docDon(donId);
  if (!don) return { loi: "Không tìm thấy đơn." };
  if (don.buoc === "Huỷ") return { loi: "Đơn đã huỷ." };
  const dong = { don_id: donId, ngay, so_theo_chung_tu: soCt, thuc_nhan: thuc, so_lo: docChu(fd, "so_lo", 60), ngay_san_xuat: nsx, han_dung: hsd, so_coa: docChu(fd, "so_coa", 100), bao_bi: docChu(fd, "bao_bi", 500), link_video: link, nguoi_kiem_id: nguoi, ghi_chu: docChu(fd, "ghi_chu", 2000) };
  const db = dbHr();
  if (id) {
    const { data: cu } = await db.from("kho_bien_ban_kiem_nhan").select("*").eq("id", id).maybeSingle();
    if (!cu || (cu as DongBienBan).don_id !== donId) return { loi: "Không tìm thấy biên bản." };
    if ((cu as DongBienBan).trang_thai !== "Nháp") return { loi: "Biên bản đã xác nhận, không sửa được." };
    const { error } = await db.from("kho_bien_ban_kiem_nhan").update(dong).eq("id", id).eq("trang_thai", "Nháp");
    if (error) return { loi: "Chưa lưu được biên bản." };
    await ghiNhatKy({ nguoi: nd, bang: "kho_bien_ban_kiem_nhan", hanhDong: "SUA", banGhi: id, truoc: cu, sau: dong });
  } else {
    const { data, error } = await db.from("kho_bien_ban_kiem_nhan").insert(dong).select("id").single();
    if (error || !data) return { loi: "Chưa lưu được biên bản." };
    await ghiNhatKy({ nguoi: nd, bang: "kho_bien_ban_kiem_nhan", hanhDong: "THEM", banGhi: (data as { id: string }).id, truoc: null, sau: dong });
  }
  lamMoiDon(donId);
  return { ok: true };
}

export async function xoaBienBanNhap(id: string): Promise<KetQua> {
  const nd = await nguoiDuocNhap(NHOM_DAT_HANG);
  if (!nd) return KHONG_QUYEN;
  if (!laUuid(id)) return { loi: "Biên bản không hợp lệ." };
  const db = dbHr();
  const { data: cu } = await db.from("kho_bien_ban_kiem_nhan").select("*").eq("id", id).maybeSingle();
  if (!cu) return { loi: "Không tìm thấy biên bản." };
  if ((cu as DongBienBan).trang_thai !== "Nháp") return { loi: "Biên bản đã xác nhận là căn cứ khiếu nại, không xoá được." };
  const { error } = await db.from("kho_bien_ban_kiem_nhan").delete().eq("id", id).eq("trang_thai", "Nháp");
  if (error) return { loi: "Chưa xoá được." };
  await ghiNhatKy({ nguoi: nd, bang: "kho_bien_ban_kiem_nhan", hanhDong: "XOA", banGhi: id, truoc: cu, sau: null });
  lamMoiDon((cu as DongBienBan).don_id);
  return { ok: true };
}

/** Xác nhận Biên bản kiểm nhận: qua cổng (video, số lô, NSX, HSD, COA, công bố) → tạo dòng ở Sổ lô hàng (hàng thương mại) → đơn chuyển Đã về kho.
 * Không tự ghi Phiếu nhập kho (kho_nhap_xuat) để không đổi số Tồn kho ngoài ý người lập phiếu. */
export async function xacNhanBienBan(id: string): Promise<KetQua> {
  const nd = await nguoiDuocNhap(NHOM_DAT_HANG);
  if (!nd) return KHONG_QUYEN;
  if (!laUuid(id)) return { loi: "Biên bản không hợp lệ." };
  const db = dbHr();
  const { data: bbRaw } = await db.from("kho_bien_ban_kiem_nhan").select("*").eq("id", id).maybeSingle();
  const bb = bbRaw as DongBienBan | null;
  if (!bb) return { loi: "Không tìm thấy biên bản." };
  const don = await docDon(bb.don_id);
  if (!don) return { loi: "Không tìm thấy đơn." };
  const congBo = (await congBoTheoSanPham([don.san_pham_id])).get(don.san_pham_id) ?? [];
  const loi = kiemTraXacNhanNhapKho({ don: sangDon(don), bb: sangBienBan(bb), congBo, homNay: ngayHomNayHCM() });
  if (loi.length) return { loi: cauLoi(loi) };

  let loHangId: string | null = null;
  if (!laMauThu(don.loai_don)) {
    const soLo = bb.so_lo!.trim();
    const { data: trung } = await db.from("kho_lo_hang").select("id").eq("san_pham_id", don.san_pham_id).eq("so_lo", soLo).maybeSingle();
    if (trung) return { loi: `Sổ lô hàng đã có lô ${soLo} của sản phẩm này. Kiểm lại số lô; nếu đúng là cùng lô thì cập nhật số lượng ở Sổ lô hàng rồi ghi rõ ở ghi chú biên bản.` };
    const lo = { san_pham_id: don.san_pham_id, so_lo: soLo, nha_cung_cap_id: don.nha_cung_cap_id, ngay_san_xuat: bb.ngay_san_xuat, han_dung: bb.han_dung, so_luong_nhap: bb.thuc_nhan, so_coa: bb.so_coa, trang_thai: "Còn trong kho", ghi_chu: `Từ Biên bản kiểm nhận đơn ${don.ma_don}, ngày ${bb.ngay}` };
    const { data: moi, error } = await db.from("kho_lo_hang").insert(lo).select("id").single();
    if (error || !moi) return { loi: error?.code === "23505" ? `Sổ lô hàng đã có lô ${soLo} của sản phẩm này.` : "Chưa tạo được dòng ở Sổ lô hàng." };
    loHangId = (moi as { id: string }).id;
    await ghiNhatKy({ nguoi: nd, bang: "kho_lo_hang", hanhDong: "THEM", banGhi: loHangId, truoc: null, sau: lo });
  }
  const { data: capNhat, error: e2 } = await db.from("kho_bien_ban_kiem_nhan").update({ trang_thai: "Đã xác nhận", lo_hang_id: loHangId }).eq("id", id).eq("trang_thai", "Nháp").select("id");
  if (e2 || !capNhat?.length) {
    if (loHangId) await db.from("kho_lo_hang").delete().eq("id", loHangId);
    return { loi: "Chưa xác nhận được biên bản (có thể vừa có người xác nhận). Tải lại trang rồi xem." };
  }
  await ghiNhatKy({ nguoi: nd, bang: "kho_bien_ban_kiem_nhan", hanhDong: "XAC_NHAN", banGhi: id, truoc: { trang_thai: "Nháp" }, sau: { trang_thai: "Đã xác nhận", lo_hang_id: loHangId, chenh_lech: bb.chenh_lech } });
  if (don.buoc !== "Đã về kho") {
    await db.from("kho_don_dat_hang").update({ buoc: "Đã về kho" }).eq("id", don.id);
    await ghiNhatKy({ nguoi: nd, bang: "kho_don_dat_hang", hanhDong: "CHUYEN_BUOC", banGhi: don.id, truoc: { buoc: don.buoc }, sau: { buoc: "Đã về kho", theo_bien_ban: id } });
  }
  lamMoiDon(don.id);
  lamMoi("/hr/lo-hang-han-dung", "/kho/lo-han-dung");
  return { ok: true };
}


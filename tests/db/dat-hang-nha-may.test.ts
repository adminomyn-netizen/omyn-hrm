import { beforeAll, describe, expect, it } from "vitest";
import type { PGlite } from "@electric-sql/pglite";
import { chayVoiKhach, chayVoiTu, taoDbVoiMigration } from "./khung";

const u = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, "0")}`;
const loiMa = async (p: Promise<unknown>) => { try { await p; return null; } catch (e) { return (e as { code?: string }).code ?? "?"; } };

describe("Migration 0104: đặt hàng nhà máy, biên bản kiểm nhận, đào tạo đại lý", () => {
  let db: PGlite;
  const SP = u(501), NCC = u(502), DL = u(503);
  beforeAll(async () => {
    db = await taoDbVoiMigration();
    await db.exec(`insert into auth.users (id) values ('${u(1)}');
      insert into public.sp_san_pham (id, ma_sp, ten) values ('${SP}', 'HS01', 'Huskin thử');
      insert into public.tc_nha_cung_cap (id, ten) values ('${NCC}', 'Nhà máy thử');
      insert into public.kd_dai_ly (id, ten) values ('${DL}', 'Đại lý thử');`);
  });

  it("trình duyệt và khách không đọc được các bảng mới", async () => {
    for (const b of ["kho_don_dat_hang", "kho_don_dat_hang_moc", "kho_bien_ban_kiem_nhan", "kd_dao_tao_dai_ly", "kd_dao_tao_dai_ly_tham_du"]) {
      expect(await loiMa(chayVoiTu(db, { sub: u(1) }, `select * from public.${b}`)), b).toBe("42501");
      expect(await loiMa(chayVoiKhach(db, `select * from public.${b}`)), b).toBe("42501");
    }
  });

  it("đơn: mặc định Lập kế hoạch, hàng thương mại nhập khẩu; bước/loại ngoài danh sách, ETA trước ETD, số lượng 0 bị chặn; mã đơn không trùng", async () => {
    const r = (await db.query<{ id: string; buoc: string; loai_don: string; nhap_khau: boolean }>(`insert into public.kho_don_dat_hang (ma_don, nha_cung_cap_id, san_pham_id, so_luong) values ('PO-1', $1, $2, 1000) returning id, buoc, loai_don, nhap_khau`, [NCC, SP])).rows[0];
    expect([r.buoc, r.loai_don, r.nhap_khau]).toEqual(["Lập kế hoạch", "Thương mại", true]);
    for (const sql of [
      `insert into public.kho_don_dat_hang (ma_don, nha_cung_cap_id, san_pham_id, so_luong, buoc) values ('PO-x', '${NCC}', '${SP}', 1, 'Đã giao')`,
      `insert into public.kho_don_dat_hang (ma_don, nha_cung_cap_id, san_pham_id, so_luong, loai_don) values ('PO-x', '${NCC}', '${SP}', 1, 'Khác')`,
      `insert into public.kho_don_dat_hang (ma_don, nha_cung_cap_id, san_pham_id, so_luong, etd, eta) values ('PO-x', '${NCC}', '${SP}', 1, '2027-02-01', '2027-01-01')`,
      `insert into public.kho_don_dat_hang (ma_don, nha_cung_cap_id, san_pham_id, so_luong) values ('PO-x', '${NCC}', '${SP}', 0)`,
    ]) expect(await loiMa(db.query(sql)), sql).toBe("23514");
    expect(await loiMa(db.query(`insert into public.kho_don_dat_hang (ma_don, nha_cung_cap_id, san_pham_id, so_luong) values ('PO-1', $1, $2, 1)`, [NCC, SP]))).toBe("23505");
    // Mốc: chỉ 5 mốc của QC-VHSP 11.2, mỗi mốc một lần mỗi đơn.
    await db.query(`insert into public.kho_don_dat_hang_moc (don_id, thu_tu, moc) values ($1, 1, 'Đặt cọc')`, [r.id]);
    expect(await loiMa(db.query(`insert into public.kho_don_dat_hang_moc (don_id, thu_tu, moc) values ($1, 1, 'Đặt cọc')`, [r.id]))).toBe("23505");
    expect(await loiMa(db.query(`insert into public.kho_don_dat_hang_moc (don_id, thu_tu, moc) values ($1, 2, 'Dán tem')`, [r.id]))).toBe("23514");
    // Chứng từ: nhận thêm C/O, Phiếu công bố và gắn được với đơn.
    await db.query(`insert into public.tc_chung_tu_xnk (so_chung_tu, loai, don_dat_hang_id) values ('CO-1', 'C/O', $1), ('CB-1', 'Phiếu công bố', $1)`, [r.id]);
    expect(await loiMa(db.query(`insert into public.tc_chung_tu_xnk (so_chung_tu, loai) values ('X', 'Lạ')`))).toBe("23514");
    // Biên bản: chênh lệch tự tính, HSD phải sau NSX, không xoá đơn khi còn biên bản.
    const bb = (await db.query<{ chenh_lech: number; trang_thai: string }>(`insert into public.kho_bien_ban_kiem_nhan (don_id, ngay, so_theo_chung_tu, thuc_nhan) values ($1, '2027-03-01', 1000, 990) returning chenh_lech, trang_thai`, [r.id])).rows[0];
    expect(bb).toEqual({ chenh_lech: -10, trang_thai: "Nháp" });
    expect(await loiMa(db.query(`insert into public.kho_bien_ban_kiem_nhan (don_id, ngay, so_theo_chung_tu, thuc_nhan, ngay_san_xuat, han_dung) values ($1, '2027-03-01', 1, 1, '2027-01-01', '2026-01-01')`, [r.id]))).toBe("23514");
    expect(await loiMa(db.query(`delete from public.kho_don_dat_hang where id = $1`, [r.id]))).toBe("23001");
    // Sổ lô có thêm cột COA.
    await db.query(`insert into public.kho_lo_hang (san_pham_id, so_lo, han_dung, so_coa) values ($1, 'L1', '2029-01-01', 'COA-1')`, [SP]);
  });

  it("đào tạo: hình thức đúng 2 loại của QC-KD 5.3, mỗi đại lý một dòng mỗi buổi, xoá buổi xoá danh sách tham dự", async () => {
    expect(await loiMa(db.query(`insert into public.kd_dao_tao_dai_ly (chu_de, hinh_thuc, ngay) values ('A', 'Hội thảo', '2027-01-10')`))).toBe("23514");
    const b = (await db.query<{ id: string; trang_thai: string; tai_lieu_da_duyet: boolean }>(`insert into public.kd_dao_tao_dai_ly (chu_de, hinh_thuc, ngay) values ('Kiến thức sản phẩm', 'Online qua Zoom', '2027-01-10') returning id, trang_thai, tai_lieu_da_duyet`)).rows[0];
    expect([b.trang_thai, b.tai_lieu_da_duyet]).toEqual(["Dự kiến", false]);
    await db.query(`insert into public.kd_dao_tao_dai_ly_tham_du (buoi_id, dai_ly_id) values ($1, $2)`, [b.id, DL]);
    expect(await loiMa(db.query(`insert into public.kd_dao_tao_dai_ly_tham_du (buoi_id, dai_ly_id) values ($1, $2)`, [b.id, DL]))).toBe("23505");
    await db.query(`delete from public.kd_dao_tao_dai_ly where id = $1`, [b.id]);
    expect((await db.query(`select 1 from public.kd_dao_tao_dai_ly_tham_du where buoi_id = $1`, [b.id])).rows).toHaveLength(0);
  });
});

import { beforeAll, describe, expect, it } from "vitest";
import type { PGlite } from "@electric-sql/pglite";
import { chayVoiKhach, chayVoiTu, taoDbVoiMigration } from "./khung";

const u = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, "0")}`;
const loiMa = async (p: Promise<unknown>) => { try { await p; return null; } catch (e) { return (e as { code?: string }).code ?? "?"; } };

describe("Migration 0091: lộ trình thử việc theo vị trí", () => {
  let db: PGlite;
  beforeAll(async () => {
    db = await taoDbVoiMigration();
    await db.exec(`insert into auth.users (id) values ('${u(1)}');`);
  });

  it("trình duyệt và khách không đọc được bảng mới", async () => {
    for (const b of ["onb_bo_lo_trinh", "onb_bo_viec"]) {
      expect(await loiMa(chayVoiTu(db, { sub: u(1) }, `select * from public.${b}`)), `${b} authenticated`).toBe("42501");
      expect(await loiMa(chayVoiKhach(db, `select * from public.${b}`)), `${b} anon`).toBe("42501");
    }
  });

  it("nạp đủ 3 bộ × 52 việc, 2 bộ đang dùng; hạn từ 0 đến 60 ngày; mẫu chung giữ nguyên 15 việc", async () => {
    const bo = await db.query<{ ten: string; hoat_dong: boolean; n: number; min: number; max: number }>(
      `select b.ten, b.hoat_dong, count(v.id)::int n, min(v.han_ngay) min, max(v.han_ngay) max from public.onb_bo_lo_trinh b join public.onb_bo_viec v on v.bo_id = b.id group by b.id order by b.thu_tu`);
    expect(bo.rows.map((r) => [r.hoat_dong, r.n, r.min, r.max])).toEqual([[true, 52, 0, 60], [true, 52, 0, 60], [false, 52, 0, 60]]);
    const vhs = await db.query<{ noi_dung: string; tieu_chi_dat: string; han_ngay: number }>(`select noi_dung, tieu_chi_dat, han_ngay from public.onb_bo_viec where bo_id = '0091a000-0000-4000-8000-000000000001' and ngay_thu = 9`);
    expect(vhs.rows[0].tieu_chi_dat).toBe("Từ khóa chính ở đầu tên; không dùng chữ 'điều trị'.");
    expect(vhs.rows[0].han_ngay).toBe(9);
    const chung = await db.query<{ n: number }>(`select count(*)::int n from public.onb_nhiem_vu_mau`);
    expect(chung.rows[0].n).toBe(15);
  });

  it("một người không nhận trùng một việc mẫu; việc thêm tay (không có việc mẫu) thì không giới hạn", async () => {
    const o = await db.query<{ id: string }>(`insert into public.theo_doi_onboarding (ho_ten, ngay_bat_dau) values ('Người Thử', '2026-12-01') returning id`);
    const onb = o.rows[0].id;
    const v = await db.query<{ id: string }>(`select id from public.onb_bo_viec where bo_id = '0091a000-0000-4000-8000-000000000002' order by thu_tu limit 1`);
    const them = `insert into public.onb_nhiem_vu (onb_id, giai_doan, noi_dung, bo_viec_id) values ('${onb}', 'Tuần 1', 'x', '${v.rows[0].id}')`;
    await db.exec(them);
    expect(await loiMa(db.exec(them))).toBe("23505");
    await db.exec(`insert into public.onb_nhiem_vu (onb_id, giai_doan, noi_dung) values ('${onb}', 'Tuần 1', 'tay'), ('${onb}', 'Tuần 1', 'tay 2')`);
    expect(await loiMa(db.exec(`update public.onb_nhiem_vu set diem_nguoi_kem = 6 where onb_id = '${onb}'`))).toBe("23514");
  });
});

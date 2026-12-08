"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Chon, type LuaChon } from "@/components/ui/Chon";
import { NUT_CHINH, NUT_CHU, NUT_CHU_NGUY } from "@/components/ui/dinh-dang";
import { ganUngVien } from "@/app/(app)/nhan-su/hanh-trinh-actions";
import { linkTepAction } from "@/app/(app)/hr/tep-actions";

/** Gắn hồ sơ với ứng viên đã tuyển (Quản trị/Kỹ thuật): ứng viên khớp tên/SĐT/email đứng đầu danh sách. */
export function GanUngVien({ nhanVienId, luaChon, daGan, goiYId }: { nhanVienId: string; luaChon: LuaChon[]; daGan: string | null; goiYId: string | null }) {
  const router = useRouter();
  const [mo, setMo] = useState(false);
  const [chon, setChon] = useState(daGan ?? goiYId ?? "");
  const [loi, setLoi] = useState<string>();
  const [dang, bat] = useTransition();
  const luu = (id: string) => bat(async () => {
    const kq = await ganUngVien(nhanVienId, id);
    if (kq.loi) setLoi(kq.loi);
    else { setLoi(undefined); setMo(false); router.refresh(); }
  });

  return (
    <div className="mt-2">
      {!mo ? (
        <span className="flex flex-wrap gap-4">
          {goiYId && !daGan && <button type="button" className={NUT_CHU} disabled={dang} onClick={() => luu(goiYId)}>{dang ? "Đang gắn" : "Gắn ứng viên gợi ý"}</button>}
          <button type="button" className={NUT_CHU} onClick={() => setMo(true)}>{daGan ? "Đổi ứng viên" : "Chọn ứng viên khác"}</button>
          {daGan && <button type="button" className={NUT_CHU_NGUY} disabled={dang} onClick={() => luu("")}>Bỏ gắn</button>}
        </span>
      ) : (
        <div className="flex flex-wrap items-end gap-2">
          <div className="min-w-[240px] flex-1"><Chon nho ariaLabel="Chọn ứng viên" trong="Chọn ứng viên" giaTri={chon} onDoi={setChon} luaChon={luaChon} /></div>
          <button type="button" className={NUT_CHINH} disabled={dang || !chon} onClick={() => luu(chon)}>{dang ? "Đang lưu" : "Gắn"}</button>
          <button type="button" className={NUT_CHU} onClick={() => { setMo(false); setLoi(undefined); }}>Huỷ</button>
        </div>
      )}
      {loi && <p role="alert" className="mt-2 text-[13px] text-loi">{loi}</p>}
    </div>
  );
}

/** Mở tệp CV trong kho riêng bằng link có chữ ký (quyền kiểm ở máy chủ). */
export function NutMoTep({ tepId, ten }: { tepId: string; ten: string }) {
  const [loi, setLoi] = useState<string>();
  const mo = async () => {
    const kq = await linkTepAction(tepId, false);
    if ("loi" in kq) setLoi(kq.loi); else { setLoi(undefined); window.open(kq.url, "_blank", "noopener"); }
  };
  return (
    <>
      <button type="button" className={`${NUT_CHU} max-w-full truncate text-left`} onClick={mo}>{ten}</button>
      {loi && <span className="block text-[12px] text-loi">{loi}</span>}
    </>
  );
}

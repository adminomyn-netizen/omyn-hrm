"use client";

import { useState, useTransition } from "react";
import { layLinkNoiQuy } from "@/app/(app)/noi-quy/actions";
import { linkTepAction } from "@/app/(app)/hr/tep-actions";
import { NUT_PHU } from "@/components/ui/dinh-dang";

/** Nút Tải về trên trang xem trước tài liệu: xin link tải mới (2 phút) rồi tải. */
export function NutTaiVeXem({ nguon, id }: { nguon: "noi-quy" | "tep"; id: string }) {
  const [dang, bat] = useTransition();
  const [loi, setLoi] = useState<string>();
  const tai = () => bat(async () => {
    setLoi(undefined);
    const r = nguon === "noi-quy" ? await layLinkNoiQuy(id) : await linkTepAction(id, true);
    if ("loi" in r) return setLoi(r.loi);
    window.location.href = r.url;
  });
  return (
    <div className="text-right">
      <button type="button" className={NUT_PHU} disabled={dang} onClick={tai}>{dang ? "Đang lấy link" : "Tải về"}</button>
      {loi && <p role="alert" className="mt-1 text-[13px] text-loi">{loi}</p>}
    </div>
  );
}

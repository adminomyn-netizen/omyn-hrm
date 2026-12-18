"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Wifi } from "lucide-react";
import { boMangVanPhong, luuMangVanPhong } from "@/app/(app)/cham-cong/actions";

const NUT = "inline-flex h-10 items-center rounded-nho border border-vien-dam px-4 text-[14px] font-medium text-muc hover:bg-giay-tram disabled:opacity-60";

/** Quản trị lưu wifi văn phòng: ai đang bắt wifi này thì chấm công được ngay, không phụ thuộc GPS (GPS trong nhà lệch thất thường). */
export function MangVanPhong({ ds, mangHienTai, daKhoa }: { ds: string[]; mangHienTai: string | null; daKhoa: boolean }) {
  const router = useRouter();
  const [dang, batDau] = useTransition();
  const [loi, setLoi] = useState("");
  const chay = (f: () => Promise<{ loi?: string }>) => { setLoi(""); batDau(async () => { const kq = await f(); if (kq.loi) setLoi(kq.loi); else router.refresh(); }); };
  const dangDung = !!mangHienTai && ds.includes(mangHienTai);

  return (
    <div className="mt-8 max-w-2xl border-t border-vien pt-6">
      <p className="font-medium text-muc">Chấm công bằng wifi văn phòng</p>
      <p className="mt-1 text-[14px] text-muc-2">
        Ai đang bắt wifi văn phòng thì bấm chấm công là được, không cần định vị. Định vị chỉ dùng khi không bắt wifi này (vd dùng 4G).
        {!daKhoa && " Hiện đang tạm tắt khoá vị trí nên chưa cần."}
      </p>
      <p className="mt-3 text-[14px] text-muc-2">
        {ds.length === 0 ? "Chưa lưu wifi văn phòng nào." : `Đã lưu ${ds.length} mạng.`}{" "}
        {dangDung ? "Bạn đang dùng mạng văn phòng." : "Mạng bạn đang dùng chưa phải mạng văn phòng đã lưu."}
      </p>
      {ds.length > 0 && (
        <ul className="mt-2 space-y-1.5 text-[14px]">
          {ds.map((m, i) => (
            <li key={m} className="flex items-center justify-between gap-3 rounded-nho bg-giay-tram px-3 py-2">
              <span className="text-muc">Mạng {i + 1}{m === mangHienTai ? " (đang dùng)" : ""}</span>
              <button type="button" className="text-[13px] text-muc-3 hover:text-loi disabled:opacity-60" disabled={dang} onClick={() => chay(() => boMangVanPhong(m))}>Bỏ</button>
            </li>
          ))}
        </ul>
      )}
      {!dangDung && (
        <div className="mt-4">
          <button type="button" className={NUT} disabled={dang || !mangHienTai} onClick={() => chay(luuMangVanPhong)}>
            <Wifi strokeWidth={1.7} className="mr-2 h-4 w-4" aria-hidden />{dang ? "Đang lưu" : "Lưu wifi đang dùng làm wifi văn phòng"}
          </button>
          <p className="mt-2 text-[13px] text-muc-3">Chỉ bấm khi đang ngồi ở văn phòng và máy đang bắt wifi công ty. Nhà mạng đổi địa chỉ sau khi khởi động lại modem thì bấm lưu lại lần nữa.</p>
        </div>
      )}
      {loi && <p role="alert" className="mt-3 rounded-nho bg-loi-nen px-3 py-2.5 text-[14px] text-loi">{loi}</p>}
    </div>
  );
}

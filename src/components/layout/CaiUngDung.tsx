"use client";

import { useEffect, useState } from "react";
import { Smartphone, X } from "lucide-react";

type SuKienCai = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };
type Dang = "an" | "android" | "ios-safari" | "ios-khac" | "khac";
const KHOA_AN = "omyn-hrm-an-goi-y-cai";

/** Cài OMYN lên màn hình chính điện thoại như một ứng dụng (iPhone + Android), không qua kho ứng dụng.
 *  Android/Chrome: hiện nút "Cài" gọi hộp cài của trình duyệt. iPhone: chỉ cách bấm Chia sẻ → Thêm vào MH chính.
 *  Đã mở từ màn hình chính (đã cài) thì không hiện gì.
 *  kieu "dai": dải gợi ý đầu trang trên điện thoại, đóng được (nhớ trên máy). kieu "menu": dòng cố định trong menu tài khoản. */
export function CaiUngDung({ kieu }: { kieu: "dai" | "menu" }) {
  const [dang, setDang] = useState<Dang>("an");
  const [suKien, setSuKien] = useState<SuKienCai | null>(null);

  useEffect(() => {
    const daCai =
      window.matchMedia("(display-mode: standalone)").matches ||
      (navigator as unknown as { standalone?: boolean }).standalone === true;
    if (daCai) return;
    if (kieu === "dai") {
      try {
        if (localStorage.getItem(KHOA_AN) === "1") return;
      } catch {}
    }
    const ua = navigator.userAgent;
    const ios = /iphone|ipad|ipod/i.test(ua) || (/macintosh/i.test(ua) && navigator.maxTouchPoints > 1);
    const t = setTimeout(() => {
      if (ios) setDang(/crios|fxios|edgios|zalo|fban|fbav/i.test(ua) ? "ios-khac" : "ios-safari");
      else if (kieu === "menu") setDang("khac");
    }, 0);
    const nhan = (e: Event) => {
      e.preventDefault();
      setSuKien(e as SuKienCai);
      setDang("android");
    };
    const daXong = () => setDang("an");
    window.addEventListener("beforeinstallprompt", nhan);
    window.addEventListener("appinstalled", daXong);
    return () => {
      clearTimeout(t);
      window.removeEventListener("beforeinstallprompt", nhan);
      window.removeEventListener("appinstalled", daXong);
    };
  }, [kieu]);

  if (dang === "an") return null;

  const cai = async () => {
    if (!suKien) return;
    await suKien.prompt();
    const kq = await suKien.userChoice;
    if (kq.outcome === "accepted") setDang("an");
    setSuKien(null);
  };
  const dong = () => {
    try {
      localStorage.setItem(KHOA_AN, "1");
    } catch {}
    setDang("an");
  };
  const ghiChu =
    dang === "android"
      ? "Cài OMYN lên màn hình chính, mở như ứng dụng, không cần gõ địa chỉ."
      : dang === "ios-safari"
        ? "Bấm nút Chia sẻ ở thanh dưới Safari → “Thêm vào MH chính” → Thêm."
        : dang === "ios-khac"
          ? "Mở trang này bằng Safari, bấm Chia sẻ → “Thêm vào MH chính”."
          : "Mở bằng Chrome trên Android hoặc Safari trên iPhone, rồi chọn “Thêm vào màn hình chính”.";
  const nutCai = dang === "android" && suKien && (
    <button
      type="button"
      onClick={cai}
      className="flex h-9 shrink-0 items-center justify-center rounded-nho border border-nhan bg-nhan-nhat px-3.5 text-[13px] font-medium text-nhan-dam"
    >
      Cài ứng dụng
    </button>
  );

  if (kieu === "menu")
    return (
      <div className="border-t border-vien px-5 py-3.5">
        <div className="flex items-center gap-2">
          <Smartphone strokeWidth={1.7} className="h-4 w-4 shrink-0 text-muc-3" aria-hidden />
          <span className="nhan-muc">Cài lên điện thoại</span>
        </div>
        <p className="mt-1.5 text-[12.5px] leading-snug text-muc-3">{ghiChu}</p>
        {nutCai && <div className="mt-2.5 flex">{nutCai}</div>}
      </div>
    );

  return (
    <div className="mb-4 flex items-center gap-3 rounded-nho border border-vien bg-giay-tram px-3.5 py-2.5 lg:hidden">
      <Smartphone strokeWidth={1.7} className="h-5 w-5 shrink-0 text-nhan-dam" aria-hidden />
      <p className="min-w-0 flex-1 text-[12.5px] leading-snug text-muc-2">
        <span className="font-medium text-muc">Dùng OMYN như ứng dụng. </span>
        {ghiChu}
      </p>
      {nutCai}
      <button type="button" onClick={dong} aria-label="Ẩn gợi ý cài" className="shrink-0 p-1 text-muc-3">
        <X strokeWidth={1.7} className="h-4 w-4" aria-hidden />
      </button>
    </div>
  );
}

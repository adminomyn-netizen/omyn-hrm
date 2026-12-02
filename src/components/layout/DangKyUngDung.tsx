"use client";

import { useEffect } from "react";

/** Đăng ký service worker để nhận thông báo đẩy (chỉ trên bản chạy thật, https). */
export function DangKyUngDung() {
  useEffect(() => {
    (window as unknown as { __omynChay?: boolean }).__omynChay = true; // báo cho dải chẩn đoán máy cũ (layout gốc): trang đã chạy được
    if (
      !("serviceWorker" in navigator) ||
      process.env.NODE_ENV !== "production"
    )
      return;
    navigator.serviceWorker.register("/sw.js").catch(() => {
      /* trình duyệt chặn: bỏ qua, ứng dụng vẫn chạy bình thường */
    });
  }, []);
  return null;
}

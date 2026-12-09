"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Chon } from "@/components/ui/Chon";
import { NHAN_O, NUT_CHINH, O_NHAP } from "@/components/ui/dinh-dang";
import { createClient } from "@/lib/supabase/client";
import { xacNhanTaiLen, xinLinkTaiLen } from "@/app/(app)/nhan-su/ho-so-actions";
import { MIME_CHO_PHEP, kiemTraTep } from "@/lib/ho-so";

const KHO = "ho-so-nhan-vien";
const LOAI = "Hợp đồng lao động";

/** HCNS tải file hợp đồng (bản ký scan PDF/ảnh) cho một nhân viên, gắn với đúng bản hợp đồng hoặc để trống nếu là hợp đồng giấy cũ chưa nhập. */
export function TaiFileHopDong({ nhanVienId, dsHopDong }: { nhanVienId: string; dsHopDong: { id: string; nhan: string }[] }) {
  const router = useRouter();
  const inputTep = useRef<HTMLInputElement>(null);
  const [hopDong, setHopDong] = useState(dsHopDong[0]?.id ?? "cu");
  const [dangTai, setDangTai] = useState(false);
  const [loi, setLoi] = useState<string | undefined>();
  const [thongBao, setThongBao] = useState<string | undefined>();

  const taiLen = async () => {
    const tep = inputTep.current?.files?.[0];
    setLoi(undefined); setThongBao(undefined);
    if (!hopDong) return setLoi("Chọn hợp đồng cần gắn file.");
    if (!tep) return setLoi("Chọn file hợp đồng (PDF, JPG hoặc PNG, tối đa 10 MB).");
    const sai = kiemTraTep(tep.type, tep.size);
    if (sai) return setLoi(sai);
    setDangTai(true);
    try {
      const fd = new FormData();
      fd.set("nhan_vien_id", nhanVienId); fd.set("loai", LOAI); fd.set("mime", tep.type); fd.set("kich_thuoc", String(tep.size));
      const b1 = await xinLinkTaiLen(fd);
      if (b1.loi || !b1.duongDan || !b1.token) return setLoi(b1.loi ?? "Chưa mở được kho tệp.");
      const { error } = await createClient().storage.from(KHO).uploadToSignedUrl(b1.duongDan, b1.token, tep, { contentType: tep.type });
      if (error) return setLoi("Tải file lên chưa được. Kiểm tra mạng rồi thử lại.");
      const f2 = new FormData();
      f2.set("nhan_vien_id", nhanVienId); f2.set("duong_dan", b1.duongDan); f2.set("loai", LOAI); f2.set("ten_tep", tep.name); f2.set("hop_dong_id", hopDong === "cu" ? "" : hopDong);
      const b2 = await xacNhanTaiLen(f2);
      if (b2.loi) return setLoi(b2.loi);
      if (inputTep.current) inputTep.current.value = "";
      setThongBao("Đã tải file hợp đồng lên.");
      router.refresh();
    } finally { setDangTai(false); }
  };

  return (
    <div className="mt-4 border-t border-vien pt-3">
      <div className="mb-2 text-[12px] font-medium text-muc-3">Tải file hợp đồng (bản ký scan)</div>
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-[220px] flex-1"><label htmlFor="hd-ban" className={NHAN_O}>Gắn với hợp đồng</label>
          <Chon id="hd-ban" giaTri={hopDong} onDoi={setHopDong} luaChon={[...dsHopDong.map((h) => ({ gia_tri: h.id, nhan: h.nhan })), { gia_tri: "cu", nhan: "Hợp đồng giấy cũ, chưa nhập vào phần mềm" }]} />
        </div>
        <div className="min-w-[220px] flex-1"><label htmlFor="hd-tep" className={NHAN_O}>File (PDF, JPG, PNG · tối đa 10 MB)</label>
          <input id="hd-tep" ref={inputTep} type="file" accept={MIME_CHO_PHEP.join(",")} className={O_NHAP} />
        </div>
        <button type="button" className={NUT_CHINH} disabled={dangTai} onClick={taiLen}>{dangTai ? "Đang tải lên" : "Tải lên"}</button>
      </div>
      {loi && <p role="alert" className="mt-2 text-[13px] text-loi">{loi}</p>}
      {thongBao && <div role="status" className="mt-2 rounded-nho bg-nhan-nhat px-3 py-2 text-[13px] text-nhan-dam">{thongBao}</div>}
    </div>
  );
}

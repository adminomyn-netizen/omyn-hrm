"use client";

/** Chỗ trống "……" trên bản in hợp đồng: bấm vào gõ tay được ngay trên màn hình rồi in (không lưu vào dữ liệu). Bấm vào là chọn sẵn dấu chấm để gõ đè. */
export function ODienTay() {
  return (
    <span
      contentEditable
      suppressContentEditableWarning
      role="textbox"
      aria-label="Điền tay"
      title="Bấm để điền tay trước khi in"
      onFocus={(e) => {
        const el = e.currentTarget;
        if (el.textContent === "……………………") { const r = document.createRange(); r.selectNodeContents(el); const s = window.getSelection(); s?.removeAllRanges(); s?.addRange(r); }
      }}
      className="cursor-text rounded-sm outline-none hover:bg-nhan-nhat focus:bg-nhan-nhat print:bg-transparent"
    >
      ……………………
    </span>
  );
}

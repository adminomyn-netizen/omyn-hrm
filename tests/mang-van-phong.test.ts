import { describe, it, expect } from "vitest";
import { khoaMang, trongMangVanPhong } from "@/lib/dinh-vi";

describe("khoá mạng văn phòng", () => {
  it("IPv4 giữ nguyên, lấy phần đầu của x-forwarded-for", () => {
    expect(khoaMang("113.190.10.5")).toBe("113.190.10.5");
    expect(khoaMang(" 113.190.10.5, 10.0.0.1")).toBe("113.190.10.5");
    expect(khoaMang("::ffff:113.190.10.5")).toBe("113.190.10.5");
  });
  it("IPv6 gom về dải /64: hai máy cùng wifi ra cùng một khoá", () => {
    const a = khoaMang("2405:4802:1d5:aa10:1c2b:3d4e:5f60:7182");
    const b = khoaMang("2405:4802:01d5:aa10::abcd");
    expect(a).toBe("2405:4802:1d5:aa10::/64");
    expect(b).toBe(a);
    expect(khoaMang("2405:4802:1d5:aa11::1")).not.toBe(a);
  });
  it("rác → null", () => {
    for (const x of [null, undefined, "", "abc", "999.1.1.1", "1.2.3", "1::2::3", "zz::1"]) expect(khoaMang(x)).toBeNull();
  });
  it("trongMangVanPhong", () => {
    expect(trongMangVanPhong("113.190.10.5", ["113.190.10.5"])).toBe(true);
    expect(trongMangVanPhong("113.190.10.6", ["113.190.10.5"])).toBe(false);
    expect(trongMangVanPhong(null, ["113.190.10.5"])).toBe(false);
    expect(trongMangVanPhong("113.190.10.5", [])).toBe(false);
  });
});

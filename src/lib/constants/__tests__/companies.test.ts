import { describe, it, expect } from "vitest";
import {
  getCanonicalCompanyCode,
  getCompanyNameByCode,
  findCompanyBranch,
} from "../companies";

describe("companies constants", () => {
  it("resolves canonical company codes", () => {
    expect(getCanonicalCompanyCode()).toBe("TODAS");
    expect(getCanonicalCompanyCode("all")).toBe("TODAS");
    expect(getCanonicalCompanyCode("vb-agro")).toBe("2313");
    expect(getCanonicalCompanyCode("2345")).toBe("2313");
    expect(getCanonicalCompanyCode("ipf")).toBe("PURAFE");
    expect(getCanonicalCompanyCode("lorena")).toBe("VNMB");
    expect(getCanonicalCompanyCode("CUSTOM")).toBe("CUSTOM");
  });

  it("gets company name by code and finds branch by query", () => {
    expect(getCompanyNameByCode()).toBeUndefined();
    expect(getCompanyNameByCode("2313")).toBe("VB AGRO LTDA");
    expect(findCompanyBranch()).toBeUndefined();
    expect(findCompanyBranch("VBA")?.code).toBe("2345");
    expect(findCompanyBranch("Juína")?.code).toBe("2394");
  });
});

import { describe, it, expect, vi, beforeEach } from "vitest";
import { dashboardApi } from "../dashboard";
import { apiClient } from "@/lib/api-client";

vi.mock("@/lib/api-client", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/api-client")>();
  return {
    ...actual,
    apiClient: {
      get: vi.fn(),
      getRaw: vi.fn(),
    },
  };
});

describe("dashboardApi", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("calls basic dashboard endpoints with and without companyCode", async () => {
    vi.mocked(apiClient.get).mockResolvedValue({});

    await dashboardApi.getKpis();
    expect(apiClient.get).toHaveBeenCalledWith("/api/dashboard/kpis");

    await dashboardApi.getKpis("TODAS");
    expect(apiClient.get).toHaveBeenCalledWith("/api/dashboard/kpis");

    await dashboardApi.getKpis("EMP 01");
    expect(apiClient.get).toHaveBeenCalledWith("/api/dashboard/kpis?companyCode=EMP%2001");

    await dashboardApi.getRecentRfqs("EMP01");
    expect(apiClient.get).toHaveBeenCalledWith("/api/dashboard/recent-rfqs?companyCode=EMP01");

    await dashboardApi.getCategories("EMP01");
    expect(apiClient.get).toHaveBeenCalledWith("/api/dashboard/categories?companyCode=EMP01");

    await dashboardApi.getFilterOptions("EMP01");
    expect(apiClient.get).toHaveBeenCalledWith("/api/dashboard/filter-options?companyCode=EMP01");
  });

  it("builds query strings for getMonthlyEconomy, getSpendAnalytics, getEconomyAnalytics, and generateReport", async () => {
    vi.mocked(apiClient.get).mockResolvedValue({});

    await dashboardApi.getMonthlyEconomy("EMP01", "30d", "2026-01-01", "2026-01-31", "TI", "Fornecedor A");
    expect(apiClient.get).toHaveBeenCalledWith(
      "/api/dashboard/monthly-economy?companyCode=EMP01&category=TI&supplier=Fornecedor+A&period=30d&startDate=2026-01-01&endDate=2026-01-31",
    );

    await dashboardApi.getMonthlyEconomy("TODAS", "all", undefined, undefined, "Todos", "all");
    expect(apiClient.get).toHaveBeenCalledWith("/api/dashboard/monthly-economy");

    await dashboardApi.getSpendAnalytics("EMP01", "TI", "Forn", "90d", "2026-01-01", "2026-03-01");
    expect(apiClient.get).toHaveBeenCalledWith(
      "/api/dashboard/analytics/spend?companyCode=EMP01&category=TI&supplier=Forn&period=90d&startDate=2026-01-01&endDate=2026-03-01",
    );

    await dashboardApi.getEconomyAnalytics("EMP01", "TI", "Forn", "90d", "2026-01-01", "2026-03-01");
    expect(apiClient.get).toHaveBeenCalledWith(
      "/api/dashboard/analytics/economia?companyCode=EMP01&category=TI&supplier=Forn&period=90d&startDate=2026-01-01&endDate=2026-03-01",
    );

    await dashboardApi.generateReport("spend", "EMP01", "2026-01-01", "2026-01-31", "30d");
    expect(apiClient.get).toHaveBeenCalledWith(
      "/api/dashboard/reports/generate?type=spend&companyCode=EMP01&startDate=2026-01-01&endDate=2026-01-31&period=30d",
    );
  });

  it("downloadReportFile downloads blob with filename from Content-Disposition or fallback, and throws on non-ok", async () => {
    const createObjectURL = vi.fn(() => "blob:mock-url");
    const revokeObjectURL = vi.fn();
    window.URL.createObjectURL = createObjectURL;
    window.URL.revokeObjectURL = revokeObjectURL;
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});

    vi.mocked(apiClient.getRaw).mockResolvedValueOnce(
      new Response("excel-bytes", {
        status: 200,
        headers: { "content-disposition": 'attachment; filename="custom_report.xlsx"' },
      }),
    );

    const filename = await dashboardApi.downloadReportFile("orders", "excel", "EMP01", "2026-01-01", "2026-01-31", "30d");
    expect(filename).toBe("custom_report.xlsx");
    expect(clickSpy).toHaveBeenCalled();
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:mock-url");

    vi.mocked(apiClient.getRaw).mockResolvedValueOnce(
      new Response("pdf-bytes", { status: 200 }),
    );
    const fallbackName = await dashboardApi.downloadReportFile("savings", "pdf");
    expect(fallbackName).toMatch(/^relatorio_savings_\d+\.pdf$/);

    vi.mocked(apiClient.getRaw).mockResolvedValueOnce(new Response(null, { status: 500 }));
    await expect(dashboardApi.downloadReportFile("rfqs", "pdf")).rejects.toThrow(
      "Falha ao exportar relatório em PDF",
    );
  });
});

import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import CalendarFilter from "../CalendarFilter";

describe("CalendarFilter", () => {
  it("renders default label and opens popover with presets", () => {
    const onChange = vi.fn();
    render(<CalendarFilter value={{ mode: "all" }} onChange={onChange} />);

    expect(screen.getByText("Todo o Período")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { expanded: false }));

    expect(screen.getByText("Período")).toBeInTheDocument();
    expect(screen.getByText("Dia Único")).toBeInTheDocument();
    expect(screen.getByText("Últimos 7 dias")).toBeInTheDocument();
    expect(screen.getByText("Últimos 30 dias")).toBeInTheDocument();
    expect(screen.getByText("Últimos 90 dias")).toBeInTheDocument();
    expect(screen.getByText("Este Mês")).toBeInTheDocument();
  });

  it("applies all presets (all, today, 7d, 30d, 90d, month)", () => {
    const onChange = vi.fn();
    render(<CalendarFilter value={{ mode: "all" }} onChange={onChange} />);

    const openPopover = () => fireEvent.click(screen.getByRole("button", { expanded: false }));

    openPopover();
    fireEvent.click(screen.getByText("Hoje"));
    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ mode: "single", preset: "today" }),
    );

    openPopover();
    fireEvent.click(screen.getByText("Últimos 7 dias"));
    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ mode: "range", preset: "7d" }),
    );

    openPopover();
    fireEvent.click(screen.getByText("Últimos 30 dias"));
    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ mode: "range", preset: "30d" }),
    );

    openPopover();
    fireEvent.click(screen.getByText("Últimos 90 dias"));
    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ mode: "range", preset: "90d" }),
    );

    openPopover();
    fireEvent.click(screen.getByText("Este Mês"));
    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ mode: "range", preset: "month" }),
    );

    openPopover();
    fireEvent.click(screen.getAllByText("Todo o Período")[1]);
    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ mode: "all", preset: "all" }),
    );
  });

  it("supports navigating months, selecting range/single days, applying and clearing", () => {
    const onChange = vi.fn();
    render(
      <CalendarFilter
        value={{ mode: "range", startDate: "2026-05-10", endDate: "2026-05-15" }}
        onChange={onChange}
      />,
    );

    expect(screen.getByText("10/05/2026 até 15/05/2026")).toBeInTheDocument();

    // Clear button
    fireEvent.click(screen.getByTitle("Limpar filtro de data"));
    expect(onChange).toHaveBeenLastCalledWith({
      mode: "all",
      startDate: undefined,
      endDate: undefined,
      preset: "all",
    });

    // Open popover, navigate months, pick range days
    fireEvent.click(screen.getByRole("button", { expanded: false }));
    fireEvent.click(screen.getByTitle("Mês anterior"));
    fireEvent.click(screen.getByTitle("Próximo mês"));

    fireEvent.click(screen.getByText("12"));
    fireEvent.click(screen.getByText("5")); // earlier day swaps start/end
    fireEvent.click(screen.getByText("Aplicar"));
    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({
        mode: "range",
        startDate: "2026-05-05",
        endDate: "2026-05-12",
      }),
    );

    // Single day mode
    fireEvent.click(screen.getByRole("button", { expanded: false }));
    fireEvent.click(screen.getByText("Dia Único"));
    fireEvent.click(screen.getByText("20"));
    fireEvent.click(screen.getByText("Aplicar"));
    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({
        mode: "single",
        startDate: "2026-05-20",
        endDate: "2026-05-20",
      }),
    );

    // Click outside closes popover
    fireEvent.click(screen.getByRole("button", { expanded: false }));
    expect(screen.getByText("Período")).toBeInTheDocument();
    fireEvent.mouseDown(document.body);
    expect(screen.queryByText("Período")).not.toBeInTheDocument();
  });
});

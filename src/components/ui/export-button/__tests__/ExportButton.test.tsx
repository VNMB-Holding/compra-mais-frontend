import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import ExportButton from "../ExportButton";

describe("ExportButton", () => {
  it("exports default type and dropdown options", () => {
    const onExport = vi.fn();
    render(<ExportButton onExport={onExport} defaultType="PDF" />);

    fireEvent.click(screen.getByText("Exportar"));
    expect(onExport).toHaveBeenCalledWith("PDF");

    fireEvent.click(screen.getByLabelText("Opções de exportação"));
    expect(screen.getByText("Documento PDF (.pdf)")).toBeInTheDocument();
    expect(screen.getByText("Planilha Excel (.xlsx)")).toBeInTheDocument();

    fireEvent.click(screen.getByText("Planilha Excel (.xlsx)"));
    expect(onExport).toHaveBeenCalledWith("XLS");
    expect(screen.queryByText("Planilha Excel (.xlsx)")).not.toBeInTheDocument();

    fireEvent.click(screen.getByLabelText("Opções de exportação"));
    fireEvent.mouseDown(document.body);
    expect(screen.queryByText("Documento PDF (.pdf)")).not.toBeInTheDocument();
  });
});

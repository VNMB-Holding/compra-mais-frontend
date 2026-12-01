import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, act } from "@testing-library/react";
import { ToastProvider, useToast } from "../ToastContext";

function ToastConsumer() {
  const { toasts, toast, dismiss } = useToast();
  return (
    <div>
      <span data-testid="count">{toasts.length}</span>
      <button onClick={() => toast({ variant: "success", title: "Salvo", duration: 1000 })}>
        Add
      </button>
      <button onClick={() => toast({ variant: "info", title: "Persistente", duration: 0 })}>
        AddPersistent
      </button>
      {toasts.map((t) => (
        <div key={t.id}>
          <span>{t.title}</span>
          <button onClick={() => dismiss(t.id)}>Dismiss {t.id}</button>
        </div>
      ))}
    </div>
  );
}

describe("ToastContext", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("throws if useToast is used outside ToastProvider", () => {
    const Bad = () => {
      useToast();
      return null;
    };
    expect(() => render(<Bad />)).toThrow("useToast must be used inside <ToastProvider>");
  });

  it("adds, auto-dismisses, and manually dismisses toasts", async () => {
    vi.useFakeTimers();
    render(
      <ToastProvider>
        <ToastConsumer />
      </ToastProvider>,
    );

    act(() => {
      screen.getByText("Add").click();
      screen.getByText("AddPersistent").click();
    });

    expect(screen.getByTestId("count").textContent).toBe("2");
    expect(screen.getByText("Salvo")).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(1100);
    });
    expect(screen.getByTestId("count").textContent).toBe("1");
    expect(screen.queryByText("Salvo")).not.toBeInTheDocument();

    act(() => {
      screen.getByText(/Dismiss toast-2/).click();
    });
    expect(screen.getByTestId("count").textContent).toBe("0");
  });
});

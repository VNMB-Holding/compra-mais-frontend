import { describe, it, expect } from "vitest";
import { render } from "@testing-library/react";
import Skeleton, {
  TableSkeleton,
  CardSkeleton,
  KpiCardSkeleton,
  ChartSkeleton,
} from "../Skeleton";

describe("Skeleton components", () => {
  it("renders all skeleton variants", () => {
    const { container } = render(
      <div>
        <Skeleton variant="circular" width={40} height={40} />
        <TableSkeleton rows={2} columns={3} />
        <CardSkeleton height={150} />
        <KpiCardSkeleton hasLink={true} />
        <ChartSkeleton type="bar" barsCount={4} />
        <ChartSkeleton type="donut" showHeader={false} />
      </div>,
    );
    expect(container.firstChild).toBeInTheDocument();
  });
});

declare module "recharts" {
  import type { ComponentType, ReactNode } from "react";

  type ChartProps = {
    children?: ReactNode;
    data?: unknown[];
    width?: number | string;
    height?: number | string;
    [key: string]: unknown;
  };

  export const Area: ComponentType<ChartProps>;
  export const AreaChart: ComponentType<ChartProps>;
  export const CartesianGrid: ComponentType<ChartProps>;
  export const ResponsiveContainer: ComponentType<ChartProps>;
  export const Tooltip: ComponentType<ChartProps>;
  export const XAxis: ComponentType<ChartProps>;
  export const YAxis: ComponentType<ChartProps>;
}

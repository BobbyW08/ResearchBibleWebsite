"use client";

import {
  createColumnHelper,
  useReactTable,
  getCoreRowModel,
  flexRender,
} from "@tanstack/react-table";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { LookalikeItem } from "@/lib/dashboard-data";

const columnHelper = createColumnHelper<LookalikeItem>();

const columns = [
  columnHelper.accessor("label", {
    header: () => <span>Looks like</span>,
    cell: (info) => (
      <span className="text-sm font-medium">{info.getValue()}</span>
    ),
  }),
  columnHelper.accessor("howItLooksSimilar", {
    header: () => <span>Why it gets confused</span>,
    cell: (info) => (
      <span className="text-sm text-muted-foreground">{info.getValue()}</span>
    ),
  }),
  columnHelper.accessor("keyDifference", {
    header: () => <span>The key difference</span>,
    cell: (info) => (
      <span className="text-sm text-muted-foreground">{info.getValue()}</span>
    ),
  }),
];

// "What looks like this but isn't" comparison table — same React Table +
// shadcn Table pattern as components/dashboard/disagreement-table.tsx, no
// CSV export (this one's for reading in place, not taking away).
export function LookalikesTable({ items }: { items: LookalikeItem[] }) {
  const table = useReactTable({
    data: items,
    columns,
    getCoreRowModel: getCoreRowModel(),
  });

  return (
    <div className="border rounded-md border-border overflow-hidden">
      <div className="overflow-x-auto">
        <Table className="min-w-full">
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header) => (
                  <TableHead
                    key={header.id}
                    className="text-sm font-medium text-left border-b border-border px-4 py-3 h-auto"
                  >
                    {header.isPlaceholder
                      ? null
                      : flexRender(header.column.columnDef.header, header.getContext())}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody className="divide-y divide-border">
            {table.getRowModel().rows.map((row) => (
              <TableRow key={row.id}>
                {row.getVisibleCells().map((cell) => (
                  <TableCell key={cell.id} className="px-4 py-3 align-top">
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

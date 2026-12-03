import React from "react";
import { cn } from "@/lib/utils";
import { Loading } from "./Loading";

export interface TableColumn<T> {
  key: string;
  header: string;
  render: (row: T) => React.ReactNode;
  className?: string;
}

interface TableProps<T> {
  columns: TableColumn<T>[];
  data: T[];
  rowKey: (row: T) => string;
  loading?: boolean;
  emptyMessage?: string;
  className?: string;
}

export function Table<T>({
  columns,
  data,
  rowKey,
  loading = false,
  emptyMessage = "No records found.",
  className,
}: TableProps<T>) {
  if (loading) {
    return (
      <div className="bg-[#FFFFFF] border border-slate-200 rounded-xl">
        <Loading text="Loading table..." />
      </div>
    );
  }

  return (
    <div
      className={cn(
        "w-full overflow-x-auto bg-[#FFFFFF] border border-slate-200 rounded-xl shadow-sm",
        className
      )}
    >
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="bg-[#172554] text-white text-xs uppercase tracking-wider">
            {columns.map((col) => (
              <th
                key={col.key}
                className={cn("px-4 py-3 font-semibold", col.className)}
              >
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 text-sm text-[#0F172A]">
          {data.length === 0 ? (
            <tr>
              <td
                colSpan={columns.length}
                className="px-4 py-8 text-center text-slate-500"
              >
                {emptyMessage}
              </td>
            </tr>
          ) : (
            data.map((row) => (
              <tr
                key={rowKey(row)}
                className="hover:bg-[#F8FAFC] transition-colors"
              >
                {columns.map((col) => (
                  <td
                    key={col.key}
                    className={cn("px-4 py-3", col.className)}
                  >
                    {col.render(row)}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
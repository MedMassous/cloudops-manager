
"use client";

import type { LucideIcon } from "lucide-react";

type ResourcePageProps = {
  title: string;
  description: string;
  icon: LucideIcon;
  columns: string[];
  rows: string[][];
};

export default function ResourcePage({
  title,
  description,
  icon: Icon,
  columns,
  rows,
}: ResourcePageProps) {
  return (
    <main className="min-h-screen bg-slate-100 p-5 text-slate-900 md:p-8">
      <header className="mb-8">
        <p className="text-sm text-slate-500">
          CloudOps Manager / {title}
        </p>

        <div className="mt-2 flex items-center gap-3">
          <div className="rounded-lg bg-blue-100 p-3 text-blue-700">
            <Icon size={24} />
          </div>

          <div>
            <h1 className="text-2xl font-bold">{title}</h1>
            <p className="mt-1 text-sm text-slate-500">
              {description}
            </p>
          </div>
        </div>
      </header>

      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-5">
          <h2 className="font-semibold">{title} overview</h2>
          <p className="mt-1 text-sm text-slate-500">
            {rows.length} records
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                {columns.map((column) => (
                  <th key={column} className="px-3 py-3 font-medium">
                    {column}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody>
              {rows.map((row, index) => (
                <tr key={index} className="border-b border-slate-100">
                  {row.map((value, columnIndex) => (
                    <td key={columnIndex} className="px-3 py-4">
                      {value}
                    </td>
                  ))}
                </tr>
              ))}

              {rows.length === 0 && (
                <tr>
                  <td
                    colSpan={columns.length}
                    className="px-3 py-8 text-center text-slate-500"
                  >
                    No records found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <p className="mt-5 text-xs text-slate-500">
        CloudOps Manager
      </p>
    </main>
  );
}

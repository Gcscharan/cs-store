import React, { useState } from "react";
import { AlertTriangle, ChevronDown, ChevronUp, Clock3, RefreshCw, RotateCcw, X } from "lucide-react";
import {
  useCreateAdminInventoryAdjustmentMutation,
  useGetAdminInventoryAdjustmentsQuery,
  useGetAdminInventoryQuery,
  type AdminInventoryItem,
} from "../features/admin/adminInventoryApi";

const PAGE_SIZE = 30;

function createIdempotencyKey() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `inventory-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

const AdminInventoryPage: React.FC = () => {
  const [page, setPage] = useState(1);
  const [historyProductId, setHistoryProductId] = useState<string | undefined>();
  const [selected, setSelected] = useState<AdminInventoryItem | null>(null);
  const [delta, setDelta] = useState("");
  const [reason, setReason] = useState("");
  const [formError, setFormError] = useState("");
  const [pendingKey, setPendingKey] = useState("");
  const inventory = useGetAdminInventoryQuery({ page, limit: PAGE_SIZE });
  const history = useGetAdminInventoryAdjustmentsQuery(
    { productId: historyProductId, page: 1, limit: 10 },
    { skip: !historyProductId },
  );
  const [createAdjustment, adjustmentState] = useCreateAdminInventoryAdjustmentMutation();
  const items = inventory.data?.items ?? [];
  const pages = Math.max(1, Math.ceil((inventory.data?.total ?? 0) / PAGE_SIZE));

  const openAdjustment = (item: AdminInventoryItem) => {
    setSelected(item);
    setDelta("");
    setReason("");
    setFormError("");
    setPendingKey("");
  };

  const submitAdjustment = async (event: React.FormEvent) => {
    event.preventDefault();
    const change = Number(delta);
    const cleanReason = reason.trim();
    if (!selected || !Number.isFinite(change) || change === 0 || !cleanReason) {
      setFormError("Enter a non-zero quantity change and a reason.");
      return;
    }
    const key = pendingKey || createIdempotencyKey();
    setPendingKey(key);
    setFormError("");
    try {
      await createAdjustment({
        productId: selected.productId,
        delta: change,
        reason: cleanReason,
        idempotencyKey: key,
      }).unwrap();
      setSelected(null);
    } catch (error) {
      const issue = error as { data?: { message?: string; error?: string }; message?: string };
      setFormError(issue.data?.message || issue.data?.error || issue.message || "Stock was not changed. Try again.");
    }
  };

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-indigo-600">Operations</p>
            <h1 className="mt-1 text-2xl font-bold text-gray-900">Inventory management</h1>
            <p className="mt-1 text-sm text-gray-600">Physical, reserved and sellable stock with an auditable adjustment history.</p>
          </div>
          <button type="button" onClick={() => inventory.refetch()} className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50">
            <RefreshCw size={16} className={inventory.isFetching ? "animate-spin" : ""} /> Refresh
          </button>
        </header>

        <section className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <SummaryCard label="Products in inventory" value={inventory.data?.total ?? "—"} />
          <SummaryCard label="Low stock on this page" value={items.filter((item) => item.isLowStock).length} warning={items.some((item) => item.isLowStock)} />
          <SummaryCard label="Critical stock on this page" value={items.filter((item) => item.isCriticalStock).length} warning={items.some((item) => item.isCriticalStock)} />
        </section>

        {inventory.error ? (
          <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            Could not load inventory. <button className="font-bold underline" onClick={() => inventory.refetch()}>Try again</button>
          </div>
        ) : inventory.isLoading ? (
          <div className="rounded-xl border bg-white p-12 text-center text-gray-500">Loading inventory…</div>
        ) : items.length === 0 ? (
          <div className="rounded-xl border bg-white p-12 text-center text-gray-500">No products found in inventory.</div>
        ) : (
          <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>{["Product", "Physical", "Reserved", "Available", "Thresholds", "Status", "Actions"].map((label) => <th key={label} scope="col" className="px-4 py-3 text-left text-xs font-bold uppercase tracking-wide text-gray-500">{label}</th>)}</tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {items.map((item) => (
                    <React.Fragment key={item.productId}>
                      <tr className="hover:bg-gray-50">
                        <td className="min-w-52 px-4 py-4"><div className="font-semibold text-gray-900">{item.name}</div><div className="mt-1 text-xs text-gray-500">{item.sku || item.productId}</div></td>
                        <td className="px-4 py-4 font-medium text-gray-800">{item.stock}</td>
                        <td className="px-4 py-4 text-gray-700">{item.reservedStock}</td>
                        <td className="px-4 py-4"><span className={`font-bold ${item.isCriticalStock ? "text-red-700" : item.isLowStock ? "text-amber-700" : "text-emerald-700"}`}>{item.availableStock}</span></td>
                        <td className="whitespace-nowrap px-4 py-4 text-xs text-gray-600">Low {item.lowStockThreshold} · Critical {item.criticalStockThreshold}</td>
                        <td className="px-4 py-4">
                          {item.invariantViolation ? <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2 py-1 text-xs font-bold text-red-800"><AlertTriangle size={13} /> Stock invariant</span> : item.isCriticalStock ? <StockBadge tone="red">Critical</StockBadge> : item.isLowStock ? <StockBadge tone="amber">Low stock</StockBadge> : <StockBadge tone="green">Healthy</StockBadge>}
                        </td>
                        <td className="whitespace-nowrap px-4 py-4"><div className="flex gap-2">
                          <button type="button" onClick={() => setHistoryProductId(historyProductId === item.productId ? undefined : item.productId)} className="inline-flex items-center gap-1 rounded-md border px-2.5 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-50" aria-expanded={historyProductId === item.productId}><Clock3 size={14} /> History {historyProductId === item.productId ? <ChevronUp size={14} /> : <ChevronDown size={14} />}</button>
                          <button type="button" onClick={() => openAdjustment(item)} className="rounded-md bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-indigo-700">Adjust stock</button>
                        </div></td>
                      </tr>
                      {historyProductId === item.productId && <tr><td colSpan={7} className="bg-gray-50 px-4 py-4">
                        {history.isLoading ? <p className="text-sm text-gray-500">Loading adjustment history…</p> : history.error ? <p role="alert" className="text-sm text-red-700">Could not load adjustment history. <button className="font-bold underline" onClick={() => history.refetch()}>Retry</button></p> : !history.data?.items.length ? <p className="text-sm text-gray-500">No stock adjustments recorded.</p> : <div className="space-y-2">{history.data.items.map((record) => <div key={record.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white px-3 py-2 text-sm"><span className={`font-bold ${record.delta > 0 ? "text-emerald-700" : "text-red-700"}`}>{record.delta > 0 ? "+" : ""}{record.delta} units</span><span className="flex-1 text-gray-700">{record.reason}</span><span className="text-xs text-gray-500">{record.beforeStock} → {record.afterStock} · Available {record.availableStock}</span><time className="text-xs text-gray-500">{new Date(record.createdAt).toLocaleString()}</time></div>)}</div>}
                      </td></tr>}
                    </React.Fragment>
                  ))}
                </tbody>
              </table>
            </div>
            <footer className="flex items-center justify-between border-t px-4 py-3">
              <span className="text-sm text-gray-600">Page {page} of {pages} · {inventory.data?.total ?? 0} products</span>
              <div className="flex gap-2"><button type="button" disabled={page <= 1} onClick={() => setPage((current) => current - 1)} className="rounded-md border px-3 py-1.5 text-sm disabled:cursor-not-allowed disabled:opacity-40">Previous</button><button type="button" disabled={page >= pages} onClick={() => setPage((current) => current + 1)} className="rounded-md border px-3 py-1.5 text-sm disabled:cursor-not-allowed disabled:opacity-40">Next</button></div>
            </footer>
          </div>
        )}
      </div>

      {selected && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !adjustmentState.isLoading) setSelected(null); }}>
        <section role="dialog" aria-modal="true" aria-labelledby="inventory-adjust-title" className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
          <div className="mb-4 flex items-start justify-between"><div><h2 id="inventory-adjust-title" className="text-lg font-bold text-gray-900">Adjust stock</h2><p className="mt-1 text-sm text-gray-600">{selected.name}</p></div><button type="button" aria-label="Close" onClick={() => setSelected(null)} disabled={adjustmentState.isLoading} className="rounded-md p-1 text-gray-500 hover:bg-gray-100"><X size={20} /></button></div>
          <div className="mb-4 rounded-lg bg-gray-50 p-3 text-sm text-gray-700">Physical <b>{selected.stock}</b> · Reserved <b>{selected.reservedStock}</b> · Available <b>{selected.availableStock}</b></div>
          <form onSubmit={submitAdjustment} className="space-y-4">
            <label className="block text-sm font-semibold text-gray-700">Quantity change
              <input autoFocus type="number" step="any" value={delta} onChange={(event) => setDelta(event.target.value)} placeholder="12 or -3" className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 font-normal focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100" />
            </label>
            <label className="block text-sm font-semibold text-gray-700">Reason
              <textarea required maxLength={200} value={reason} onChange={(event) => setReason(event.target.value)} placeholder="Explain the stock change" rows={3} className="mt-1 w-full resize-y rounded-lg border border-gray-300 px-3 py-2 font-normal focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100" />
            </label>
            {formError && <p role="alert" className="text-sm font-medium text-red-700">{formError}</p>}
            <p className="text-xs text-gray-500">Positive values add stock; negative values remove stock. The server prevents changes below reserved quantity.</p>
            <div className="flex justify-end gap-2"><button type="button" disabled={adjustmentState.isLoading} onClick={() => setSelected(null)} className="rounded-lg border px-4 py-2 text-sm font-semibold text-gray-700 disabled:opacity-50">Cancel</button><button type="submit" disabled={adjustmentState.isLoading} className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-bold text-white disabled:opacity-60">{adjustmentState.isLoading && <RotateCcw size={15} className="animate-spin" />}Save adjustment</button></div>
          </form>
        </section>
      </div>}
    </main>
  );
};

const SummaryCard: React.FC<{ label: string; value: string | number; warning?: boolean }> = ({ label, value, warning }) => <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm"><p className="text-xs font-bold uppercase tracking-wide text-gray-500">{label}</p><p className={`mt-2 text-2xl font-black ${warning ? "text-amber-700" : "text-gray-900"}`}>{value}</p></div>;
const StockBadge: React.FC<{ tone: "red" | "amber" | "green"; children: React.ReactNode }> = ({ tone, children }) => <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${tone === "red" ? "bg-red-100 text-red-800" : tone === "amber" ? "bg-amber-100 text-amber-800" : "bg-emerald-100 text-emerald-800"}`}>{children}</span>;

export default AdminInventoryPage;

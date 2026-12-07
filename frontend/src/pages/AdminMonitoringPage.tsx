import { useCallback, useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { Activity, AlertTriangle, CheckCircle2, Clock3, RefreshCw, XCircle } from "lucide-react";
import { RootState } from "../store";
import { toApiUrl } from "../config/runtime";

type EndpointState = "loading" | "ok" | "degraded" | "unavailable" | "error";
type MonitoringResult = { state: EndpointState; data?: unknown; message?: string; checkedAt?: string };

const endpointDefinitions = [
  { key: "application", title: "Application metrics", path: "/internal/metrics", optional: false },
  { key: "payments", title: "Payment health", path: "/internal/payment-health", optional: false },
  { key: "notifications", title: "Notification health", path: "/internal/notification-health", optional: false },
  { key: "queues", title: "Queue metrics", path: "/metrics/queues", optional: true },
] as const;

function statusForResponse(data: any, responseOk: boolean): EndpointState {
  if (!responseOk || data?.status === "unhealthy" || data?.status === "not_ready") return "degraded";
  if (data?.status === "degraded") return "degraded";
  return "ok";
}

function formatJson(value: unknown): string {
  if (value == null) return "No data returned.";
  return JSON.stringify(value, null, 2);
}

function MonitoringCard({ title, result, onRetry }: { title: string; result: MonitoringResult; onRetry: () => void }) {
  const stateLabel: Record<EndpointState, string> = {
    loading: "Loading",
    ok: "Available",
    degraded: "Degraded",
    unavailable: "Unavailable",
    error: "Request failed",
  };
  const Icon = result.state === "ok" ? CheckCircle2 : result.state === "loading" ? Clock3 : result.state === "unavailable" ? Activity : AlertTriangle;
  const tone = result.state === "ok" ? "text-emerald-700 bg-emerald-50" : result.state === "loading" ? "text-slate-600 bg-slate-100" : "text-amber-800 bg-amber-50";

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-semibold text-slate-900">{title}</h2>
          <p className={`mt-2 inline-flex items-center gap-2 rounded-full px-3 py-1 text-sm font-medium ${tone}`}>
            <Icon size={16} aria-hidden="true" />{stateLabel[result.state]}
          </p>
        </div>
        {(result.state === "error" || result.state === "degraded") && (
          <button type="button" onClick={onRetry} className="inline-flex items-center gap-2 rounded border px-3 py-2 text-sm hover:bg-slate-50">
            <RefreshCw size={15} aria-hidden="true" /> Retry
          </button>
        )}
      </div>
      {result.message && <p role="status" className="mt-3 text-sm text-slate-600">{result.message}</p>}
      {result.checkedAt && <p className="mt-3 text-xs text-slate-500">Checked {new Date(result.checkedAt).toLocaleString()}</p>}
      {result.data !== undefined && (
        <details className="mt-4">
          <summary className="cursor-pointer text-sm font-medium text-slate-700">View returned metrics</summary>
          <pre className="mt-3 max-h-80 overflow-auto rounded-lg bg-slate-950 p-4 text-xs text-slate-100">{formatJson(result.data)}</pre>
        </details>
      )}
    </section>
  );
}

export default function AdminMonitoringPage() {
  const accessToken = useSelector((state: RootState) => state.auth?.tokens?.accessToken);
  const [results, setResults] = useState<Record<string, MonitoringResult>>({});
  const [refreshing, setRefreshing] = useState(false);

  const loadEndpoint = useCallback(async (definition: (typeof endpointDefinitions)[number]) => {
    if (!accessToken) {
      setResults((previous) => ({ ...previous, [definition.key]: { state: "error", message: "Sign in as an administrator to view monitoring data." } }));
      return;
    }
    setResults((previous) => ({ ...previous, [definition.key]: { state: "loading" } }));
    try {
      const response = await fetch(toApiUrl(definition.path), { headers: { Authorization: `Bearer ${accessToken}` } });
      const data = await response.json().catch(() => null);
      if (definition.optional && (response.status === 404 || response.status === 503)) {
        setResults((previous) => ({
          ...previous,
          [definition.key]: {
            state: "unavailable",
            data: data ?? undefined,
            checkedAt: new Date().toISOString(),
            message: response.status === 503
              ? "Queue metrics are unavailable from this server configuration."
              : "Queue metrics are not exposed by this server configuration.",
          },
        }));
        return;
      }
      const state = statusForResponse(data, response.ok);
      setResults((previous) => ({
        ...previous,
        [definition.key]: {
          state,
          data: data ?? undefined,
          checkedAt: new Date().toISOString(),
          message: response.status === 401 ? "Your session could not be authorized. Sign in again and retry." : response.status === 403 ? "This account cannot view monitoring data." : !response.ok ? (data?.error || data?.message || `Request failed (${response.status}).`) : undefined,
        },
      }));
    } catch {
      setResults((previous) => ({ ...previous, [definition.key]: { state: "error", message: "Could not reach this monitoring endpoint." } }));
    }
  }, [accessToken]);

  const refreshAll = useCallback(async () => {
    setRefreshing(true);
    await Promise.all(endpointDefinitions.map(loadEndpoint));
    setRefreshing(false);
  }, [loadEndpoint]);

  useEffect(() => { void refreshAll(); }, [refreshAll]);

  return (
    <main className="min-h-screen bg-slate-50 p-5 md:p-8">
      <div className="mx-auto max-w-6xl">
        <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-3"><Activity className="text-indigo-700" /><h1 className="text-2xl font-bold text-slate-900">Platform monitoring</h1></div>
            <p className="mt-2 text-sm text-slate-600">Live responses from configured admin monitoring endpoints. Missing optional endpoints are shown as unavailable, not zero.</p>
          </div>
          <button type="button" onClick={() => void refreshAll()} disabled={refreshing} className="inline-flex items-center gap-2 rounded-lg bg-indigo-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">
            <RefreshCw size={16} className={refreshing ? "animate-spin" : ""} aria-hidden="true" /> Refresh all
          </button>
        </header>
        <div className="grid gap-4 lg:grid-cols-2">
          {endpointDefinitions.map((definition) => (
            <MonitoringCard key={definition.key} title={definition.title} result={results[definition.key] ?? { state: "loading" }} onRetry={() => void loadEndpoint(definition)} />
          ))}
        </div>
        <p className="mt-6 flex items-center gap-2 text-xs text-slate-500"><XCircle size={14} aria-hidden="true" /> Metrics are operational snapshots, not a guarantee of service availability.</p>
      </div>
    </main>
  );
}

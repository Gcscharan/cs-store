import React, { useState } from "react";

interface OrderCancellationActionProps {
  orderId: string;
  orderStatus?: string;
  accessToken?: string;
  onCancelled: (order: unknown) => void;
}

/** Customer cancellation is supported by the API only while an order is CREATED. */
const OrderCancellationAction: React.FC<OrderCancellationActionProps> = ({
  orderId,
  orderStatus,
  accessToken,
  onCancelled,
}) => {
  const [confirming, setConfirming] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const canCancel = String(orderStatus || "").trim().toUpperCase() === "CREATED";

  if (!canCancel) return null;

  const cancelOrder = async () => {
    setIsSubmitting(true);
    setError(null);
    try {
      const response = await fetch(`/api/orders/${encodeURIComponent(orderId)}/cancel`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
        },
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data?.message || data?.error || "Unable to cancel this order. Please try again.");
      }
      if (!data?.order) {
        throw new Error("The order was cancelled, but its updated status could not be loaded. Refresh the page to confirm.");
      }
      onCancelled(data.order);
      setConfirming(false);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to cancel this order. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="rounded-lg border border-amber-200 bg-amber-50 p-4" aria-label="Order cancellation">
      <h3 className="font-semibold text-gray-900">Cancel this order?</h3>
      <p className="mt-1 text-sm text-gray-700">
        Customer cancellation is available while the order is in its initial status.
      </p>
      {error && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}
      {!confirming ? (
        <button
          type="button"
          onClick={() => { setError(null); setConfirming(true); }}
          className="mt-3 rounded-md border border-red-300 px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-50"
        >
          Cancel order
        </button>
      ) : (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={cancelOrder}
            disabled={isSubmitting}
            className="rounded-md bg-red-600 px-3 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting ? "Cancelling…" : "Confirm cancellation"}
          </button>
          <button
            type="button"
            onClick={() => { setConfirming(false); setError(null); }}
            disabled={isSubmitting}
            className="rounded-md bg-white px-3 py-2 text-sm font-medium text-gray-700 ring-1 ring-gray-300 disabled:cursor-not-allowed disabled:opacity-60"
          >
            Keep order
          </button>
        </div>
      )}
    </section>
  );
};

export default OrderCancellationAction;

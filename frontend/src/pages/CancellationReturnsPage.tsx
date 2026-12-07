import React from "react";
import { motion } from "framer-motion";
import { ArrowLeft, AlertCircle, Package, XCircle } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";

const CancellationReturnsPage: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <button
            onClick={() => navigate("/")}
            className="flex items-center space-x-2 text-gray-600 hover:text-gray-900 transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
            <span>Back to Home</span>
          </button>
          <h1 className="text-2xl font-bold text-gray-900">Cancellation, returns and refunds</h1>
          <div />
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-10">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="bg-white rounded-lg shadow-sm border border-gray-200 p-8"
        >
          <p className="text-sm leading-6 text-gray-700 mb-6">
            These are the options currently available in the app. The app does not currently provide a customer return or refund request flow. This page does not promise return eligibility, refund timing, or refund outcomes.
          </p>

          <section className="mb-7">
            <div className="flex items-center gap-2 mb-3">
              <XCircle className="h-5 w-5 text-orange-500" />
              <h2 className="text-lg font-semibold text-gray-900">Order cancellation</h2>
            </div>
            <p className="text-sm leading-6 text-gray-700">
              If cancellation is available for your order, use the cancellation action on its order details page. Availability is determined by the current order status; the app will show the action only when the server allows it. A cancellation request is not a promise of a particular refund amount or timing.
            </p>
            <Link to="/orders" className="inline-block mt-3 text-sm font-medium text-orange-700 hover:underline">
              View your orders
            </Link>
          </section>

          <section className="mb-7">
            <div className="flex items-center gap-2 mb-3">
              <Package className="h-5 w-5 text-orange-500" />
              <h2 className="text-lg font-semibold text-gray-900">Returns and refunds</h2>
            </div>
            <p className="text-sm leading-6 text-gray-700">
              Customer return and refund requests are not currently available in the app. Refund processing updates, when present, are shown with the order. Contact support for questions about a specific order.
            </p>
            <Link to="/help-support" className="inline-block mt-3 text-sm font-medium text-orange-700 hover:underline">
              Open Help &amp; Support
            </Link>
          </section>

          <div className="flex items-start gap-3 rounded-lg bg-amber-50 border border-amber-200 p-4 text-sm text-amber-900">
            <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
            <p>
              If an order is marked failed or returned, contact support so the order can be reviewed. The app does not currently let customers create a return request or choose a refund outcome.
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default CancellationReturnsPage;

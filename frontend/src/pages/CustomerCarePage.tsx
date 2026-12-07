import React, { useState } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import { RootState } from "../store";
import {
  useCreateSupportRequestMutation,
  useGetMySupportRequestsQuery,
  useGetOrdersQuery,
  useReplyToSupportRequestMutation,
} from "../store/api";
import { useToast } from "../components/AccessibleToast";
import {
  HelpCircle,
  ArrowRight,
  CheckCircle,
  Truck,
  RefreshCw,
  CreditCard,
  Gift,
  ArrowLeft,
} from "lucide-react";

const CustomerCarePage: React.FC = () => {
  const navigate = useNavigate();
  const auth = useSelector((state: RootState) => state.auth);
  const { success, error: showError } = useToast();
  const [createSupportRequest, { isLoading: isSubmitting }] =
    useCreateSupportRequestMutation();
  const [activeTab, setActiveTab] = useState("contact");
  const [requestPage, setRequestPage] = useState(1);
  const [expandedRequestId, setExpandedRequestId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");
  const [replyToSupportRequest, { isLoading: isReplying }] = useReplyToSupportRequestMutation();
  const { currentData: myRequests, isFetching: requestsFetching, error: requestsError, refetch: refetchRequests } = useGetMySupportRequestsQuery(
    { page: requestPage, limit: 20 },
    { skip: activeTab !== "requests" || !auth.isAuthenticated }
  );
  const { currentData: ordersData } = useGetOrdersQuery(undefined, { skip: !auth.isAuthenticated });
  const orders: any[] = Array.isArray(ordersData?.orders) ? ordersData.orders : [];
  const [formData, setFormData] = useState({
    phone: "",
    orderId: "",
    subject: "",
    message: "",
    category: "general",
  });

  const handleInputChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >
  ) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!auth.isAuthenticated) {
      showError(
        "Please log in to submit",
        "Log in to raise and track a support request."
      );
      navigate("/login");
      return;
    }

    const message = formData.message.trim();
    if (message.length < 3) {
      showError("Please describe your issue", "Add a few more details.");
      return;
    }
    const phone = formData.phone.trim();
    if (phone && !/^\d{10}$/.test(phone)) {
      showError("Invalid phone", "Phone number must be 10 digits.");
      return;
    }

    try {
      await createSupportRequest({
        category: formData.category,
        subject: formData.subject.trim() || undefined,
        message,
        contactPhone: phone || undefined,
        orderId: formData.orderId || undefined,
      }).unwrap();
      success("Request submitted", "Your support request has been recorded.");
      setRequestPage(1);
      setActiveTab("requests");
      setFormData({
        phone: "",
        orderId: "",
        subject: "",
        message: "",
        category: "general",
      });
    } catch (err: any) {
      if (err?.status === 401) {
        navigate("/login");
      } else {
        showError(
          "Could not send message",
          err?.data?.error || "Please try again."
        );
      }
    }
  };

  const handleReply = async (requestId: string) => {
    const message = replyText.trim();
    if (message.length < 3) return;
    try {
      await replyToSupportRequest({ id: requestId, message }).unwrap();
      setReplyText("");
    } catch (err: any) {
      showError("Could not send reply", err?.data?.error || "Please try again.");
    }
  };

  const faqItems = [
    {
      question: "How can I track my order?",
      answer:
        "Open My Orders to view the latest status and any tracking details available for your order.",
    },
    {
      question: "What is your return policy?",
      answer:
        "Customer return requests are not currently available in the app. Contact support about a specific order so the team can review it.",
    },
    {
      question: "How long does delivery take?",
      answer:
        "Check the current delivery estimate and tracking details in your order. Availability depends on the saved delivery address.",
    },
    {
      question: "Do you offer international shipping?",
      answer:
        "Enter your delivery address during checkout to see whether the order is serviceable.",
    },
    {
      question: "How can I cancel my order?",
      answer:
        "Open the order details page. The app shows cancellation options when they are available for that order.",
    },
    {
      question: "What payment methods do you accept?",
      answer:
        "We accept all major credit/debit cards, UPI, net banking, and cash on delivery for eligible orders.",
    },
  ];

  const supportCategories = [
    {
      icon: Truck,
      title: "Order & Delivery",
      description: "Track orders, delivery issues, returns",
      color: "text-blue-600",
      category: "order",
    },
    {
      icon: CreditCard,
      title: "Payment & Billing",
      description: "Payment issues, refunds, billing",
      color: "text-green-600",
      category: "billing",
    },
    {
      icon: RefreshCw,
      title: "Returns & Exchanges",
      description: "Return products, exchange items",
      color: "text-orange-600",
      category: "return",
    },
    {
      icon: Gift,
      title: "Account & Rewards",
      description: "Account issues, loyalty points",
      color: "text-purple-600",
      category: "general",
    },
  ];

  const handleCategoryHelp = (category: string) => {
    setFormData((prev) => ({ ...prev, category }));
    setActiveTab("contact");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-gradient-to-r from-orange-500 to-red-600 text-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Back button */}
          <button
            onClick={() => navigate(-1)}
            className="mb-6 flex items-center gap-2 text-white/80 hover:text-white transition-colors"
            aria-label="Go back"
          >
            <ArrowLeft className="h-5 w-5" />
            <span>Back</span>
          </button>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="text-center"
          >
            <h1 className="text-4xl md:text-5xl font-bold mb-4">
              Customer Care
            </h1>
            <p className="text-xl md:text-2xl text-orange-100 mb-8">
              Contact support or submit a tracked request.
            </p>
            <div className="flex flex-wrap justify-center gap-4 text-sm">
              <div className="flex items-center gap-2">
                <CheckCircle className="h-5 w-5" />
                <span>Tracked support requests</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle className="h-5 w-5" />
                <span>Request history</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle className="h-5 w-5" />
                <span>Reply in your request</span>
              </div>
            </div>
          </motion.div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <p className="mb-8 text-center text-gray-600">Use the form below to create a request, then view its status and continue the conversation under My Requests.</p>

        {/* Tabs */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.4 }}
          className="mb-12"
        >
          <div className="flex flex-wrap justify-center mb-8">
            <button
              onClick={() => setActiveTab("contact")}
              className={`px-6 py-3 rounded-lg font-medium transition-colors duration-300 ${
                activeTab === "contact"
                  ? "bg-orange-500 text-white"
                  : "bg-gray-200 text-gray-700 hover:bg-gray-300"
              }`}
            >
              Contact Form
            </button>
            <button
              onClick={() => setActiveTab("faq")}
              className={`px-6 py-3 rounded-lg font-medium transition-colors duration-300 ${
                activeTab === "faq"
                  ? "bg-orange-500 text-white"
                  : "bg-gray-200 text-gray-700 hover:bg-gray-300"
              }`}
            >
              FAQ
            </button>
            <button
              onClick={() => setActiveTab("support")}
              className={`px-6 py-3 rounded-lg font-medium transition-colors duration-300 ${
                activeTab === "support"
                  ? "bg-orange-500 text-white"
                  : "bg-gray-200 text-gray-700 hover:bg-gray-300"
              }`}
            >
              Support Categories
            </button>
            <button
              onClick={() => setActiveTab("requests")}
              className={`px-6 py-3 rounded-lg font-medium transition-colors duration-300 ${
                activeTab === "requests"
                  ? "bg-orange-500 text-white"
                  : "bg-gray-200 text-gray-700 hover:bg-gray-300"
              }`}
            >
              My Requests
            </button>
          </div>

          {/* Contact Form */}
          {activeTab === "contact" && (
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5 }}
              className="bg-white rounded-xl shadow-lg p-8"
            >
              <h3 className="text-2xl font-bold text-gray-900 mb-6">
                Send us a Message
              </h3>
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="grid md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Phone Number
                    </label>
                    <input
                      type="tel"
                      name="phone"
                      value={formData.phone}
                      onChange={handleInputChange}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                      placeholder="Enter your phone number"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Category
                    </label>
                    <select
                      name="category"
                      value={formData.category}
                      onChange={handleInputChange}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                    >
                      <option value="general">General Inquiry</option>
                      <option value="order">Order Support</option>
                      <option value="technical">Technical Support</option>
                      <option value="billing">Billing Issue</option>
                      <option value="return">Return/Exchange</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Subject *
                  </label>
                  <input
                    type="text"
                    name="subject"
                    value={formData.subject}
                    onChange={handleInputChange}
                    required
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                    placeholder="Brief description of your issue"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2" htmlFor="support-order-id">
                    Related order (optional)
                  </label>
                  <select
                    id="support-order-id"
                    name="orderId"
                    value={formData.orderId}
                    onChange={handleInputChange}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                  >
                    <option value="">No order linked</option>
                    {orders.map((order) => (
                      <option key={order._id} value={order._id}>
                        {order.orderNumber || order._id} · {String(order.orderStatus || order.status || "").replace(/_/g, " ")}
                      </option>
                    ))}
                  </select>
                  {ordersData && orders.length === 0 ? (
                    <p className="mt-1 text-xs text-gray-500">No orders are available to link.</p>
                  ) : null}
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Message *
                  </label>
                  <textarea
                    name="message"
                    value={formData.message}
                    onChange={handleInputChange}
                    required
                    rows={5}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                    placeholder="Please describe your issue in detail..."
                  />
                </div>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full bg-orange-500 text-white py-3 px-6 rounded-lg font-medium hover:bg-orange-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-300 flex items-center justify-center gap-2"
                >
                  {isSubmitting ? "Sending..." : "Send Message"}
                  <ArrowRight className="h-5 w-5" />
                </button>
              </form>
            </motion.div>
          )}

          {activeTab === "requests" ? (
            <motion.section initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-2xl font-bold text-gray-900">My Support Requests</h3>
                <button type="button" onClick={() => void refetchRequests()} disabled={requestsFetching || !auth.isAuthenticated} className="rounded border border-gray-300 bg-white px-3 py-2 text-sm disabled:opacity-50">
                  Refresh
                </button>
              </div>
              {!auth.isAuthenticated ? (
                <div className="rounded-lg border border-gray-200 bg-white p-5 text-gray-700">
                  <p>Sign in to view and reply to your support requests.</p>
                  <button type="button" onClick={() => navigate("/login")} className="mt-3 font-semibold text-orange-700 hover:underline">Log in</button>
                </div>
              ) : null}
              {requestsError ? (
                <div className="flex items-center justify-between rounded border border-red-200 bg-red-50 p-4 text-sm text-red-800">
                  <span>Could not load your requests.</span>
                  <button type="button" onClick={() => void refetchRequests()} className="font-semibold underline">Retry</button>
                </div>
              ) : null}
              {auth.isAuthenticated && requestsFetching ? <div className="rounded bg-white p-4 text-sm text-gray-600">Loading requests…</div> : null}
              {auth.isAuthenticated && !requestsFetching && !requestsError && (myRequests?.requests || []).length === 0 ? (
                <div className="rounded-lg border border-gray-200 bg-white p-6 text-gray-600">No support requests yet.</div>
              ) : null}
              {(myRequests?.requests || []).map((request: any) => (
                <article key={request._id} className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h4 className="font-semibold text-gray-900">{request.subject || request.category}</h4>
                      <p className="mt-1 text-xs text-gray-500">{request.category} · {request.status} · {new Date(request.createdAt).toLocaleString("en-IN")}</p>
                      {request.orderId ? <p className="mt-1 text-xs text-gray-500">Order: {request.orderId.orderNumber || request.orderId._id || request.orderId}</p> : null}
                    </div>
                    <button type="button" onClick={() => { setExpandedRequestId(expandedRequestId === request._id ? null : request._id); setReplyText(""); }} className="text-sm font-semibold text-orange-700 hover:underline">
                      {expandedRequestId === request._id ? "Hide conversation" : "View conversation"}
                    </button>
                  </div>
                  {expandedRequestId === request._id ? (
                    <div className="mt-4 space-y-3 border-t border-gray-100 pt-4">
                      {(request.messages || []).map((entry: any, index: number) => (
                        <div key={entry._id || `${request._id}-${index}`} className="rounded bg-gray-50 p-3">
                          <div className="mb-1 flex justify-between gap-3 text-xs text-gray-500">
                            <span className="font-semibold uppercase">{entry.authorRole || "requester"}</span>
                            <time>{entry.createdAt ? new Date(entry.createdAt).toLocaleString("en-IN") : ""}</time>
                          </div>
                          <p className="whitespace-pre-wrap text-sm text-gray-800">{entry.body}</p>
                        </div>
                      ))}
                      {request.status !== "RESOLVED" ? (
                        <div className="flex flex-col gap-2 sm:flex-row">
                          <textarea value={replyText} onChange={(event) => setReplyText(event.target.value)} maxLength={4000} rows={3} aria-label="Reply to support request" placeholder="Write a reply" className="min-w-0 flex-1 rounded border border-gray-300 p-3 text-sm" />
                          <button type="button" onClick={() => void handleReply(request._id)} disabled={isReplying || replyText.trim().length < 3} className="self-end rounded bg-orange-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
                            {isReplying ? "Sending…" : "Send reply"}
                          </button>
                        </div>
                      ) : <p className="text-sm text-gray-500">This request is resolved and cannot receive replies.</p>}
                    </div>
                  ) : null}
                </article>
              ))}
              {auth.isAuthenticated && myRequests?.pagination?.pages > 1 ? (
                <div className="flex items-center justify-between text-sm text-gray-600">
                  <span>Page {requestPage} of {myRequests.pagination.pages} · {myRequests.pagination.total} requests</span>
                  <div className="flex gap-2">
                    <button type="button" onClick={() => setRequestPage((current) => Math.max(1, current - 1))} disabled={requestsFetching || requestPage <= 1} className="rounded border px-3 py-1.5 disabled:opacity-50">Previous</button>
                    <button type="button" onClick={() => setRequestPage((current) => Math.min(myRequests.pagination.pages, current + 1))} disabled={requestsFetching || requestPage >= myRequests.pagination.pages} className="rounded border px-3 py-1.5 disabled:opacity-50">Next</button>
                  </div>
                </div>
              ) : null}
            </motion.section>
          ) : null}

          {/* FAQ */}
          {activeTab === "faq" && (
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5 }}
              className="space-y-4"
            >
              {faqItems.map((item, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: index * 0.1 }}
                  className="bg-white rounded-lg shadow-md p-6"
                >
                  <h4 className="text-lg font-semibold text-gray-900 mb-3 flex items-center gap-2">
                    <HelpCircle className="h-5 w-5 text-orange-500" />
                    {item.question}
                  </h4>
                  <p className="text-gray-600 leading-relaxed">{item.answer}</p>
                </motion.div>
              ))}
            </motion.div>
          )}

          {/* Support Categories */}
          {activeTab === "support" && (
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5 }}
              className="grid md:grid-cols-2 gap-6"
            >
              {supportCategories.map((category, index) => (
                <motion.div
                  key={index}
                  whileHover={{ scale: 1.02, y: -2 }}
                  transition={{ duration: 0.3 }}
                  className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow duration-300"
                >
                  <div className="flex items-start gap-4">
                    <category.icon
                      className={`h-8 w-8 ${category.color} flex-shrink-0`}
                    />
                    <div>
                      <h4 className="text-lg font-semibold text-gray-900 mb-2">
                        {category.title}
                      </h4>
                      <p className="text-gray-600 mb-4">
                        {category.description}
                      </p>
                      <button
                        onClick={() => handleCategoryHelp(category.category)}
                        className="text-orange-500 font-medium hover:text-orange-600 transition-colors duration-300 flex items-center gap-1"
                      >
                        Get Help
                        <ArrowRight className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </motion.div>
              ))}
            </motion.div>
          )}
        </motion.div>

      </div>
    </div>
  );
};

export default CustomerCarePage;

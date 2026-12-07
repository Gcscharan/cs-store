import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import { RootState } from "../store";
import { toast } from "react-hot-toast";
import { toApiUrl } from "../config/runtime";
import {
  Users,
  CheckCircle,
  XCircle,
  Clock,
  MapPin,
  Phone,
  Mail,
  Package,
  AlertTriangle,
  Filter,
  Search,
  ArrowLeft,
} from "lucide-react";
import { useLanguage } from "../contexts/LanguageContext";

interface DeliveryBoy {
  user: {
    _id: string;
    name: string;
    email: string;
    phone: string;
    status: "pending" | "active" | "suspended";
    deliveryProfile?: {
      vehicleType: string;
      assignedAreas: string[];
      aadharOrId?: string;
      approvedAt?: string;
    };
    createdAt: string;
  };
  deliveryBoy: {
    _id: string;
    availability: "available" | "busy" | "offline";
    isActive: boolean;
    earnings: number;
    completedOrdersCount: number;
    currentLocation: {
      lat: number;
      lng: number;
      lastUpdatedAt: string;
    };
    kyc?: {
      status: "NOT_STARTED" | "PENDING" | "VERIFIED" | "REJECTED";
      submittedAt: string | null;
      reviewedAt: string | null;
      rejectionReason: string;
      documents: Array<{
        docType: string;
        url: string;
        uploadedAt: string;
      }>;
    };
  } | null;
}

const AdminDeliveryBoysPage: React.FC = () => {
  const { tokens } = useSelector((state: RootState) => state.auth);
  const navigate = useNavigate();
  const { t } = useLanguage();
  const [deliveryBoys, setDeliveryBoys] = useState<DeliveryBoy[]>([]);
  const [filteredBoys, setFilteredBoys] = useState<DeliveryBoy[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedBoy, setSelectedBoy] = useState<DeliveryBoy | null>(null);
  const [showApprovalModal, setShowApprovalModal] = useState(false);

  // KYC review state
  const [kycBoy, setKycBoy] = useState<DeliveryBoy | null>(null);
  const [showKycModal, setShowKycModal] = useState(false);
  const [kycRejectionReason, setKycRejectionReason] = useState("");
  const [isReviewingKyc, setIsReviewingKyc] = useState(false);

  useEffect(() => {
    fetchDeliveryBoys();
  }, []);

  useEffect(() => {
    filterDeliveryBoys();
  }, [statusFilter, searchTerm, deliveryBoys]);

  const fetchDeliveryBoys = async () => {
    try {
      setIsLoading(true);
      setLoadError(null);

      if (!tokens?.accessToken) {
        throw new Error("No authentication token available");
      }

      const response = await fetch(toApiUrl("/admin/delivery-boys-list"), {
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${tokens.accessToken}`,
        },
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to fetch delivery partners");
      }

      const data = await response.json();
      const list = Array.isArray(data.deliveryBoys) ? data.deliveryBoys : [];
      setDeliveryBoys(list.filter((b: any) => b && b.user && b.user._id));
    } catch (error: any) {
      const message = error instanceof Error ? error.message : "Failed to load delivery partners";
      setLoadError(message);
      toast.error(message);
    } finally {
      setIsLoading(false);
    }
  };

  const filterDeliveryBoys = () => {
    let filtered = [...deliveryBoys].filter((b: any) => b && b.user);

    // Filter by status
    if (statusFilter !== "all") {
      filtered = filtered.filter((boy: any) => boy?.user?.status === statusFilter);
    }

    // Filter by search term
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(
        (boy: any) =>
          String(boy?.user?.name || "").toLowerCase().includes(term) ||
          String(boy?.user?.email || "").toLowerCase().includes(term) ||
          String(boy?.user?.phone || "").includes(term)
      );
    }

    setFilteredBoys(filtered);
  };

  const handleApprove = async (userId: string) => {
    try {
      if (!tokens?.accessToken) {
        throw new Error("No authentication token available");
      }

      const response = await fetch(toApiUrl(`/admin/delivery-boys/${userId}/approve`), {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${tokens.accessToken}`,
        },
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to approve delivery partner");
      }

      toast.success(t("admin.partnerApproved"));
      setShowApprovalModal(false);
      setSelectedBoy(null);
      fetchDeliveryBoys();
    } catch (error: any) {
      console.error("Error approving delivery boy:", error);
      toast.error(error.message || t("admin.failedApprovePartner"));
    }
  };

  const handleSuspend = async (userId: string) => {
    if (!window.confirm(t("admin.confirmSuspend"))) {
      return;
    }

    try {
      if (!tokens?.accessToken) {
        throw new Error("No authentication token available");
      }

      const response = await fetch(toApiUrl(`/admin/delivery-boys/${userId}/suspend`), {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${tokens.accessToken}`,
        },
        body: JSON.stringify({
          reason: "Suspended by admin",
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to suspend delivery partner");
      }

      toast.success(t("admin.partnerSuspended"));
      fetchDeliveryBoys();
    } catch (error: any) {
      console.error("Error suspending delivery boy:", error);
      toast.error(error.message || t("admin.failedSuspendPartner"));
    }
  };

  const handleReviewKyc = async (
    deliveryBoyId: string,
    decision: "VERIFIED" | "REJECTED"
  ) => {
    if (decision === "REJECTED" && !kycRejectionReason.trim()) {
      toast.error("Please provide a rejection reason");
      return;
    }

    try {
      setIsReviewingKyc(true);

      if (!tokens?.accessToken) {
        throw new Error("No authentication token available");
      }

      const response = await fetch(
        toApiUrl(`/admin/delivery-boys/${deliveryBoyId}/kyc/review`),
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${tokens.accessToken}`,
          },
          body: JSON.stringify({
            decision,
            rejectionReason:
              decision === "REJECTED" ? kycRejectionReason.trim() : undefined,
          }),
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to review KYC");
      }

      toast.success(
        decision === "VERIFIED" ? "KYC verified" : "KYC rejected"
      );
      setShowKycModal(false);
      setKycBoy(null);
      setKycRejectionReason("");
      fetchDeliveryBoys();
    } catch (error: any) {
      console.error("Error reviewing KYC:", error);
      toast.error(error.message || "Failed to review KYC");
    } finally {
      setIsReviewingKyc(false);
    }
  };

  const getKycBadge = (status?: string) => {
    switch (status) {
      case "VERIFIED":
        return "bg-green-100 text-green-800";
      case "PENDING":
        return "bg-yellow-100 text-yellow-800";
      case "REJECTED":
        return "bg-red-100 text-red-800";
      default:
        return "bg-gray-100 text-gray-600";
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "active":
        return "bg-green-100 text-green-800";
      case "pending":
        return "bg-yellow-100 text-yellow-800";
      case "suspended":
        return "bg-red-100 text-red-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const getAvailabilityColor = (availability: string) => {
    switch (availability) {
      case "available":
        return "bg-green-500";
      case "busy":
        return "bg-orange-500";
      case "offline":
        return "bg-gray-400";
      default:
        return "bg-gray-400";
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="p-2 rounded-lg text-gray-600 hover:text-gray-900 hover:bg-gray-100"
              aria-label={t("ui.goBack")}
              title={t("ui.goBack")}
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <h1 className="text-3xl font-bold text-gray-900">
              {t("admin.deliveryPartnersManagement")}
            </h1>
          </div>
          <p className="text-gray-600">
            {t("admin.manageDeliveryPartners")}
          </p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 mb-1">{t("admin.totalPartners")}</p>
                <p className="text-2xl font-bold text-gray-900">
                  {deliveryBoys.length}
                </p>
              </div>
              <Users className="h-8 w-8 text-blue-600" />
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 mb-1">{t("admin.pendingApproval")}</p>
                <p className="text-2xl font-bold text-yellow-600">
                  {
                    deliveryBoys.filter((b: any) => b?.user?.status === "pending")
                      .length
                  }
                </p>
              </div>
              <Clock className="h-8 w-8 text-yellow-600" />
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 mb-1">{t("admin.activePartners")}</p>
                <p className="text-2xl font-bold text-green-600">
                  {deliveryBoys.filter((b: any) => b?.user?.status === "active").length}
                </p>
              </div>
              <CheckCircle className="h-8 w-8 text-green-600" />
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-lg shadow p-6 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <Filter className="h-4 w-4 inline mr-1" />
                {t("admin.filterByStatus")}
              </label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="all">{t("admin.allPartners")}</option>
                <option value="pending">{t("admin.pendingApproval")}</option>
                <option value="active">{t("admin.active")}</option>
                <option value="suspended">{t("admin.suspended")}</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <Search className="h-4 w-4 inline mr-1" />
                {t("ui.search")}
              </label>
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder={t("admin.searchByNameEmailPhone")}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>
        </div>

        {/* Delivery Boys List */}
        {isLoading ? (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-gray-600">{t("admin.loadingPartners")}</p>
          </div>
        ) : loadError ? (
          <div role="alert" className="bg-white rounded-lg border border-red-200 p-8 text-center">
            <AlertTriangle className="h-10 w-10 text-red-500 mx-auto mb-3" />
            <p className="text-red-800 mb-4">{loadError}</p>
            <button
              type="button"
              onClick={() => void fetchDeliveryBoys()}
              className="px-4 py-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700"
            >
              Retry
            </button>
          </div>
        ) : filteredBoys.length === 0 ? (
          <div className="bg-white rounded-lg shadow p-12 text-center">
            <AlertTriangle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              {t("admin.noPartnersFound")}
            </h3>
            <p className="text-gray-600">
              {searchTerm || statusFilter !== "all"
                ? t("admin.tryAdjustingFilters")
                : t("admin.noPartnersSignedUp")}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6">
            {filteredBoys.map((boy) => (
              <div
                key={boy.user._id}
                className="bg-white rounded-lg shadow hover:shadow-lg transition-shadow p-6"
              >
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-3">
                      <h3 className="text-xl font-bold text-gray-900">
                        {boy.user.name}
                      </h3>
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-semibold ${getStatusColor(
                          boy.user.status
                        )}`}
                      >
                        {boy.user.status.toUpperCase()}
                      </span>
                      {boy.deliveryBoy?.kyc && (
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-semibold ${getKycBadge(
                            boy.deliveryBoy.kyc.status
                          )}`}
                          title="KYC status"
                        >
                          KYC: {boy.deliveryBoy.kyc.status.replace("_", " ")}
                        </span>
                      )}
                      {boy.deliveryBoy && (
                        <div className="flex items-center gap-2">
                          <div
                            className={`w-3 h-3 rounded-full ${getAvailabilityColor(
                              boy.deliveryBoy.availability
                            )}`}
                          ></div>
                          <span className="text-xs text-gray-600 capitalize">
                            {boy.deliveryBoy.availability}
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                      <div className="flex items-center text-sm text-gray-600">
                        <Mail className="h-4 w-4 mr-2 text-blue-600" />
                        {boy.user.email}
                      </div>
                      <div className="flex items-center text-sm text-gray-600">
                        <Phone className="h-4 w-4 mr-2 text-green-600" />
                        {boy.user.phone}
                      </div>
                      <div className="flex items-center text-sm text-gray-600">
                        <Package className="h-4 w-4 mr-2 text-purple-600" />
                        Vehicle: {boy.user.deliveryProfile?.vehicleType || t("common.na")}
                      </div>
                      {boy.user.deliveryProfile?.assignedAreas && boy.user.deliveryProfile.assignedAreas.length > 0 && (
                        <div className="flex items-start text-sm text-gray-600">
                          <MapPin className="h-4 w-4 mr-2 text-red-600 mt-0.5" />
                          <span>
                            Areas: {boy.user.deliveryProfile.assignedAreas.join(", ")}
                          </span>
                        </div>
                      )}
                    </div>

                    {boy.deliveryBoy && (
                      <div className="flex gap-6 text-sm">
                        <div>
                          <span className="text-gray-600">{t("admin.completed")}:</span>
                          <span className="font-semibold text-gray-900 ml-2">
                            {boy.deliveryBoy.completedOrdersCount}
                          </span>
                        </div>
                        <div>
                          <span className="text-gray-600">{t("admin.earnings")}:</span>
                          <span className="font-semibold text-gray-900 ml-2">
                            ₹{boy.deliveryBoy.earnings}
                          </span>
                        </div>
                      </div>
                    )}

                    <p className="text-xs text-gray-500 mt-2">
                      {t("admin.joined")}: {new Date(boy.user.createdAt).toLocaleDateString()}
                    </p>
                  </div>

                  <div className="flex flex-col gap-2 ml-4">
                    {boy.deliveryBoy?.kyc &&
                      (boy.deliveryBoy.kyc.status === "PENDING" ||
                        (boy.deliveryBoy.kyc.documents?.length || 0) > 0) && (
                        <button
                          onClick={() => {
                            setKycBoy(boy);
                            setKycRejectionReason("");
                            setShowKycModal(true);
                          }}
                          className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors flex items-center gap-2"
                        >
                          <Search className="h-4 w-4" />
                          Review KYC
                        </button>
                      )}

                    {boy.user.status === "pending" && (
                      <button
                        onClick={() => {
                          setSelectedBoy(boy);
                          setShowApprovalModal(true);
                        }}
                        className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors flex items-center gap-2"
                      >
                        <CheckCircle className="h-4 w-4" />
                        {t("admin.approve")}
                      </button>
                    )}

                    {boy.user.status === "active" && (
                      <button
                        onClick={() => handleSuspend(boy.user._id)}
                        className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors flex items-center gap-2"
                      >
                        <XCircle className="h-4 w-4" />
                        {t("admin.suspend")}
                      </button>
                    )}

                    {boy.user.status === "suspended" && (
                      <button
                        onClick={() => handleApprove(boy.user._id)}
                        className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                      >
                        {t("admin.reactivate")}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Approval Modal */}
      {showApprovalModal && selectedBoy && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6">
            <h3 className="text-xl font-bold text-gray-900 mb-4">
              {t("admin.approveDeliveryPartner")}
            </h3>

            <div className="mb-4">
              <p className="text-sm text-gray-600 mb-2">
                <strong>{t("admin.name")}:</strong> {selectedBoy.user.name}
              </p>
              <p className="text-sm text-gray-600 mb-2">
                <strong>{t("admin.email")}:</strong> {selectedBoy.user.email}
              </p>
              <p className="text-sm text-gray-600 mb-4">
                <strong>{t("admin.vehicle")}:</strong>{" "}
                {selectedBoy.user.deliveryProfile?.vehicleType}
              </p>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => {
                  handleApprove(selectedBoy.user._id);
                }}
                className="flex-1 py-3 bg-green-600 text-white rounded-lg font-semibold hover:bg-green-700 transition-colors"
              >
                {t("admin.approveAndActivate")}
              </button>
              <button
                onClick={() => {
                  setShowApprovalModal(false);
                  setSelectedBoy(null);
                }}
                className="flex-1 py-3 bg-gray-200 text-gray-800 rounded-lg font-semibold hover:bg-gray-300 transition-colors"
              >
                {t("ui.cancel")}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* KYC Review Modal */}
      {showKycModal && kycBoy && kycBoy.deliveryBoy?.kyc && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full p-6 my-8">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold text-gray-900">
                KYC Review — {kycBoy.user.name}
              </h3>
              <span
                className={`px-3 py-1 rounded-full text-xs font-semibold ${getKycBadge(
                  kycBoy.deliveryBoy.kyc.status
                )}`}
              >
                {kycBoy.deliveryBoy.kyc.status.replace("_", " ")}
              </span>
            </div>

            <div className="mb-4 text-sm text-gray-600 space-y-1">
              <p>
                <strong>Phone:</strong> {kycBoy.user.phone}
              </p>
              {kycBoy.deliveryBoy.kyc.submittedAt && (
                <p>
                  <strong>Submitted:</strong>{" "}
                  {new Date(
                    kycBoy.deliveryBoy.kyc.submittedAt
                  ).toLocaleString()}
                </p>
              )}
              {kycBoy.deliveryBoy.kyc.status === "REJECTED" &&
                kycBoy.deliveryBoy.kyc.rejectionReason && (
                  <p className="text-red-600">
                    <strong>Previous rejection:</strong>{" "}
                    {kycBoy.deliveryBoy.kyc.rejectionReason}
                  </p>
                )}
            </div>

            {/* Documents */}
            <div className="mb-6">
              <h4 className="text-sm font-semibold text-gray-900 mb-3">
                Submitted Documents
              </h4>
              {(kycBoy.deliveryBoy.kyc.documents?.length || 0) === 0 ? (
                <p className="text-sm text-gray-500">
                  No documents uploaded yet.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {kycBoy.deliveryBoy.kyc.documents.map((doc, idx) => (
                    <div
                      key={idx}
                      className="border border-gray-200 rounded-lg overflow-hidden"
                    >
                      <div className="px-3 py-2 bg-gray-50 border-b border-gray-200">
                        <p className="text-xs font-semibold text-gray-700 capitalize">
                          {doc.docType.replace(/_/g, " ")}
                        </p>
                      </div>
                      <a
                        href={doc.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block"
                      >
                        <img
                          src={doc.url}
                          alt={doc.docType}
                          className="w-full h-40 object-cover hover:opacity-90 transition-opacity"
                          onError={(e) => {
                            (e.target as HTMLImageElement).style.display =
                              "none";
                          }}
                        />
                        <p className="px-3 py-2 text-xs text-blue-600 hover:underline">
                          Open full size ↗
                        </p>
                      </a>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Rejection reason input */}
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Rejection reason (required to reject)
              </label>
              <textarea
                value={kycRejectionReason}
                onChange={(e) => setKycRejectionReason(e.target.value)}
                rows={2}
                placeholder="e.g. Aadhaar image is blurry / details do not match"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div className="flex gap-3">
              <button
                onClick={() =>
                  handleReviewKyc(kycBoy.deliveryBoy!._id, "VERIFIED")
                }
                disabled={isReviewingKyc}
                className="flex-1 py-3 bg-green-600 text-white rounded-lg font-semibold hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
              >
                <CheckCircle className="h-4 w-4" />
                {isReviewingKyc ? "Saving..." : "Verify"}
              </button>
              <button
                onClick={() =>
                  handleReviewKyc(kycBoy.deliveryBoy!._id, "REJECTED")
                }
                disabled={isReviewingKyc}
                className="flex-1 py-3 bg-red-600 text-white rounded-lg font-semibold hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
              >
                <XCircle className="h-4 w-4" />
                {isReviewingKyc ? "Saving..." : "Reject"}
              </button>
              <button
                onClick={() => {
                  setShowKycModal(false);
                  setKycBoy(null);
                  setKycRejectionReason("");
                }}
                disabled={isReviewingKyc}
                className="flex-1 py-3 bg-gray-200 text-gray-800 rounded-lg font-semibold hover:bg-gray-300 transition-colors"
              >
                {t("ui.cancel")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDeliveryBoysPage;

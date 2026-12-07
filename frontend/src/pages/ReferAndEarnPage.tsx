import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { ArrowLeft, Copy, Share2, Info } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useLocation } from "react-router-dom";
import { useSelector } from "react-redux";
import { RootState } from "../store";
import DeliveryBottomNav from "../components/DeliveryBottomNav";
import { useLanguage } from "../contexts/LanguageContext";

const ReferAndEarnPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const isDeliveryRoute = location.pathname.startsWith("/delivery/");
  const { tokens } = useSelector((state: RootState) => state.auth);
  const { t } = useLanguage();

  const [activeTab, setActiveTab] = useState("more");
  const [copied, setCopied] = useState(false);

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [referralCode, setReferralCode] = useState<string>("");

  useEffect(() => {
    const fetchReferral = async () => {
      try {
        setIsLoading(true);
        setError(null);

        if (!tokens?.accessToken) {
          setReferralCode("");
          setError(t("referral.authRequired"));
          return;
        }

        const response = await fetch(
          isDeliveryRoute ? "/api/delivery/referral" : "/api/user/referral",
          {
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${tokens.accessToken}`,
            },
          },
        );

        if (!response.ok) {
          const text = await response.text();
          let message = t("referral.loadFailed", {
            status: String(response.status),
          });
          try {
            const parsed = JSON.parse(text);
            message = parsed.error || parsed.message || message;
          } catch {
            // ignore
          }
          throw new Error(message);
        }

        const data = await response.json();
        setReferralCode(String(data.referralCode || data.code || ""));
      } catch (e) {
        setReferralCode("");
        setError(
          e instanceof Error ? e.message : t("referral.loadFailedDefault"),
        );
      } finally {
        setIsLoading(false);
      }
    };

    fetchReferral();
  }, [isDeliveryRoute, tokens?.accessToken]);

  const handleCopyCode = () => {
    if (!referralCode) return;
    navigator.clipboard.writeText(referralCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleShare = () => {
    if (!referralCode) {
      handleCopyCode();
      return;
    }
    if (navigator.share) {
      navigator.share({
        title: t("referral.shareTitle"),
        text: t("referral.codeShareText", { code: referralCode }),
      });
    } else {
      handleCopyCode();
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-gray-100">
      {/* Header */}
      <div className="bg-white shadow-sm border-b border-gray-200 px-4 py-4">
        <div className="flex items-center space-x-4">
          <button
            onClick={() => navigate(-1)}
            className="p-2 hover:bg-gray-100 rounded-full transition-colors"
          >
            <ArrowLeft className="h-5 w-5 text-gray-600" />
          </button>
          <div>
            <h1 className="text-xl font-bold text-gray-900">
              {t("referral.title")}
            </h1>
            <p className="text-sm text-gray-600">
              {t("referral.codeSharingSubtitle")}
            </p>
          </div>
        </div>
      </div>

      <div className="p-4 pb-20">
        {/* Referral Code Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-gradient-to-r from-blue-500 to-purple-600 rounded-2xl shadow-lg p-6 mb-6 text-white"
        >
          <div className="text-center">
            <h2 className="text-2xl font-bold mb-2">
              {t("referral.yourCode")}
            </h2>
            <p className="text-blue-100 mb-4">{t("referral.yourCodeDesc")}</p>
            <div className="bg-white/20 rounded-xl p-4 mb-4">
              {isLoading ? (
                <div className="text-lg font-semibold text-blue-100">
                  {t("referral.loading")}
                </div>
              ) : referralCode ? (
                <div className="text-3xl font-bold tracking-wider">
                  {referralCode}
                </div>
              ) : (
                <div className="text-sm text-blue-100">
                  {error ? error : t("referral.noCode")}
                </div>
              )}
            </div>
            <div className="flex space-x-3">
              <button
                onClick={handleCopyCode}
                disabled={!referralCode}
                className="flex-1 flex items-center justify-center space-x-2 bg-white/20 hover:bg-white/30 rounded-xl py-3 transition-colors"
              >
                <Copy className="h-5 w-5" />
                <span>
                  {copied ? t("referral.copied") : t("referral.copyCode")}
                </span>
              </button>
              <button
                onClick={handleShare}
                disabled={!referralCode}
                className="flex-1 flex items-center justify-center space-x-2 bg-white/20 hover:bg-white/30 rounded-xl py-3 transition-colors"
              >
                <Share2 className="h-5 w-5" />
                <span>{t("referral.share")}</span>
              </button>
            </div>
          </div>
        </motion.div>

        {/* Referral code sharing is available; attribution and rewards are not configured. */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-blue-50 rounded-2xl border border-blue-100 p-5 mb-6"
        >
          <div className="flex items-start gap-3 text-blue-900">
            <Info className="mt-0.5 h-5 w-5 shrink-0" />
            <p className="text-sm leading-6">
              {t("referral.rewardsUnavailable")}
            </p>
          </div>
        </motion.div>
      </div>

      {isDeliveryRoute && (
        <DeliveryBottomNav
          activeTab={activeTab}
          setActiveTab={(tab) => {
            setActiveTab(tab);
            navigate("/delivery");
          }}
        />
      )}
    </div>
  );
};

export default ReferAndEarnPage;

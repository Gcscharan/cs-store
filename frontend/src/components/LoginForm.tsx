import React, { useState, useEffect, useRef } from "react";
import { useDispatch } from "react-redux";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { setUser, setTokens, setStatus } from "../store/slices/authSlice";
import OAuthLogin from "./OAuthLogin";
import { toApiUrl } from "../config/runtime";
import { useLanguage } from "../contexts/LanguageContext";

interface LoginFormData {
  emailOrPhone: string;
  otp: string;
}

const LoginForm: React.FC = () => {
  const dispatch = useDispatch();
  const { t } = useLanguage();
  const [formData, setFormData] = useState<LoginFormData>({
    emailOrPhone: "",
    otp: "",
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const inFlightRef = useRef(false);

  // Handle URL parameters to pre-fill email/phone
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const emailOrPhoneParam = urlParams.get("emailOrPhone");
    if (emailOrPhoneParam) {
      setFormData((prev) => ({
        ...prev,
        emailOrPhone: decodeURIComponent(emailOrPhoneParam),
      }));
    }
  }, []);

  // Function to detect if input is email or phone
  const detectInputType = (input: string): "email" | "phone" => {
    // Check if it contains @ symbol (email) or is all digits (phone)
    if (input.includes("@")) {
      return "email";
    } else if (/^[0-9]{10,15}$/.test(input.replace(/\D/g, ""))) {
      return "phone";
    } else {
      // Default to email if unclear
      return "email";
    }
  };

  const checkDeliverySelfie = async (accessToken: string) => {
    try {
      const response = await fetch(toApiUrl("/delivery/selfie-url"), {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        if (data.selfieUrl) {
          // Selfie exists, go to dashboard
          window.location.href = "/delivery/dashboard";
        } else {
          // No selfie, go to selfie verification
          window.location.href = "/delivery-selfie";
        }
      } else {
        // Error checking selfie, go to selfie verification
        console.warn("Delivery selfie status check failed", { status: response.status });
        window.location.href = "/delivery-selfie";
      }
    } catch {
      console.error("Delivery selfie status check failed");
      // Error checking selfie, go to selfie verification
      window.location.href = "/delivery-selfie";
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.emailOrPhone.trim()) {
      newErrors.emailOrPhone = t("auth.validation.emailOrPhoneRequired");
    } else {
      const inputType = detectInputType(formData.emailOrPhone);
      if (inputType === "email") {
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.emailOrPhone)) {
          newErrors.emailOrPhone = t("auth.validation.validEmail");
        }
      } else {
        const phoneDigits = formData.emailOrPhone.replace(/\D/g, "");
        if (!/^[0-9]{10,15}$/.test(phoneDigits)) {
          newErrors.emailOrPhone = t("auth.validation.validPhone");
        }
      }
    }

    if (otpSent && !formData.otp.trim()) {
      newErrors.otp = t("auth.validation.otpRequired");
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSendOtp = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (inFlightRef.current || isLoading) return;
    if (!validateForm()) return;

    inFlightRef.current = true;
    setIsLoading(true);
    try {
      const inputType = detectInputType(formData.emailOrPhone);

      // Build explicit payload
      const payload: any = {};
      if (inputType === "phone") {
        const phoneDigits = formData.emailOrPhone.replace(/\D/g, "");
        payload.phone = phoneDigits;
      } else {
        payload.email = formData.emailOrPhone;
      }

      const response = await fetch(toApiUrl("/auth/send-otp"), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      console.info("OTP send response", { status: response.status });
      const data = await response.json();

      if (response.ok) {
        setOtpSent(true);
        setErrors({});
      } else {
        // Handle account not found case
        if (response.status === 404 && data.action === 'signup_required') {
          // Account doesn't exist - redirect to signup
          const identifier = data.email || formData.emailOrPhone;
          window.location.href = `/signup?prefill=${encodeURIComponent(identifier)}&fromLogin=true`;
          return;
        } else {
          setErrors({ general: data.error || data.details || t("auth.errors.failedToSendOTP") });
        }
      }
    } catch {
      console.error("OTP send request failed");
      setErrors({ general: t("auth.errors.networkError") });
    } finally {
      setIsLoading(false);
      inFlightRef.current = false;
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();

    if (inFlightRef.current || isLoading) return;

    if (!validateForm()) return;

    inFlightRef.current = true;
    setIsLoading(true);
    try {
      const inputType = detectInputType(formData.emailOrPhone);

      const payload: any = {};
      if (inputType === "phone") {
        const phoneDigits = formData.emailOrPhone.replace(/\D/g, "");
        payload.phone = phoneDigits;
      } else {
        payload.email = formData.emailOrPhone;
      }

      const response = await fetch(toApiUrl("/auth/verify-otp"), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...payload,
          otp: formData.otp,
        }),
      });

      const data = await response.json();
      console.info("OTP verification response", { status: response.status });

      if (response.ok) {
        const user = data?.user ?? data?.data?.user;
        if (!user || typeof user !== "object") {
          setErrors({ general: "Sign-in succeeded, but the server did not return a user profile. Please try again." });
          return;
        }

        // Prevent overwriting tokens with undefined
        const accessToken = data.accessToken ?? data.tokens?.accessToken;
        const refreshToken = data.refreshToken ?? data.tokens?.refreshToken;
        if (accessToken) {
          dispatch(setUser(user));
          dispatch(setTokens({
            accessToken,
            refreshToken,
          }));

          // Stabilize auth state BEFORE redirect so AuthGate doesn't bounce.
          dispatch(setStatus("ACTIVE"));
        } else {
          console.warn("⚠️ Login response missing access token");
          setErrors({ general: t("auth.errors.noAccessToken") });
          setIsLoading(false);
          return;
        }

        // Redirect based on user role
        if (user.isAdmin) {
          window.location.href = "/admin";
        } else if (user.role === "delivery") {
          // Check if delivery boy has selfie uploaded
          checkDeliverySelfie(accessToken);
        } else {
          window.location.href = "/";
        }
      } else {
        const errorMessage = data.error || t("auth.errors.otpVerificationFailed");
        if (errorMessage.includes("email already exists")) {
          setErrors({
            emailOrPhone: t("auth.errors.emailExists"),
          });
        } else if (errorMessage.includes("phone number already exists")) {
          setErrors({
            emailOrPhone: t("auth.errors.phoneExists"),
          });
        } else {
          setErrors({ general: errorMessage });
        }
      }
    } catch (error) {
      setErrors({ general: t("auth.errors.networkError") });
    } finally {
      setIsLoading(false);
      inFlightRef.current = false;
    }
  };

  const handleOAuthSuccess = (data: any) => {
    const user = data?.user ?? data?.data?.user;
    if (!user || typeof user !== "object") {
      setErrors({ general: "Sign-in succeeded, but the server did not return a user profile. Please try again." });
      return;
    }
    const accessToken = data?.accessToken ?? data?.tokens?.accessToken;
    if (!accessToken) {
      setErrors({ general: t("auth.errors.noAccessToken") });
      return;
    }
    dispatch(setUser(user));
    dispatch(setTokens({
      accessToken,
      refreshToken: data.refreshToken ?? data.tokens?.refreshToken,
    }));
    // Redirect based on user role
    if (user.isAdmin) {
      window.location.href = "/admin";
    } else if (user.role === "delivery") {
      // Check if delivery boy has selfie uploaded
      checkDeliverySelfie(accessToken);
    } else {
      window.location.href = "/";
    }
  };

  const handleOAuthError = (error: string) => {
    setErrors({ general: error });
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-md mx-auto bg-white p-6 rounded-lg shadow-md"
    >
      <h2 className="text-2xl font-bold text-center mb-6">{t("auth.login")}</h2>

      {/* OAuth Login */}
      <div className="mb-6">
        <OAuthLogin onSuccess={handleOAuthSuccess} onError={handleOAuthError} />
      </div>

      <div className="relative">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-gray-300" />
        </div>
        <div className="relative flex justify-center text-sm">
          <span className="px-2 bg-white text-gray-500">
            {t("auth.orContinueWithOTP")}
          </span>
        </div>
      </div>

      <form
        onSubmit={otpSent ? handleVerifyOtp : handleSendOtp}
        className="mt-6 space-y-4"
      >
        {/* Email/Phone Input */}
        <div>
          <label className="block text-sm font-medium text-gray-700">
            {t("auth.emailOrPhone")}
          </label>
          <input
            type="text"
            name="emailOrPhone"
            value={formData.emailOrPhone}
            onChange={handleInputChange}
            className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder={t("auth.emailOrPhonePlaceholder")}
            disabled={otpSent || isLoading}
          />
          {errors.emailOrPhone && (
            <p className="text-red-500 text-sm mt-1">{errors.emailOrPhone}</p>
          )}
        </div>

        {/* OTP Input - Only show after OTP is sent */}
        {otpSent && (
          <div>
            <label className="block text-sm font-medium text-gray-700">
              {t("auth.otp")}
            </label>
            <input
              type="text"
              name="otp"
              value={formData.otp}
              onChange={handleInputChange}
              className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder={t("auth.otpPlaceholder")}
              maxLength={6}
              disabled={isLoading}
            />
            {errors.otp && (
              <p className="text-red-500 text-sm mt-1">{errors.otp}</p>
            )}
            <p className="text-sm text-gray-600 mt-1">
              {t("auth.otpSentTo", { destination: formData.emailOrPhone })}
            </p>
          </div>
        )}

        {/* General Error */}
        {errors.general && (
          <div className="text-red-600 text-sm mb-3">
            {errors.general}
          </div>
        )}

        {/* Submit Button */}
        <button
          type="submit"
          disabled={isLoading}
          className="w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isLoading
            ? otpSent
              ? t("auth.verifyingOTP")
              : t("auth.sendingOTP")
            : otpSent
            ? t("auth.verifyOTP")
            : t("auth.sendOTP")}
        </button>

        {/* Resend OTP Button */}
        {otpSent && (
          <button
            type="button"
            onClick={() => {
              setOtpSent(false);
              setFormData((prev) => ({ ...prev, otp: "" }));
              setErrors({});
            }}
            className="w-full text-blue-600 text-sm py-2 hover:text-blue-700"
          >
            {t("auth.useDifferentContact")}
          </button>
        )}
      </form>

      <div className="mt-6 text-center">
        <p className="text-sm text-gray-600">
          {t("auth.noAccount")}{" "}
          <Link
            to="/signup"
            className="text-blue-600 font-medium hover:underline"
          >
            {t("auth.createAccount")}
          </Link>
        </p>
      </div>
    </motion.div>
  );
};

export default LoginForm;

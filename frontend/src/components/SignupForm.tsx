import React, { useState, useEffect } from "react";
import { useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { setUser, setTokens, setStatus } from "../store/slices/authSlice";
import { toApiUrl } from "../config/runtime";
import { useLanguage } from "../contexts/LanguageContext";

interface SignupFormData {
  name: string;
  email: string;
  phone: string;
}

interface PrefilledCredentials {
  emailOrPhone?: string;
  fromLogin?: boolean;
}

interface SignupFormProps {
  prefilledCredentials?: PrefilledCredentials | null;
}

const SignupForm: React.FC<SignupFormProps> = ({ prefilledCredentials }) => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { t } = useLanguage();
  const [formData, setFormData] = useState<SignupFormData>({
    name: "",
    email: "",
    phone: "",
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(false);
  const [loginInfo, setLoginInfo] = useState<string | null>(null);

  // OTP states (minimal / focused)
  const [phoneOtpSent, setPhoneOtpSent] = useState(false);
  const [phoneOtp, setPhoneOtp] = useState("");
  const [isOtpLoading, setIsOtpLoading] = useState(false);
  const [otpError, setOtpError] = useState("");
  const [phoneOtpVerified, setPhoneOtpVerified] = useState(false);
  const [otpTimer, setOtpTimer] = useState(30);
  const [canResendOtp, setCanResendOtp] = useState(false);

  // Helper function to detect if input is phone or email
  const detectInputType = (input: string): "phone" | "email" => {
    const phoneRegex = /^[0-9]{10,12}$/;
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (phoneRegex.test(input)) return "phone";
    if (emailRegex.test(input)) return "email";
    return "email"; // Default to email if unclear
  };

  // Handle credential pre-filling from login redirect
  useEffect(() => {
    if (prefilledCredentials?.emailOrPhone) {
      console.log("🔄 SIGNUP FORM: Pre-filling credentials:", prefilledCredentials.emailOrPhone);

      const inputType = detectInputType(prefilledCredentials.emailOrPhone);

      setFormData(prev => ({
        ...prev,
        [inputType]: prefilledCredentials.emailOrPhone || ""
      }));

      console.log(`✅ SIGNUP FORM: Pre-filled ${inputType} field with:`, prefilledCredentials.emailOrPhone);
    }
  }, [prefilledCredentials]);

  // Mobile number validation function
  const isValidPhoneNumber = (number: string): boolean => {
    return /^[6-9]\d{9}$/.test(number);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;

    if (name === "phone") {
      // Format phone number as user types (limit to 10 digits)
      const phoneDigits = value.replace(/\D/g, "").slice(0, 10);

      // If phone changed, reset OTP states (so UI matches your requirement)
      setPhoneOtpSent(false);
      setPhoneOtp("");
      setPhoneOtpVerified(false);
      setOtpError("");

      setFormData((prev) => ({ ...prev, [name]: phoneDigits }));

      // Clear phone error when user starts typing
      if (errors.phone) {
        setErrors((prev) => ({ ...prev, phone: "" }));
      }
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.name.trim()) newErrors.name = t("auth.validation.nameRequired");
    if (!formData.email.trim()) newErrors.email = t("auth.validation.emailRequired");
    if (!formData.phone.trim()) {
      newErrors.phone = t("auth.validation.phoneRequired");
    } else if (!isValidPhoneNumber(formData.phone)) {
      newErrors.phone = t("auth.validation.validPhone");
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // ---------------------------
  // OTP: Send & Verify handlers
  // ---------------------------

  const handleSendPhoneOtp = async () => {
    // Basic guard: valid phone
    if (!formData.phone || !isValidPhoneNumber(formData.phone)) {
      setOtpError(t("auth.validation.validPhone"));
      return;
    }

    try {
      setIsOtpLoading(true);
      setOtpError("");

      // IMPORTANT: do not send OTP if phone is already registered
      const checkResponse = await fetch(
        toApiUrl("/auth/check-phone"),
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ phone: formData.phone.replace(/\D/g, "") }),
        }
      );

      const checkData = await checkResponse.json();

      if (checkResponse.ok && checkData?.exists) {
        const errorMsg = t("auth.errors.phoneAlreadyRegistered");
        setOtpError("");
        setErrors((prev) => ({ ...prev, phone: errorMsg }));
        setPhoneOtpSent(false);
        return;
      }

      const response = await fetch(
        toApiUrl("/auth/send-otp?mode=signup"),
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ phone: formData.phone.replace(/\D/g, "") }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        // Show backend error message if present
        throw new Error(data.error || data.message || t("auth.errors.failedToSendOTP"));
      }

      // Mark OTP as sent — display OTP input UI
      setPhoneOtpSent(true);
      setOtpError("");
      setOtpTimer(30);
      setCanResendOtp(false);

      const interval = setInterval(() => {
        setOtpTimer((prev) => {
          if (prev <= 1) {
            clearInterval(interval);
            setCanResendOtp(true);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } catch (err) {
      setOtpError(err instanceof Error ? err.message : t("auth.errors.failedToSendOTP"));
      setPhoneOtpSent(false);
    } finally {
      setIsOtpLoading(false);
    }
  };

  const handleVerifyPhoneOtp = async () => {
    // guard
    if (!phoneOtp || phoneOtp.length !== 6) {
      setOtpError(t("auth.validation.validOtp"));
      return;
    }

    try {
      setIsOtpLoading(true);
      setOtpError("");

      const response = await fetch(
        toApiUrl("/auth/verify-otp?mode=signup"),
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            otp: phoneOtp,
            phone: formData.phone.replace(/\D/g, ""),
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        // verification failed
        throw new Error(data.error || data.message || t("auth.errors.otpVerificationFailed"));
      }

      // success
      setPhoneOtpVerified(true);
      setOtpError("");
    } catch (err) {
      setPhoneOtpVerified(false);
      setOtpError(err instanceof Error ? err.message : t("auth.errors.otpVerificationFailed"));
    } finally {
      setIsOtpLoading(false);
    }
  };

  // ---------------------------
  // Signup submit
  // ---------------------------

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (isLoading) return;

    if (!validateForm()) return;

    // If a phone is provided, require OTP verification
    if (formData.phone && !phoneOtpVerified) {
      setOtpError(t("auth.errors.verifyPhoneFirst"));
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch(
        toApiUrl(`/auth/signup?t=${Date.now()}`),
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: formData.name,
            email: formData.email,
            phone: formData.phone,
          }),
        }
      );

      const data = await response.json();

      if (response.ok) {
        // CASE A: Backend returned tokens (auto-login)
        const accessToken = data.accessToken || data.token || null;
        const refreshToken = data.refreshToken || data.refresh_token || null;

        if (accessToken) {
          // Save to localStorage FIRST before any navigation
          localStorage.setItem("accessToken", accessToken);
          if (refreshToken) localStorage.setItem("refreshToken", refreshToken);
          
          // Then update Redux state
          dispatch(setTokens({
            accessToken,
            refreshToken,
          }));
          dispatch(setUser(data.user));
          dispatch(setStatus("ACTIVE"));

          // TRY OTP generation (no modal) — best-effort
          try {
            fetch(toApiUrl("/otp/verification/generate"), {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${accessToken}`,
              },
              body: JSON.stringify({ phone: formData.phone }),
            }).catch(() => {});
          } catch (_) {}

          setErrors({});
          setLoginInfo(t("auth.signupSuccess"));

          // Use navigate() NOT window.location.href - preserves Redux state
          navigate("/");
        } else {
          // CASE B: Signup succeeded but NO tokens returned
          setErrors({});
          setLoginInfo(t("auth.accountCreated"));
        }
      } else {
        // ERROR HANDLING
        const errorMessage = data.error || data.message || "Signup failed";

        if (errorMessage.toLowerCase().includes("email") && errorMessage.toLowerCase().includes("exists")) {
          setErrors({ email: t("auth.errors.emailExists") });
        } else if (errorMessage.toLowerCase().includes("phone") && errorMessage.toLowerCase().includes("exists")) {
          setErrors({ phone: t("auth.errors.phoneExists") });
        } else {
          setErrors({ general: errorMessage });
        }
      }
    } catch (error) {
      setErrors({ general: t("auth.errors.networkError") });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="w-full"
    >
      <div className="mb-8">
        <p className="text-sm font-semibold uppercase tracking-[0.16em] text-blue-700">Get started for free</p>
        <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-950 sm:text-[34px]">{t("auth.createAccount")}</h2>
        <p className="mt-2 text-sm leading-6 text-slate-500">Add your details and verify your mobile number to get started.</p>
      </div>

      {loginInfo && (
        <p role="status" className="mb-4 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-800">{loginInfo}</p>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Name */}
        <div>
          <label htmlFor="signup-name" className="block text-sm font-semibold text-slate-700">
            {t("auth.name")}
          </label>
          <input
            id="signup-name"
            type="text"
            name="name"
            autoComplete="name"
            required
            value={formData.name}
            onChange={handleInputChange}
            aria-invalid={Boolean(errors.name)}
            aria-describedby={errors.name ? "signup-name-error" : undefined}
            className="mt-2 block w-full rounded-xl border border-slate-300 bg-white px-4 py-3.5 text-[15px] text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 hover:border-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-100 disabled:bg-slate-50"
            placeholder={t("auth.namePlaceholder")}
            disabled={isLoading || isOtpLoading}
          />
          {errors.name && (
            <p id="signup-name-error" className="mt-1.5 text-sm text-red-600">{errors.name}</p>
          )}
        </div>

        {/* Email */}
        <div>
          <label htmlFor="signup-email" className="block text-sm font-semibold text-slate-700">
            {t("auth.email")}
          </label>
          <input
            id="signup-email"
            type="email"
            name="email"
            autoComplete="email"
            required
            value={formData.email}
            onChange={handleInputChange}
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? "signup-email-error" : undefined}
            className="mt-2 block w-full rounded-xl border border-slate-300 bg-white px-4 py-3.5 text-[15px] text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 hover:border-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-100 disabled:bg-slate-50"
            placeholder={t("auth.emailPlaceholder")}
            disabled={isLoading || isOtpLoading}
          />
          {errors.email && (
            <p id="signup-email-error" className="mt-1.5 text-sm text-red-600">{errors.email}</p>
          )}
        </div>

        {/* Phone + Verify button (inline) */}
        <div>
          <label htmlFor="signup-phone" className="block text-sm font-semibold text-slate-700">
            {t("auth.mobileNumber")}
          </label>

          <div className="mt-2 flex items-stretch gap-2">
            <input
              id="signup-phone"
              type="tel"
              name="phone"
              autoComplete="tel-national"
              inputMode="numeric"
              required
              value={formData.phone}
              onChange={handleInputChange}
              aria-invalid={Boolean(errors.phone)}
              aria-describedby={errors.phone ? "signup-phone-error" : "signup-phone-hint"}
              className={`min-w-0 flex-1 rounded-xl border bg-white px-4 py-3.5 text-[15px] text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 focus:ring-4 ${
                errors.phone
                  ? "border-red-400 focus:border-red-500 focus:ring-red-100"
                  : "border-slate-300 hover:border-slate-400 focus:border-blue-500 focus:ring-blue-100"
              }`}
              placeholder={t("auth.mobilePlaceholder")}
              maxLength={10}
              disabled={isLoading || isOtpLoading}
            />

            {/* Verify / Verified indicator button */}
            {phoneOtpVerified ? (
              <div
                aria-live="polite"
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 text-sm font-semibold text-emerald-700"
              >
                ✓ {t("auth.verified")}
              </div>
            ) : (
              <button
                type="button"
                onClick={handleSendPhoneOtp}
                disabled={!formData.phone || formData.phone.length !== 10 || isOtpLoading}
                className="inline-flex shrink-0 items-center justify-center rounded-xl bg-blue-700 px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-800 focus:outline-none focus:ring-4 focus:ring-blue-200 disabled:cursor-not-allowed disabled:bg-slate-300"
              >
                {isOtpLoading && !phoneOtpSent ? t("auth.sending") : t("auth.verify")}
              </button>
            )}
          </div>

          {errors.phone && (
            <p id="signup-phone-error" className="mt-1.5 text-sm text-red-600">{errors.phone}</p>
          )}
          {!errors.phone && <p id="signup-phone-hint" className="mt-1.5 text-xs text-slate-500">We’ll send a one-time code to confirm your number.</p>}

          {/* OTP input + Submit button (appears only after OTP is sent and not yet verified) */}
          {phoneOtpSent && !phoneOtpVerified && (
            <div className="flex gap-2 mt-3 items-center">
              <input
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                aria-label={t("auth.otpPlaceholder")}
                value={phoneOtp}
                onChange={(e) =>
                  setPhoneOtp(e.target.value.replace(/\D/g, "").slice(0, 6))
                }
                className="min-w-0 flex-1 rounded-xl border border-slate-300 px-4 py-3 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
                placeholder={t("auth.otpPlaceholder")}
                maxLength={6}
                disabled={isOtpLoading || isLoading}
              />

              <button
                type="button"
                onClick={handleVerifyPhoneOtp}
                disabled={phoneOtp.length !== 6 || isOtpLoading}
                className="rounded-xl bg-emerald-600 px-4 py-3 font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-slate-300"
              >
                {isOtpLoading ? t("auth.submitting") : t("auth.submit")}
              </button>
            </div>
          )}

          {/* RESEND BUTTON */}
          {phoneOtpSent && !phoneOtpVerified && (
            <div className="mt-2 flex items-center justify-between">
              <button
                type="button"
                disabled={!canResendOtp}
                onClick={handleSendPhoneOtp}
                className={`text-sm font-medium transition-colors ${
                  canResendOtp
                    ? "text-blue-600 hover:text-blue-700 cursor-pointer"
                    : "text-gray-400 cursor-not-allowed"
                }`}
                style={{ background: 'none', border: 'none', padding: 0 }}
              >
                {t("auth.resendOTP")}
              </button>
              <span className="text-sm text-gray-500">
                {canResendOtp ? "" : `${t("auth.resendIn")} ${otpTimer}s`}
              </span>
            </div>
          )}

          {/* OTP verification success/failure messages */}
          {phoneOtpVerified && (
            <div role="status" className="mt-3 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5">
              <p className="text-sm font-medium text-emerald-800">
                ✓ {t("auth.mobileVerified")}
              </p>
            </div>
          )}

          {otpError && !phoneOtpVerified && (
            <p role="alert" className="mt-2 text-sm text-red-600">{otpError}</p>
          )}
        </div>

        {/* General Error */}
        {errors.general && (
          <p role="alert" className="mt-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{errors.general}</p>
        )}

        <button
          type="submit"
          disabled={isLoading}
          className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-blue-700 px-5 py-3.5 text-[15px] font-semibold text-white shadow-[0_8px_18px_-8px_rgba(29,78,216,0.8)] transition hover:-translate-y-0.5 hover:bg-blue-800 focus:outline-none focus:ring-4 focus:ring-blue-200 disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isLoading ? t("auth.creatingAccount") : t("auth.createAccount")}
        </button>
      </form>
    </motion.div>
  );
}

export default SignupForm;

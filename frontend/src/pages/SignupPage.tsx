import React, { useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import { RootState } from "../store";
import SignupForm from "../components/SignupForm";
import { ArrowRight, Check, MapPin, PackageCheck, ShieldCheck, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";

const SignupPage: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { isAuthenticated, user } = useSelector((state: RootState) => state.auth);
  
  // Redirect authenticated users away from signup page
  useEffect(() => {
    if (isAuthenticated) {
      // Check admin first
      if (user?.isAdmin || user?.role === "admin") {
        navigate("/admin", { replace: true });
        return;
      }
      // Redirect to dashboard for regular users
      navigate("/dashboard", { replace: true });
    }
  }, [isAuthenticated, user, navigate]);
  
  // Extract passed credentials from URL parameters (since modal is outside Router context)
  const urlParams = new URLSearchParams(location.search);
  const prefilledCredential = urlParams.get('prefill') || urlParams.get('identifier');
  const fromLogin = urlParams.get('fromLogin') === 'true';
  
  const passedCredentials = prefilledCredential ? {
    emailOrPhone: decodeURIComponent(prefilledCredential),
    fromLogin: fromLogin
  } : null;

  // Don't render signup form if user is authenticated (redirect will happen)
  if (isAuthenticated) {
    return null;
  }

  return (
    <main className="relative isolate min-h-[calc(100vh-88px)] overflow-hidden bg-[#f5f7fc] px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute -right-32 -top-40 h-[28rem] w-[28rem] rounded-full bg-blue-200/35 blur-3xl" />
        <div className="absolute -bottom-48 -left-32 h-[30rem] w-[30rem] rounded-full bg-indigo-200/30 blur-3xl" />
      </div>

      <div className="mx-auto grid min-h-[min(760px,calc(100vh-144px))] w-full max-w-6xl overflow-hidden rounded-[28px] border border-slate-200/80 bg-white shadow-[0_28px_90px_-42px_rgba(30,64,175,0.28)] md:grid-cols-[0.88fr_1.12fr]">
        <section className="relative hidden overflow-hidden bg-gradient-to-br from-[#1748c7] via-[#245be3] to-[#4b83f4] px-10 py-12 text-white md:flex md:flex-col lg:px-14 lg:py-14">
          <div aria-hidden="true" className="absolute -right-28 -top-24 h-80 w-80 rounded-full border border-white/10" />
          <div aria-hidden="true" className="absolute -right-12 -top-8 h-48 w-48 rounded-full border border-white/10" />
          <div aria-hidden="true" className="absolute -bottom-28 -left-24 h-72 w-72 rounded-full bg-white/[0.07] blur-2xl" />

          <div className="relative flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/15 ring-1 ring-white/20">
              <PackageCheck className="h-6 w-6" aria-hidden="true" />
            </span>
            <div>
              <p className="text-sm font-semibold tracking-wide text-blue-100">VYAPARA SETU</p>
              <p className="text-xs text-white/70">Your neighborhood, delivered</p>
            </div>
          </div>

          <div className="relative my-auto max-w-md py-12">
            <span className="mb-6 inline-flex items-center gap-2 rounded-full bg-white/12 px-3.5 py-2 text-xs font-semibold text-blue-50 ring-1 ring-white/15">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" /> Shopping made closer
            </span>
            <h1 className="text-4xl font-bold leading-[1.12] tracking-tight lg:text-[44px]">
              Good things from local stores, right to your door.
            </h1>
            <p className="mt-5 max-w-sm text-base leading-7 text-blue-100/90">
              Create your account to discover nearby essentials, support local sellers, and get convenient delivery.
            </p>

            <ul className="mt-9 space-y-4 text-sm font-medium text-white/95">
              <li className="flex items-center gap-3"><span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/15"><Check className="h-3.5 w-3.5" /></span>Shop from trusted neighborhood sellers</li>
              <li className="flex items-center gap-3"><span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/15"><MapPin className="h-3.5 w-3.5" /></span>Find what is available near you</li>
              <li className="flex items-center gap-3"><span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/15"><ShieldCheck className="h-3.5 w-3.5" /></span>Keep your account secure with phone verification</li>
            </ul>
          </div>

          <div className="relative flex items-center justify-between border-t border-white/20 pt-5 text-xs text-blue-100/80">
            <span>Local shopping, made simple.</span>
            <span className="flex items-center gap-1.5"><PackageCheck className="h-4 w-4" /> Vyapara Setu</span>
          </div>
        </section>

        <section className="flex items-center justify-center px-5 py-8 sm:px-10 sm:py-12 lg:px-14">
          <div className="w-full max-w-[460px]">
            <div className="mb-8 md:hidden">
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-50 text-blue-700">
                <PackageCheck className="h-6 w-6" aria-hidden="true" />
              </span>
              <p className="mt-3 text-sm font-bold tracking-wide text-blue-700">VYAPARA SETU</p>
            </div>
            <SignupForm prefilledCredentials={passedCredentials} />
            <p className="mt-7 text-center text-sm text-slate-500">
              Already have an account?{" "}
              <Link to="/login" className="font-semibold text-blue-700 hover:text-blue-800 hover:underline focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 rounded-sm">
                Sign in <ArrowRight className="ml-0.5 inline h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </p>
          </div>
        </section>
      </div>
      <p className="mx-auto mt-5 max-w-6xl text-center text-xs text-slate-400">By creating an account, you agree to our Terms of Service and Privacy Policy.</p>
    </main>
  );
};

export default SignupPage;

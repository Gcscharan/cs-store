import express from "express";
import { authenticateToken, requireRole } from "../../../middleware/auth";
import { deprecatedRoute } from "../../../middleware/deprecatedRoute";
import {
  createOrder,
  verifyPayment,
  getPaymentDetails,
  paymentCallback,
  getAllPayments,
  getPaymentStats,
} from "../controllers/paymentController";
import { verifyRazorpayWebhook } from "../../../middleware/razorpayWebhook";

const router = express.Router();

router.use(
  deprecatedRoute({
    label: "legacy_finance_paymentRoutes",
    replacement: "POST /api/payment-intents + POST /api/webhooks/razorpay",
  })
);


// Create Razorpay order
router.post("/create-order", authenticateToken, createOrder);

// Verify payment signature
router.post("/verify", authenticateToken, verifyPayment);

// Get payment details
// Payment identifiers are gateway credentials for reading transaction data; do not
// expose arbitrary Razorpay payment lookups to any signed-in customer.
router.get("/details/:payment_id", authenticateToken, requireRole(["admin"]), getPaymentDetails);

// Get all payments for admin panel
router.get("/", authenticateToken, requireRole(["admin"]), getAllPayments);

// Get payment statistics for admin dashboard
router.get("/stats/overview", authenticateToken, requireRole(["admin"]), getPaymentStats);

// Payment callback (for webhooks)
router.post("/callback", verifyRazorpayWebhook, paymentCallback);

export default router;

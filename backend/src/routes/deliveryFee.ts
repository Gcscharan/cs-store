import express from "express";
import { calculateDeliveryFeeController } from "../controllers/deliveryController";
import { getDeliveryQuote } from "../controllers/deliveryQuoteController";
import { authenticateToken } from "../middleware/auth";

const router = express.Router();

// Calculate delivery fee
router.post("/calculate-fee", authenticateToken, calculateDeliveryFeeController);

// Quote using the same road-distance pricing used when creating an order.
router.post("/quote", authenticateToken, getDeliveryQuote);

export default router;

import express from "express";
import {
  getDeliveryPersonnel,
  addDeliveryPersonnel,
  updateDeliveryPersonnel,
  deleteDeliveryPersonnel,
  updateDeliveryBoyLocation,
  getDeliveryBoyRoute,
  clearDeliveryBoyRoute,
} from "../controllers/deliveryPersonnelController";
import { authenticateToken, requireRole } from "../middleware/auth";

const router = express.Router();

// Get all delivery personnel
router.get("/", authenticateToken, requireRole(["admin"]), getDeliveryPersonnel);

// Add new delivery personnel
router.post("/", authenticateToken, requireRole(["admin"]), addDeliveryPersonnel);

// Update delivery personnel
router.put("/:id", authenticateToken, requireRole(["admin"]), updateDeliveryPersonnel);

// Delete delivery personnel
router.delete("/:id", authenticateToken, requireRole(["admin"]), deleteDeliveryPersonnel);

// Update delivery boy location (for real-time tracking)
router.put("/:id/location", authenticateToken, requireRole(["admin"]), updateDeliveryBoyLocation);

// Get delivery boy's active route
router.get("/:id/route", authenticateToken, requireRole(["admin"]), getDeliveryBoyRoute);

// Clear delivery boy's active route
router.delete("/:id/route", authenticateToken, requireRole(["admin"]), clearDeliveryBoyRoute);

export default router;

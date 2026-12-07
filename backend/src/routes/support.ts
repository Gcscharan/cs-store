import express from "express";
import { authenticateToken } from "../middleware/auth";
import {
  createSupportRequest,
  getMySupportRequest,
  listMySupportRequests,
  replyToMySupportRequest,
} from "../controllers/supportRequestController";

const router = express.Router();

// Any authenticated user (customer or delivery partner) can raise a support request.
router.post("/requests", authenticateToken, createSupportRequest);
router.get("/requests", authenticateToken, listMySupportRequests);
router.get("/requests/:id", authenticateToken, getMySupportRequest);
router.post("/requests/:id/replies", authenticateToken, replyToMySupportRequest);

export default router;

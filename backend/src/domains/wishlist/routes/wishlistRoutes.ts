import { Router } from "express";
import { authenticateToken, requireRole } from "../../../middleware/auth";
import { addWishlistProduct, getWishlist, removeWishlistProduct } from "../controllers/WishlistController";

const router = Router();
const customerOnly = requireRole(["customer"]);

router.use(authenticateToken, customerOnly);
router.get("/", getWishlist);
router.post("/:productId", addWishlistProduct);
router.delete("/:productId", removeWishlistProduct);

export default router;

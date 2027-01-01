const express = require("express");
const router = express.Router();
const adminController = require("../controllers/adminController");
const { protect } = require("../middleware/authMiddleware");
const { requireAdmin } = require("../middleware/roleMiddleware");

router.use(protect, requireAdmin);

router.get("/overview", adminController.getOverview);
router.get("/users", adminController.listUsers);
router.patch("/users/:id/status", adminController.updateUserStatus);
router.delete("/users/:id", adminController.deleteUser);
router.get("/skills", adminController.listAllSkills);
router.patch("/skills/:id/moderate", adminController.moderateSkill);
router.post("/categories", adminController.createCategory);
router.patch("/categories/:id", adminController.updateCategory);
router.get("/reports", adminController.listReports);
router.patch("/reports/:id", adminController.resolveReport);

module.exports = router;


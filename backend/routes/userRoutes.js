const express = require("express");
const router = express.Router();
const userController = require("../controllers/userController");
const { protect, optionalAuth } = require("../middleware/authMiddleware");
const { uploadSingleImage } = require("../middleware/uploadMiddleware");

router.put("/me", protect, userController.updateProfile);
router.post("/me/avatar", protect, uploadSingleImage, userController.uploadAvatar);
router.get("/teachers", optionalAuth, userController.listTeachers);
router.get("/recommendations", protect, userController.getRecommendations);
router.get("/dashboard/student", protect, userController.getStudentDashboard);
router.get("/dashboard/teacher", protect, userController.getTeacherDashboard);
router.get("/:id", optionalAuth, userController.getPublicProfile);

module.exports = router;


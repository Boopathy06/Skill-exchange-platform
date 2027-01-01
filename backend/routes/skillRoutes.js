const express = require("express");
const router = express.Router();
const skillController = require("../controllers/skillController");
const { protect, optionalAuth } = require("../middleware/authMiddleware");
const { uploadPortfolioImages } = require("../middleware/uploadMiddleware");
const { validateBody, skillSchema } = require("../utils/validators");

router.get("/categories", optionalAuth, skillController.listCategories);
router.get("/mine", protect, skillController.listMySkills);
router.get("/bookmarks", protect, skillController.listBookmarks);
router.get("/", optionalAuth, skillController.listSkills);
router.get("/:id", optionalAuth, skillController.getSkillById);
router.post("/", protect, validateBody(skillSchema), skillController.createSkill);
router.put("/:id", protect, validateBody(skillSchema), skillController.updateSkill);
router.delete("/:id", protect, skillController.deleteSkill);
router.post("/:id/bookmark", protect, skillController.toggleBookmark);
router.post("/:id/images", protect, uploadPortfolioImages, skillController.uploadSkillImages);
router.delete("/:id/images/:imageId", protect, skillController.removeSkillImage);

module.exports = router;


const express = require("express");
const router = express.Router();
const reviewController = require("../controllers/reviewController");
const { protect } = require("../middleware/authMiddleware");
const { validateBody, reviewSchema } = require("../utils/validators");

router.post("/", protect, validateBody(reviewSchema), reviewController.createReview);
router.get("/user/:userId", reviewController.getReviewsForUser);

module.exports = router;


const express = require("express");
const router = express.Router();
const reportController = require("../controllers/reportController");
const { protect } = require("../middleware/authMiddleware");
const { validateBody, reportSchema } = require("../utils/validators");

router.post("/", protect, validateBody(reportSchema), reportController.createReport);

module.exports = router;


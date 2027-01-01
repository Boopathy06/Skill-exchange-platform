const express = require("express");
const router = express.Router();
const sessionController = require("../controllers/sessionController");
const { protect } = require("../middleware/authMiddleware");
const { validateBody, sessionCreateSchema } = require("../utils/validators");

router.use(protect);

router.post("/", validateBody(sessionCreateSchema), sessionController.createSession);
router.get("/", sessionController.listSessions);
router.patch("/:id/reschedule", sessionController.rescheduleSession);
router.patch("/:id/cancel", sessionController.cancelSession);
router.patch("/:id/complete", sessionController.completeSession);

module.exports = router;


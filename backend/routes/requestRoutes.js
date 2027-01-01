const express = require("express");
const router = express.Router();
const requestController = require("../controllers/requestController");
const { protect } = require("../middleware/authMiddleware");
const { validateBody, requestSchema } = require("../utils/validators");

router.use(protect);

router.post("/", validateBody(requestSchema), requestController.createRequest);
router.get("/sent", requestController.listSentRequests);
router.get("/received", requestController.listReceivedRequests);
router.patch("/:id/status", requestController.updateRequestStatus);

module.exports = router;


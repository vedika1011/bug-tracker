const express = require("express");
const {
  getIssues,
  getIssueStats,
  getIssue,
  createIssue,
  updateIssue,
  deleteIssue,
} = require("../controllers/issueController");

const router = express.Router();

router.route("/").get(getIssues).post(createIssue);
router.get("/stats", getIssueStats); // must come BEFORE "/:id"
router.route("/:id").get(getIssue).put(updateIssue).delete(deleteIssue);

module.exports = router;
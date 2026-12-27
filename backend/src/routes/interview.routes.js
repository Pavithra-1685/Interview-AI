const express = require("express")
const authMiddleware = require("../middleware/auth.middleware")
const interviewController = require("../controllers/interview.controller")
const upload = require("../middleware/file.middleware")
const { aiLimiter } = require("../middleware/rateLimit.middleware")

const interviewRouter = express.Router()



/**
 * @route POST /api/interview/
 * @description generate new interview report on the basis of user self description,resume pdf and job description.
 * @access private
 */
interviewRouter.post("/", authMiddleware.authUser, aiLimiter, upload.single("resume"), interviewController.generateInterViewReportController)

/**
 * @route GET /api/interview/report/:interviewId
 * @description get interview report by interviewId.
 * @access private
 */
interviewRouter.get("/report/:interviewId", authMiddleware.authUser, interviewController.getInterviewReportByIdController)


/**
 * @route GET /api/interview/
 * @description get all interview reports of logged in user.
 * @access private
 */
interviewRouter.get("/", authMiddleware.authUser, interviewController.getAllInterviewReportsController)


/**
 * @route DELETE /api/interview/report/:interviewId
 * @description delete an interview report owned by the logged-in user.
 * @access private
 */
interviewRouter.delete("/report/:interviewId", authMiddleware.authUser, interviewController.deleteInterviewReportController)

/**
 * @route PATCH /api/interview/report/:interviewId/progress
 * @description toggle completion state of a roadmap task.
 * @access private
 */
interviewRouter.patch("/report/:interviewId/progress", authMiddleware.authUser, interviewController.updateRoadmapProgressController)

/**
 * @route POST /api/interview/report/:interviewId/feedback
 * @description evaluate a candidate's practice answer using AI.
 * @access private
 */
interviewRouter.post("/report/:interviewId/feedback", authMiddleware.authUser, aiLimiter, interviewController.evaluateAnswerController)

/**
 * @route POST /api/interview/resume/pdf/:interviewReportId
 * @description generate resume html/pdf on the basis of user self description, resume content and job description.
 * @access private
 */
interviewRouter.post("/resume/pdf/:interviewReportId", authMiddleware.authUser, aiLimiter, interviewController.generateResumePdfController)

/**
 * @route GET /api/interview/test-gemini
 * @description test Gemini API connectivity and configurations.
 * @access private
 */
interviewRouter.get("/test-gemini", authMiddleware.authUser, aiLimiter, interviewController.testGeminiController)

module.exports = interviewRouter
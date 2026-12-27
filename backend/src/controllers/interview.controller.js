const mongoose = require("mongoose")
const { generateInterviewReport, generateResumeHtml, evaluateInterviewAnswer, testGeminiConnection } = require("../services/ai.service")
const interviewReportModel = require("../models/interviewReport.model")




/**
 * @description Controller to generate interview report based on user self description, resume and job description.
 */
async function generateInterViewReportController(req, res) {
    try {
        let resumeText = ""
        if (req.file) {
            try {
                const buffer = req.file.buffer
                const magic = buffer.slice(0, 4).toString("hex").toUpperCase()
                
                // PDF magic: 25504446 (%PDF)
                if (magic === "25504446") {
                    const pdfParse = require("pdf-parse")
                    const resumeContent = await (new pdfParse.PDFParse({ data: new Uint8Array(buffer) })).getText()
                    if (resumeContent && typeof resumeContent.text === 'string') {
                        resumeText = resumeContent.text.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '').substring(0, 4000)
                    } else if (resumeContent && typeof resumeContent === 'string') {
                        resumeText = resumeContent.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '').substring(0, 4000)
                    }
                }
                // Zip/Docx magic starts with PK (504B0304)
                else if (magic.startsWith("504B")) {
                    const mammoth = require("mammoth")
                    const result = await mammoth.extractRawText({ buffer })
                    if (result && typeof result.value === 'string') {
                        resumeText = result.value.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '').substring(0, 4000)
                    }
                }
                // Fallback for everything else (.txt, .rtf, .doc, etc.)
                else {
                    const fileText = buffer.toString("utf8")
                    resumeText = fileText.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '').substring(0, 4000)
                }
            } catch (err) {
                console.error("Primary parser failed, trying absolute text fallback:", err)
                try {
                    resumeText = req.file.buffer.toString("utf8").replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '').substring(0, 4000)
                } catch (fallbackErr) {
                    console.error("Absolute fallback failed:", fallbackErr)
                }
            }
        }
        const { selfDescription, jobDescription, mode } = req.body

        if (!jobDescription || !jobDescription.trim()) {
            return res.status(400).json({
                message: "Job description is required."
            })
        }

        if (!req.file && (!selfDescription || !selfDescription.trim())) {
            return res.status(400).json({
                message: "Either a resume or a self description is required."
            })
        }

        const aiMode = mode === "detailed" ? "detailed" : "fast"

        const interViewReportByAi = await generateInterviewReport({
            resume: resumeText,
            selfDescription,
            jobDescription,
            mode: aiMode
        });
        console.log("AI Response:");
        console.log(JSON.stringify(interViewReportByAi, null, 2));

        const interviewReport = await interviewReportModel.create({
            ...interViewReportByAi,
            user: req.user.id,
            resume: resumeText,
            selfDescription,
            jobDescription,
            title: interViewReportByAi.title || "Untitled Interview Plan"
        })

        res.status(201).json({
            message: "Interview report generated successfully.",
            interviewReport
        })
    } catch (error) {
        console.error("Failed to generate interview report:", error)
        res.status(500).json({
            message: "Failed to generate interview report.",
            error: error.message
        })
    }
}

/**
 * @description Controller to get interview report by interviewId.
 */
async function getInterviewReportByIdController(req, res) {
    try {
        const { interviewId } = req.params

        if (!mongoose.Types.ObjectId.isValid(interviewId)) {
            return res.status(400).json({
                message: "Invalid interview report ID."
            })
        }

        const interviewReport = await interviewReportModel.findOne({ _id: interviewId, user: req.user.id }).lean()

        if (!interviewReport) {
            return res.status(404).json({
                message: "Interview report not found."
            })
        }

        res.status(200).json({
            message: "Interview report fetched successfully.",
            interviewReport
        })
    } catch (error) {
        console.error("Failed to fetch interview report:", error)
        res.status(500).json({
            message: "Failed to fetch interview report."
        })
    }
}


/** 
 * @description Controller to get all interview reports of logged in user.
 */
async function getAllInterviewReportsController(req, res) {
    try {
        const interviewReports = await interviewReportModel.find({ user: req.user.id }).sort({ createdAt: -1 }).select("-resume -selfDescription -jobDescription -__v -technicalQuestions -behavioralQuestions -skillGaps -preparationPlan").lean()

        res.status(200).json({
            message: "Interview reports fetched successfully.",
            interviewReports
        })
    } catch (error) {
        console.error("Failed to fetch interview reports:", error)
        res.status(500).json({
            message: "Failed to fetch interview reports."
        })
    }
}


/**
 * @description Controller to generate resume PDF based on user self description, resume and job description.
 */
async function generateResumePdfController(req, res) {
    try {
        const { interviewReportId } = req.params

        if (!mongoose.Types.ObjectId.isValid(interviewReportId)) {
            return res.status(400).json({
                message: "Invalid interview report ID."
            })
        }

        const interviewReport = await interviewReportModel.findOne({ _id: interviewReportId, user: req.user.id }).select("resume jobDescription selfDescription").lean()

        if (!interviewReport) {
            return res.status(404).json({
                message: "Interview report not found."
            })
        }

        const { resume, jobDescription, selfDescription } = interviewReport

        const userModel = require("../models/user.model")
        const user = await userModel.findById(req.user.id).select("username email").lean()
        const candidateName = user ? user.username : ""
        const candidateEmail = user ? user.email : ""

        const htmlContent = await generateResumeHtml({ 
            resume, 
            jobDescription, 
            selfDescription,
            candidateName,
            candidateEmail
        })

        res.status(200).json({
            status: "success",
            html: htmlContent
        })
    } catch (err) {
        console.error("Failed to generate resume:", err)
        res.status(500).json({
            message: "Failed to generate resume.",
            error: err.message
        })
    }
}

async function deleteInterviewReportController(req, res) {
    try {
        const { interviewId } = req.params

        if (!mongoose.Types.ObjectId.isValid(interviewId)) {
            return res.status(400).json({
                message: "Invalid interview report ID."
            })
        }

        const deleted = await interviewReportModel.findOneAndDelete({ _id: interviewId, user: req.user.id }).select("_id").lean()

        if (!deleted) {
            return res.status(404).json({
                message: "Interview report not found."
            })
        }

        res.status(200).json({
            message: "Interview report deleted successfully.",
            deletedId: deleted._id
        })
    } catch (error) {
        console.error("Failed to delete interview report:", error)
        res.status(500).json({
            message: "Failed to delete interview report."
        })
    }
}

async function updateRoadmapProgressController(req, res) {
    try {
        const { interviewId } = req.params
        const { taskKey, completed } = req.body

        if (!mongoose.Types.ObjectId.isValid(interviewId)) {
            return res.status(400).json({
                message: "Invalid interview report ID."
            })
        }

        if (typeof taskKey !== "string" || !/^\d+-\d+$/.test(taskKey) || typeof completed !== "boolean") {
            return res.status(400).json({
                message: "Valid taskKey and completed boolean are required."
            })
        }

        const update = completed
            ? { $addToSet: { completedTasks: taskKey } }
            : { $pull: { completedTasks: taskKey } }

        const updated = await interviewReportModel.findOneAndUpdate(
            { _id: interviewId, user: req.user.id },
            update,
            { new: true }
        ).select("completedTasks").lean()

        if (!updated) {
            return res.status(404).json({
                message: "Interview report not found."
            })
        }

        res.status(200).json({
            message: "Roadmap progress updated.",
            completedTasks: updated.completedTasks || []
        })
    } catch (error) {
        console.error("Failed to update roadmap progress:", error)
        res.status(500).json({
            message: "Failed to update roadmap progress."
        })
    }
}

async function evaluateAnswerController(req, res) {
    try {
        const { interviewId } = req.params
        const { question, intention, modelAnswer, userAnswer } = req.body

        if (!mongoose.Types.ObjectId.isValid(interviewId)) {
            return res.status(400).json({
                message: "Invalid interview report ID."
            })
        }

        if (typeof question !== "string" || !question.trim() || typeof userAnswer !== "string" || !userAnswer.trim()) {
            return res.status(400).json({
                message: "Question and your answer are required."
            })
        }

        if (userAnswer.length > 4000) {
            return res.status(400).json({
                message: "Answer is too long. Please keep it under 4000 characters."
            })
        }

        const report = await interviewReportModel.findOne({ _id: interviewId, user: req.user.id }).select("title").lean()

        if (!report) {
            return res.status(404).json({
                message: "Interview report not found."
            })
        }

        const feedback = await evaluateInterviewAnswer({
            question: question.trim(),
            intention: typeof intention === "string" ? intention : "",
            modelAnswer: typeof modelAnswer === "string" ? modelAnswer : "",
            userAnswer: userAnswer.trim(),
            roleTitle: report.title
        })

        res.status(200).json({
            status: "success",
            feedback
        })
    } catch (error) {
        console.error("Failed to evaluate answer:", error)
        res.status(500).json({
            message: "Failed to evaluate answer.",
            error: error.message
        })
    }
}

async function testGeminiController(req, res) {
    try {
        const results = await testGeminiConnection()
        res.status(200).json({
            status: "success",
            results
        })
    } catch (err) {
        res.status(500).json({
            status: "error",
            message: err.message
        })
    }
}

module.exports = { 
    generateInterViewReportController, 
    getInterviewReportByIdController, 
    getAllInterviewReportsController, 
    deleteInterviewReportController,
    updateRoadmapProgressController,
    evaluateAnswerController,
    generateResumePdfController,
    testGeminiController
}
import {
    getAllInterviewReports,
    generateInterviewReport,
    getInterviewReportById,
    generateResumePdf,
    deleteInterviewReport,
    updateRoadmapProgress,
    evaluateAnswer
} from "../services/interview.api"
import { useContext, useEffect } from "react"
import { InterviewContext } from "../interview.context"
import { useParams } from "react-router"


const sanitizeResumeHtml = (rawHtml) => {
    const doc = new DOMParser().parseFromString(rawHtml, "text/html")
    const forbiddenTags = "script, iframe, object, embed, applet, base, meta[http-equiv], link[rel='import']"
    doc.querySelectorAll(forbiddenTags).forEach((el) => el.remove())

    const urlAttrs = new Set(["href", "src", "action", "formaction", "xlink:href"])
    doc.querySelectorAll("*").forEach((el) => {
        for (const attr of Array.from(el.attributes)) {
            const name = attr.name.toLowerCase()
            if (name.startsWith("on")) {
                el.removeAttribute(attr.name)
                continue
            }
            if (urlAttrs.has(name)) {
                const normalized = attr.value.replace(/[\u0000-\u0020\u007F]/g, "").toLowerCase()
                if (
                    normalized.startsWith("javascript:") ||
                    normalized.startsWith("vbscript:") ||
                    normalized.startsWith("data:text/html")
                ) {
                    el.removeAttribute(attr.name)
                }
            }
        }
    })

    return `<!DOCTYPE html>${doc.documentElement.outerHTML}`
}

export const useInterview = () => {

    const context = useContext(InterviewContext)
    const { interviewId } = useParams()

    if (!context) {
        throw new Error("useInterview must be used within an InterviewProvider")
    }

    const { loading, setLoading, reportsLoading, setReportsLoading, report, setReport, reports, setReports } = context

    const generateReport = async ({ jobDescription, selfDescription, resumeFile, mode = "fast" }) => {
        setLoading(true)
        try {
            const response = await generateInterviewReport({ jobDescription, selfDescription, resumeFile, mode })
            const created = response.interviewReport
            setReport(created)
            setReports((prev) => [ created, ...prev.filter((r) => r._id !== created._id) ])
            return { success: true, data: created }
        } catch (error) {
            console.log(error)
            const errorData = error.response?.data
            const errorMsg = (errorData && typeof errorData === 'object')
                ? (errorData.error ? `${errorData.message}: ${errorData.error}` : (errorData.message || "Unknown server error"))
                : (error.message || "Unknown error")
            return { success: false, error: errorMsg }
        } finally {
            setLoading(false)
        }
    }

    const getReportById = async (interviewId) => {
        setLoading(true)
        setReport(null)
        let response = null
        try {
            response = await getInterviewReportById(interviewId)
            setReport(response.interviewReport)
        } catch (error) {
            console.log(error)
        } finally {
            setLoading(false)
        }
        return response ? response.interviewReport : null
    }

    const getReports = async () => {
        setReportsLoading(true)
        let response = null
        try {
            response = await getAllInterviewReports()
            setReports(response.interviewReports)
        } catch (error) {
            console.log(error)
        } finally {
            setReportsLoading(false)
        }

        return response ? response.interviewReports : []
    }

    const getResumePdf = async (interviewReportId) => {
        try {
            const data = await generateResumePdf({ interviewReportId })
            if (data && data.html) {
                return { success: true, html: sanitizeResumeHtml(data.html) }
            }
            return { success: false, error: "Failed to generate resume HTML." }
        } catch (error) {
            console.log(error)

            let serverError = "An unknown error occurred."
            if (error.response?.data) {
                const data = error.response.data
                if (typeof data === "object") {
                    serverError = data.error?.message || data.error || data.message || JSON.stringify(data)
                } else {
                    serverError = data
                }
            } else {
                serverError = error.message
            }
            return { success: false, error: serverError }
        }
    }

    const deleteReport = async (id) => {
        try {
            await deleteInterviewReport(id)
            setReports((prev) => prev.filter((r) => r._id !== id))
            setReport((prev) => (prev && prev._id === id ? null : prev))
            return { success: true }
        } catch (error) {
            return {
                success: false,
                error: error.response?.data?.message || error.message || "Failed to delete report."
            }
        }
    }

    const toggleTaskCompletion = async ({ interviewId: targetId, taskKey, completed }) => {
        const previousTasks = report?.completedTasks || []
        const optimisticTasks = completed
            ? Array.from(new Set([ ...previousTasks, taskKey ]))
            : previousTasks.filter((k) => k !== taskKey)

        setReport((prev) => (prev && prev._id === targetId ? { ...prev, completedTasks: optimisticTasks } : prev))

        try {
            const data = await updateRoadmapProgress({ interviewId: targetId, taskKey, completed })
            setReport((prev) => (prev && prev._id === targetId ? { ...prev, completedTasks: data.completedTasks } : prev))
            return { success: true }
        } catch (error) {
            setReport((prev) => (prev && prev._id === targetId ? { ...prev, completedTasks: previousTasks } : prev))
            return {
                success: false,
                error: error.response?.data?.message || error.message || "Failed to save progress."
            }
        }
    }

    const getAnswerFeedback = async ({ interviewId: targetId, question, intention, modelAnswer, userAnswer }) => {
        try {
            const data = await evaluateAnswer({ interviewId: targetId, question, intention, modelAnswer, userAnswer })
            if (data && data.feedback) {
                return { success: true, feedback: data.feedback }
            }
            return { success: false, error: "Invalid feedback response." }
        } catch (error) {
            return {
                success: false,
                error: error.response?.data?.error || error.response?.data?.message || error.message || "Failed to evaluate answer."
            }
        }
    }

    useEffect(() => {
        if (interviewId) {
            if (!report || report._id !== interviewId) {
                getReportById(interviewId)
            }
        } else {
            getReports()
        }
    }, [ interviewId ])

    return {
        loading,
        reportsLoading,
        report,
        reports,
        generateReport,
        getReportById,
        getReports,
        deleteReport,
        toggleTaskCompletion,
        getAnswerFeedback,
        getResumePdf
    }

}
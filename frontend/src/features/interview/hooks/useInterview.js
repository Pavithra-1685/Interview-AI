import { getAllInterviewReports, generateInterviewReport, getInterviewReportById, generateResumePdf } from "../services/interview.api"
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

    const { loading, setLoading, report, setReport, reports, setReports } = context

    const generateReport = async ({ jobDescription, selfDescription, resumeFile }) => {
        setLoading(true)
        try {
            const response = await generateInterviewReport({ jobDescription, selfDescription, resumeFile })
            setReport(response.interviewReport)
            return { success: true, data: response.interviewReport }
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
        setLoading(true)
        let response = null
        try {
            response = await getAllInterviewReports()
            setReports(response.interviewReports)
        } catch (error) {
            console.log(error)
        } finally {
            setLoading(false)
        }

        return response ? response.interviewReports : []
    }

    const getResumePdf = async (interviewReportId) => {
        const printWindow = window.open("", "_blank")
        if (printWindow) {
            printWindow.document.write("<html><head><title>Generating Resume...</title><style>body{background:#0d1117;color:#fff;font-family:system-ui,sans-serif;display:flex;align-items:center;justify-content:center;height:100vh;margin:0;} h2{font-weight:400;animation:pulse 1.5s infinite;} @keyframes pulse{0%,100%{opacity:0.6;}50%{opacity:1;}}</style></head><body><h2>Generating your tailored resume, please wait...</h2></body></html>")
        }

        try {
            const data = await generateResumePdf({ interviewReportId })
            if (data && data.html) {
                if (printWindow) {
                    const safeHtml = sanitizeResumeHtml(data.html)
                    printWindow.document.open()
                    printWindow.document.write(safeHtml)
                    printWindow.document.close()

                    let printed = false
                    const triggerPrint = () => {
                        if (printed || printWindow.closed) return
                        printed = true
                        printWindow.focus()
                        printWindow.print()
                    }
                    printWindow.addEventListener("load", triggerPrint, { once: true })
                    setTimeout(triggerPrint, 800)
                }
            } else {
                if (printWindow) printWindow.close()
                alert("Failed to generate resume HTML.")
            }
        }
        catch (error) {
            console.log(error)
            if (printWindow) printWindow.close()
            
            let serverError = "An unknown error occurred."
            if (error.response?.data) {
                const data = error.response.data
                if (typeof data === "object") {
                    serverError = data.error?.message || data.message || JSON.stringify(data)
                } else {
                    serverError = data
                }
            } else {
                serverError = error.message
            }
            alert("Error generating resume:\n\n" + serverError)
        }
    }

    useEffect(() => {
        if (interviewId) {
            getReportById(interviewId)
        } else {
            getReports()
        }
    }, [ interviewId ])

    return { loading, report, reports, generateReport, getReportById, getReports, getResumePdf }

}
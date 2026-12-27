import axios from "axios";

const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL ?? (import.meta.env.DEV ? "http://localhost:3000" : ""),
    withCredentials: true,
})


/**
 * @description Service to generate interview report based on user self description, resume and job description.
 */
export const generateInterviewReport = async ({ jobDescription, selfDescription, resumeFile, mode = "fast" }) => {

    const formData = new FormData()
    formData.append("jobDescription", jobDescription)
    formData.append("selfDescription", selfDescription)
    formData.append("mode", mode)
    if (resumeFile) {
        formData.append("resume", resumeFile)
    }

    const response = await api.post("/api/interview/", formData, {
        headers: {
            "Content-Type": "multipart/form-data"
        }
    })

    return response.data

}


/**
 * @description Service to get interview report by interviewId.
 */
export const getInterviewReportById = async (interviewId) => {
    const response = await api.get(`/api/interview/report/${interviewId}`)

    return response.data
}


/**
 * @description Service to get all interview reports of logged in user.
 */
export const getAllInterviewReports = async () => {
    const response = await api.get("/api/interview/")

    return response.data
}


export const generateResumePdf = async ({ interviewReportId }) => {
    const response = await api.post(`/api/interview/resume/pdf/${interviewReportId}`)

    return response.data
}

export const deleteInterviewReport = async (interviewId) => {
    const response = await api.delete(`/api/interview/report/${interviewId}`)

    return response.data
}

export const updateRoadmapProgress = async ({ interviewId, taskKey, completed }) => {
    const response = await api.patch(`/api/interview/report/${interviewId}/progress`, {
        taskKey,
        completed
    })

    return response.data
}

export const evaluateAnswer = async ({ interviewId, question, intention, modelAnswer, userAnswer }) => {
    const response = await api.post(`/api/interview/report/${interviewId}/feedback`, {
        question,
        intention,
        modelAnswer,
        userAnswer
    })

    return response.data
}
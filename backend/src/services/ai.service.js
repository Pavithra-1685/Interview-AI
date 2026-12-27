const { GoogleGenAI } = require("@google/genai")

const DEFAULT_GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite"
const DETAILED_GEMINI_MODEL = "gemini-3.5-flash"

function resolveModel(mode) {
    return mode === "detailed" ? DETAILED_GEMINI_MODEL : DEFAULT_GEMINI_MODEL
}

const ai = new GoogleGenAI({
    apiKey: process.env.GOOGLE_GENAI_API_KEY
})


const interviewReportSchema = {
    type: "OBJECT",
    properties: {
        matchScore: {
            type: "INTEGER",
            description: "A score between 0 and 100 indicating how well the candidate's profile matches the job description."
        },
        title: {
            type: "STRING",
            description: "The title of the job for which the interview report is generated."
        },
        technicalQuestions: {
            type: "ARRAY",
            description: "Technical questions that can be asked in the interview along with their intention and how to answer them.",
            items: {
                type: "OBJECT",
                properties: {
                    question: { type: "STRING", description: "The technical question." },
                    intention: { type: "STRING", description: "The intention of interviewer behind asking this question." },
                    answer: { type: "STRING", description: "How to answer this question, what points to cover, what approach to take etc." }
                },
                required: [ "question", "intention", "answer" ]
            }
        },
        behavioralQuestions: {
            type: "ARRAY",
            description: "Behavioral questions that can be asked in the interview along with their intention and how to answer them.",
            items: {
                type: "OBJECT",
                properties: {
                    question: { type: "STRING", description: "The behavioral question." },
                    intention: { type: "STRING", description: "The intention of interviewer behind asking this question." },
                    answer: { type: "STRING", description: "How to answer this question, what points to cover, what approach to take etc." }
                },
                required: [ "question", "intention", "answer" ]
            }
        },
        skillGaps: {
            type: "ARRAY",
            description: "List of skill gaps in the candidate's profile along with their severity.",
            items: {
                type: "OBJECT",
                properties: {
                    skill: { type: "STRING", description: "The skill which the candidate is lacking." },
                    severity: { type: "STRING", enum: [ "low", "medium", "high" ], description: "The severity of this skill gap." }
                },
                required: [ "skill", "severity" ]
            }
        },
        preparationPlan: {
            type: "ARRAY",
            description: "A day-wise preparation plan for the candidate to follow in order to prepare for the interview effectively.",
            items: {
                type: "OBJECT",
                properties: {
                    day: { type: "INTEGER", description: "The day number in the preparation plan, starting from 1." },
                    focus: { type: "STRING", description: "The main focus of this day in the preparation plan." },
                    tasks: {
                        type: "ARRAY",
                        items: { type: "STRING" },
                        description: "List of tasks to be done on this day."
                    }
                },
                required: [ "day", "focus", "tasks" ]
            }
        }
    },
    required: [ "matchScore", "title", "technicalQuestions", "behavioralQuestions", "skillGaps", "preparationPlan" ]
}

async function generateInterviewReport({ resume, selfDescription, jobDescription, mode = "fast" }) {

    const prompt = `Generate an interview report for a candidate with the following details:
                        Resume: ${resume}
                        Self Description: ${selfDescription}
                        Job Description: ${jobDescription}
`

    const response = await ai.models.generateContent({
        model: resolveModel(mode),
        contents: prompt,
        config: {
            responseMimeType: "application/json",
            responseSchema: interviewReportSchema,
        }
    })

    return JSON.parse(response.text)

}



async function generateResumeHtml({ resume, selfDescription, jobDescription, candidateName, candidateEmail }) {

    const resumePdfSchema = {
        type: "OBJECT",
        properties: {
            html: {
                type: "STRING",
                description: "The HTML content of the resume which can be converted to PDF using any library like puppeteer."
            }
        },
        required: [ "html" ]
    }

    const prompt = `Generate a tailored, professional resume for a candidate with the following details:
                        Candidate Name: ${candidateName || "Not provided"}
                        Candidate Email: ${candidateEmail || "Not provided"}
                        Resume context / Existing resume data: ${resume || "Not provided"}
                        Self Description: ${selfDescription || "Not provided"}
                        Target Job Description: ${jobDescription}

                        CRITICAL GUIDELINES & CONSTRAINTS:
                        1. STRICT FACTUAL ADHERENCE: You MUST base all the professional details of the resume (candidate name, contact info, job roles, company names, employment dates, credentials, and achievements) strictly on the provided "Resume context / Existing resume data" and "Self Description".
                        2. IDENTITY RESOLUTION: Prioritize using the candidate's real name, location, and contact details (email, phone, links) parsed from the "Resume context / Existing resume data" (e.g. if it has a real name like "Pavithra H" or a location like a city/state) over the provided "Candidate Name" if the provided Candidate Name is a placeholder or generic username (e.g. starts with "user_" or contains "test"). If the resume context does not contain a name or location, use the provided Candidate Name or leave a placeholder.
                        3. EXTRACT EDUCATION DETAILS: You MUST extract the candidate's real educational degree names, university names, and graduation dates from the "Resume context / Existing resume data" if they are present. Do not use placeholders like "[Degree Name]" or "[University Name]" if this information exists in the resume context.
                        4. NO FABRICATION / HALLUCINATION: Under no circumstances should you invent, fabricate, or hallucinate any fictitious employers, educational degrees, graduation dates, project details, certifications, or work experiences that are not mentioned in the candidate's input.
                        5. TAILOR WITH CONTEXT: To tailor the resume for the target Job Description, highlight and prioritize the candidate's actual matching skills, adjust the wording of their existing achievements to align with keywords from the Job Description, and restructure the layout to emphasize relevant experience. Do NOT invent new achievements or skills the candidate does not have.
                        6. DUMMY INFORMATION / PLACEHOLDERS: If contact info (like phone, email, or location) or education info is completely absent from both the resume context and self description, leave standard placeholders (e.g., "[Email]", "[Phone]", or "[Location]") instead of making up fake information.
                        7. OUTPUT FORMAT: The response should be a JSON object with a single field "html" containing the raw HTML content of the resume. 
                        8. STYLING & STRUCTURE: The HTML content must be beautifully formatted, modern, and structured using clean HTML/CSS suitable for PDF conversion (via page print). Make it simple, elegant, ATS-friendly, and ensure it prints cleanly on 1-2 pages. Do not include markdown code block formatting (like \`\`\`html) inside the JSON string value.
                    `

    const response = await ai.models.generateContent({
        model: DEFAULT_GEMINI_MODEL,
        contents: prompt,
        config: {
            responseMimeType: "application/json",
            responseSchema: resumePdfSchema,
        }
    })


    const jsonContent = JSON.parse(response.text)

    return jsonContent.html

}

async function testGeminiConnection() {
    const results = {};
    results.apiKeyPresent = !!process.env.GOOGLE_GENAI_API_KEY;
    
    try {
        const response = await ai.models.generateContent({
            model: "gemini-3.5-flash",
            contents: "Hello, this is a test.",
        });
        results.gemini_3_5_flash = {
            success: true,
            text: response.text
        };
    } catch (err) {
        results.gemini_3_5_flash = {
            success: false,
            error: err.message
        };
    }

    try {
        const response = await ai.models.generateContent({
            model: "gemini-3.5-flash-lite",
            contents: "Hello, this is a test.",
        });
        results.gemini_3_5_flash_lite = {
            success: true,
            text: response.text
        };
    } catch (err) {
        results.gemini_3_5_flash_lite = {
            success: false,
            error: err.message
        };
    }

    return results;
}

const answerFeedbackSchema = {
    type: "OBJECT",
    properties: {
        score: {
            type: "INTEGER",
            description: "Score from 0 to 100 evaluating how strong the candidate's answer is."
        },
        summary: {
            type: "STRING",
            description: "A concise 1-2 sentence overall evaluation of the answer."
        },
        strengths: {
            type: "ARRAY",
            items: { type: "STRING" },
            description: "Up to 3 specific strengths in the candidate's answer."
        },
        improvements: {
            type: "ARRAY",
            items: { type: "STRING" },
            description: "Up to 3 concrete suggestions to improve the answer."
        }
    },
    required: [ "score", "summary", "strengths", "improvements" ]
}

async function evaluateInterviewAnswer({ question, intention, modelAnswer, userAnswer, roleTitle }) {
    const prompt = `You are a concise, constructive technical and behavioral interviewer evaluating a candidate's practice answer for the role: ${roleTitle || "Software Role"}.

Interview Question: ${question}
Interviewer Intention: ${intention || "Assess clarity, depth, and relevance."}
Reference Model Answer: ${modelAnswer || "N/A"}
Candidate's Answer: ${userAnswer}

Score honestly from 0 to 100 based on technical/behavioral accuracy, clarity, structure, and completeness. Keep feedback practical, specific, and brief.`

    const response = await ai.models.generateContent({
        model: DEFAULT_GEMINI_MODEL,
        contents: prompt,
        config: {
            responseMimeType: "application/json",
            responseSchema: answerFeedbackSchema,
        }
    })

    return JSON.parse(response.text)
}

module.exports = { generateInterviewReport, generateResumeHtml, evaluateInterviewAnswer, testGeminiConnection }
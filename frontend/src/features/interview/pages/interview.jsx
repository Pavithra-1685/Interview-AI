import React, { useState, useRef, useEffect } from 'react'
import '../style/interview.scss'
import { useInterview } from '../hooks/useInterview.js'
import { useNavigate, useParams } from 'react-router'



const NAV_ITEMS = [
    { id: 'technical', label: 'Technical Questions', icon: (<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="16 18 22 12 16 6" /><polyline points="8 6 2 12 8 18" /></svg>) },
    { id: 'behavioral', label: 'Behavioral Questions', icon: (<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /></svg>) },
    { id: 'roadmap', label: 'Road Map', icon: (<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="3 11 22 2 13 21 11 13 3 11" /></svg>) },
]

// ── Sub-components ────────────────────────────────────────────────────────────
const QuestionCard = ({ item, index, open, onToggle, interviewId, onEvaluateAnswer }) => {
    const [ userAnswer, setUserAnswer ] = useState("")
    const [ evaluating, setEvaluating ] = useState(false)
    const [ feedback, setFeedback ] = useState(null)
    const [ feedbackError, setFeedbackError ] = useState("")

    const handleEvaluate = async () => {
        setFeedbackError("")
        if (!userAnswer.trim()) {
            setFeedbackError("Write your answer above before requesting feedback.")
            return
        }
        setEvaluating(true)
        const result = await onEvaluateAnswer({
            interviewId,
            question: item.question,
            intention: item.intention,
            modelAnswer: item.answer,
            userAnswer: userAnswer.trim()
        })
        setEvaluating(false)
        if (result?.success && result.feedback) {
            setFeedback(result.feedback)
        } else {
            setFeedbackError(result?.error || "Could not evaluate your answer.")
        }
    }

    const feedbackScoreClass =
        feedback?.score >= 80 ? 'score--high' :
            feedback?.score >= 60 ? 'score--mid' : 'score--low'

    return (
        <div className='q-card'>
            <div className='q-card__header' onClick={onToggle}>
                <span className='q-card__index'>Q{index + 1}</span>
                <p className='q-card__question'>{item.question}</p>
                <span className={`q-card__chevron ${open ? 'q-card__chevron--open' : ''}`}>
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 12 15 18 9" /></svg>
                </span>
            </div>
            {open && (
                <div className='q-card__body'>
                    <div className='q-card__section'>
                        <span className='q-card__tag q-card__tag--intention'>Intention</span>
                        <p>{item.intention}</p>
                    </div>
                    <div className='q-card__section'>
                        <span className='q-card__tag q-card__tag--answer'>Model Answer</span>
                        <p>{item.answer}</p>
                    </div>
                    <div className='q-card__practice'>
                        <span className='q-card__tag q-card__tag--practice'>Practice Your Answer</span>
                        <textarea
                            className='q-card__textarea'
                            value={userAnswer}
                            onChange={(e) => setUserAnswer(e.target.value)}
                            placeholder='Draft your answer here to get instant AI feedback...'
                            rows={3}
                            maxLength={4000}
                        />
                        <div className='q-card__practice-actions'>
                            <button
                                type='button'
                                className='practice-btn'
                                onClick={handleEvaluate}
                                disabled={evaluating}
                            >
                                {evaluating ? 'Evaluating...' : 'Get AI Feedback'}
                            </button>
                            {feedback && (
                                <span className={`practice-score ${feedbackScoreClass}`}>
                                    Score: {feedback.score}/100
                                </span>
                            )}
                        </div>
                        {feedbackError && (
                            <p className='q-card__feedback-error' role='alert'>{feedbackError}</p>
                        )}
                        {feedback && (
                            <div className='q-card__feedback'>
                                <p className='q-card__feedback-summary'>{feedback.summary}</p>
                                {feedback.strengths?.length > 0 && (
                                    <div className='q-card__feedback-group'>
                                        <strong>Strengths</strong>
                                        <ul>
                                            {feedback.strengths.map((s, i) => <li key={i}>{s}</li>)}
                                        </ul>
                                    </div>
                                )}
                                {feedback.improvements?.length > 0 && (
                                    <div className='q-card__feedback-group'>
                                        <strong>To Improve</strong>
                                        <ul>
                                            {feedback.improvements.map((s, i) => <li key={i}>{s}</li>)}
                                        </ul>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    )
}

const RoadMapDay = ({ day, completedSet, onToggleTask }) => (
    <div className='roadmap-day'>
        <div className='roadmap-day__header'>
            <span className='roadmap-day__badge'>Day {day.day}</span>
            <h3 className='roadmap-day__focus'>{day.focus}</h3>
        </div>
        <ul className='roadmap-day__tasks'>
            {day.tasks.map((task, i) => {
                const taskKey = `${day.day}-${i}`
                const isDone = completedSet.has(taskKey)
                return (
                    <li key={taskKey} className={isDone ? 'roadmap-task roadmap-task--done' : 'roadmap-task'}>
                        <label className='roadmap-task__label'>
                            <input
                                type='checkbox'
                                className='roadmap-task__checkbox'
                                checked={isDone}
                                onChange={(e) => onToggleTask(taskKey, e.target.checked)}
                            />
                            <span>{task}</span>
                        </label>
                    </li>
                )
            })}
        </ul>
    </div>
)

// ── Main Component ────────────────────────────────────────────────────────────
const Interview = () => {
    const [ activeNav, setActiveNav ] = useState('technical')
    const [ resumeLoading, setResumeLoading ] = useState(false)
    const [ resumeHtml, setResumeHtml ] = useState("")
    const [ resumeError, setResumeError ] = useState("")
    const [ progressError, setProgressError ] = useState("")
    const [ openCards, setOpenCards ] = useState({})
    const resumeIframeRef = useRef(null)
    const { report, loading, getResumePdf, toggleTaskCompletion, getAnswerFeedback } = useInterview()
    const { interviewId } = useParams()
    const navigate = useNavigate()

    const toggleCard = (key) => {
        setOpenCards((prev) => ({ ...prev, [ key ]: !prev[ key ] }))
    }

    const areAllExpanded = (section, count) => {
        if (!count) return false
        for (let i = 0; i < count; i++) {
            if (!openCards[ `${section}-${i}` ]) return false
        }
        return true
    }

    const handleToggleAll = (section, count) => {
        const nextOpen = !areAllExpanded(section, count)
        setOpenCards((prev) => {
            const updated = { ...prev }
            for (let i = 0; i < count; i++) {
                updated[ `${section}-${i}` ] = nextOpen
            }
            return updated
        })
    }

    const handleToggleTask = async (taskKey, completed) => {
        setProgressError("")
        const result = await toggleTaskCompletion({ interviewId, taskKey, completed })
        if (!result?.success) {
            setProgressError(result?.error || "Failed to save roadmap progress.")
        }
    }

    useEffect(() => {
        if (!resumeHtml) return
        const onKeyDown = (e) => {
            if (e.key === 'Escape') setResumeHtml("")
        }
        window.addEventListener('keydown', onKeyDown)
        return () => window.removeEventListener('keydown', onKeyDown)
    }, [ resumeHtml ])

    const handleOpenResume = async () => {
        setResumeError("")
        setResumeLoading(true)
        const result = await getResumePdf(interviewId)
        setResumeLoading(false)
        if (result?.success && result.html) {
            setResumeHtml(result.html)
        } else {
            setResumeError(result?.error || "Failed to generate resume preview.")
        }
    }

    const handlePrintResume = () => {
        const frameWindow = resumeIframeRef.current?.contentWindow
        if (frameWindow) {
            frameWindow.focus()
            frameWindow.print()
        }
    }

    if (loading) {
        return (
            <main className='loading-screen'>
                <h1>Loading your interview plan...</h1>
            </main>
        )
    }

    if (!report) {
        return (
            <main className='loading-screen'>
                <h1>Interview report not found.</h1>
                <button
                    onClick={() => navigate('/')}
                    className='button primary-button'
                    style={{ marginTop: '1rem' }}
                >
                    Back to Home
                </button>
            </main>
        )
    }

    const scoreColor =
        report.matchScore >= 80 ? 'score--high' :
            report.matchScore >= 60 ? 'score--mid' : 'score--low'

    const getMatchDetails = (score) => {
        if (score >= 80) {
            return {
                text: 'Strong match for this role',
                class: 'match-score__sub--high'
            }
        }
        if (score >= 60) {
            return {
                text: 'Moderate match for this role',
                class: 'match-score__sub--mid'
            }
        }
        return {
            text: 'Weak match for this role',
            class: 'match-score__sub--low'
        }
    }
    const matchDetails = getMatchDetails(report.matchScore)
    const completedSet = new Set(report.completedTasks || [])
    const totalTasks = report.preparationPlan.reduce((sum, d) => sum + (d.tasks?.length || 0), 0)
    const completedCount = report.preparationPlan.reduce(
        (sum, d) => sum + (d.tasks || []).filter((_, i) => completedSet.has(`${d.day}-${i}`)).length,
        0
    )
    const progressPct = totalTasks > 0 ? Math.round((completedCount / totalTasks) * 100) : 0


    return (
        <div className='interview-page'>
            <div className='interview-layout'>

                {/* ── Left Nav ── */}
                <nav className='interview-nav'>
                    <div className="nav-content">
                        <button
                            onClick={() => navigate('/')}
                            className='interview-nav__item interview-nav__item--back'
                        >
                            <span className='interview-nav__icon'>
                                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="19" y1="12" x2="5" y2="12"></line><polyline points="12 19 5 12 12 5"></polyline></svg>
                            </span>
                            Back to Home
                        </button>
                        <p className='interview-nav__label'>Sections</p>
                        {NAV_ITEMS.map(item => (
                            <button
                                key={item.id}
                                className={`interview-nav__item ${activeNav === item.id ? 'interview-nav__item--active' : ''}`}
                                onClick={() => setActiveNav(item.id)}
                            >
                                <span className='interview-nav__icon'>{item.icon}</span>
                                {item.label}
                            </button>
                        ))}
                    </div>
                    <button
                        onClick={handleOpenResume}
                        disabled={resumeLoading}
                        className='button primary-button' >
                        <svg height={"0.8rem"} style={{ marginRight: "0.8rem" }} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M10.6144 17.7956 11.492 15.7854C12.2731 13.9966 13.6789 12.5726 15.4325 11.7942L17.8482 10.7219C18.6162 10.381 18.6162 9.26368 17.8482 8.92277L15.5079 7.88394C13.7092 7.08552 12.2782 5.60881 11.5105 3.75894L10.6215 1.61673C10.2916.821765 9.19319.821767 8.8633 1.61673L7.97427 3.75892C7.20657 5.60881 5.77553 7.08552 3.97685 7.88394L1.63658 8.92277C.868537 9.26368.868536 10.381 1.63658 10.7219L4.0523 11.7942C5.80589 12.5726 7.21171 13.9966 7.99275 15.7854L8.8704 17.7956C9.20776 18.5682 10.277 18.5682 10.6144 17.7956ZM19.4014 22.6899 19.6482 22.1242C20.0882 21.1156 20.8807 20.3125 21.8695 19.8732L22.6299 19.5353C23.0412 19.3526 23.0412 18.7549 22.6299 18.5722L21.9121 18.2532C20.8978 17.8026 20.0911 16.9698 19.6586 15.9269L19.4052 15.3156C19.2285 14.8896 18.6395 14.8896 18.4628 15.3156L18.2094 15.9269C17.777 16.9698 16.9703 17.8026 15.956 18.2532L15.2381 18.5722C14.8269 18.7549 14.8269 19.3526 15.2381 19.5353L15.9985 19.8732C16.9874 20.3125 17.7798 21.1156 18.2198 22.1242L18.4667 22.6899C18.6473 23.104 19.2207 23.104 19.4014 22.6899Z"></path></svg>
                        {resumeLoading ? 'Generating Resume...' : 'Download Resume'}
                    </button>
                </nav>

                <div className='interview-divider' />

                {/* ── Center Content ── */}
                <main className='interview-content'>
                    <div className='report-title-bar'>
                        <span className='report-title-bar__label'>Interview Plan</span>
                        <h1 className='report-title-bar__title'>{report.title || 'Untitled Position'}</h1>
                    </div>

                    {(resumeError || progressError) && (
                        <div className='inline-error' role='alert'>
                            <span>{resumeError || progressError}</span>
                            <button
                                type='button'
                                className='inline-error__close'
                                onClick={() => {
                                    setResumeError("")
                                    setProgressError("")
                                }}
                                aria-label='Dismiss error'
                            >
                                &times;
                            </button>
                        </div>
                    )}
                    {activeNav === 'technical' && (
                        <section>
                            <div className='content-header'>
                                <div className='content-header__left'>
                                    <h2>Technical Questions</h2>
                                    <span className='content-header__count'>{report.technicalQuestions.length} questions</span>
                                </div>
                                <button
                                    type='button'
                                    className='expand-all-btn'
                                    onClick={() => handleToggleAll('technical', report.technicalQuestions.length)}
                                >
                                    {areAllExpanded('technical', report.technicalQuestions.length) ? 'Collapse All' : 'Expand All'}
                                </button>
                            </div>
                            <div className='q-list'>
                                {report.technicalQuestions.map((q, i) => (
                                    <QuestionCard
                                        key={i}
                                        item={q}
                                        index={i}
                                        open={!!openCards[ `technical-${i}` ]}
                                        onToggle={() => toggleCard(`technical-${i}`)}
                                        interviewId={interviewId}
                                        onEvaluateAnswer={getAnswerFeedback}
                                    />
                                ))}
                            </div>
                        </section>
                    )}

                    {activeNav === 'behavioral' && (
                        <section>
                            <div className='content-header'>
                                <div className='content-header__left'>
                                    <h2>Behavioral Questions</h2>
                                    <span className='content-header__count'>{report.behavioralQuestions.length} questions</span>
                                </div>
                                <button
                                    type='button'
                                    className='expand-all-btn'
                                    onClick={() => handleToggleAll('behavioral', report.behavioralQuestions.length)}
                                >
                                    {areAllExpanded('behavioral', report.behavioralQuestions.length) ? 'Collapse All' : 'Expand All'}
                                </button>
                            </div>
                            <div className='q-list'>
                                {report.behavioralQuestions.map((q, i) => (
                                    <QuestionCard
                                        key={i}
                                        item={q}
                                        index={i}
                                        open={!!openCards[ `behavioral-${i}` ]}
                                        onToggle={() => toggleCard(`behavioral-${i}`)}
                                        interviewId={interviewId}
                                        onEvaluateAnswer={getAnswerFeedback}
                                    />
                                ))}
                            </div>
                        </section>
                    )}

                    {activeNav === 'roadmap' && (
                        <section>
                            <div className='content-header'>
                                <div className='content-header__left'>
                                    <h2>Preparation Road Map</h2>
                                    <span className='content-header__count'>{report.preparationPlan.length}-day plan</span>
                                </div>
                                <span className='content-header__count'>{completedCount} / {totalTasks} done ({progressPct}%)</span>
                            </div>
                            {totalTasks > 0 && (
                                <div className='roadmap-progress' aria-label='Preparation progress'>
                                    <div className='roadmap-progress__fill' style={{ width: `${progressPct}%` }} />
                                </div>
                            )}
                            <div className='roadmap-list'>
                                {report.preparationPlan.map((day) => (
                                    <RoadMapDay
                                        key={day.day}
                                        day={day}
                                        completedSet={completedSet}
                                        onToggleTask={handleToggleTask}
                                    />
                                ))}
                            </div>
                        </section>
                    )}
                </main>

                <div className='interview-divider' />

                {/* ── Right Sidebar ── */}
                <aside className='interview-sidebar'>

                    {/* Match Score */}
                    <div className='match-score'>
                        <p className='match-score__label'>Match Score</p>
                        <div className={`match-score__ring ${scoreColor}`}>
                            <span className='match-score__value'>{report.matchScore}</span>
                            <span className='match-score__pct'>%</span>
                        </div>
                        <p className={`match-score__sub ${matchDetails.class}`}>{matchDetails.text}</p>
                    </div>

                    <div className='sidebar-divider' />

                    {/* Skill Gaps */}
                    <div className='skill-gaps'>
                        <p className='skill-gaps__label'>Skill Gaps</p>
                        <div className='skill-gaps__list'>
                            {report.skillGaps.map((gap, i) => (
                                <span key={i} className={`skill-tag skill-tag--${gap.severity}`}>
                                    {gap.skill}
                                </span>
                            ))}
                        </div>
                    </div>

                </aside>
            </div>

            {resumeHtml && (
                <div
                    className='resume-modal-backdrop'
                    role='dialog'
                    aria-modal='true'
                    aria-label='Resume preview'
                    onClick={() => setResumeHtml("")}
                >
                    <div className='resume-modal' onClick={(e) => e.stopPropagation()}>
                        <div className='resume-modal__header'>
                            <h2>Tailored Resume Preview</h2>
                            <div className='resume-modal__actions'>
                                <button
                                    type='button'
                                    className='button primary-button'
                                    onClick={handlePrintResume}
                                >
                                    Print / Save as PDF
                                </button>
                                <button
                                    type='button'
                                    className='resume-modal__close'
                                    onClick={() => setResumeHtml("")}
                                    aria-label='Close preview'
                                >
                                    Close
                                </button>
                            </div>
                        </div>
                        <iframe
                            ref={resumeIframeRef}
                            className='resume-modal__frame'
                            title='Tailored Resume Preview'
                            srcDoc={resumeHtml}
                            sandbox='allow-same-origin allow-modals'
                        />
                    </div>
                </div>
            )}
        </div>
    )
}

export default Interview
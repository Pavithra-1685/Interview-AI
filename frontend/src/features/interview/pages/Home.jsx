import React, { useState, useRef, useEffect } from 'react'
import "../style/home.scss"
import { useInterview } from '../hooks/useInterview.js'
import { useNavigate } from 'react-router'
import { useAuth } from '../../auth/hooks/useAuth.js'

const Home = () => {

    const { loading, reportsLoading, generateReport, deleteReport, reports } = useInterview()
    const { user, handleLogout } = useAuth()
    const [ jobDescription, setJobDescription ] = useState("")
    const [ selfDescription, setSelfDescription ] = useState("")
    const [ selectedFileName, setSelectedFileName ] = useState("")
    const [ profileDropdownOpen, setProfileDropdownOpen ] = useState(false)
    const [ dragActive, setDragActive ] = useState(false)
    const [ formError, setFormError ] = useState("")
    const [ aiMode, setAiMode ] = useState("fast")
    const [ searchQuery, setSearchQuery ] = useState("")
    const [ scoreFilter, setScoreFilter ] = useState("all")
    const [ confirmDeleteId, setConfirmDeleteId ] = useState(null)
    const [ deletingId, setDeletingId ] = useState(null)
    
    const resumeInputRef = useRef()
    const dropdownRef = useRef()

    const handleDrag = (e) => {
        e.preventDefault()
        e.stopPropagation()
        if (e.type === "dragenter" || e.type === "dragover") {
            setDragActive(true)
        } else if (e.type === "dragleave") {
            setDragActive(false)
        }
    }

    const clearSelectedFile = () => {
        if (resumeInputRef.current) {
            resumeInputRef.current.value = ""
        }
        setSelectedFileName("")
    }

    const handleDrop = (e) => {
        e.preventDefault()
        e.stopPropagation()
        setDragActive(false)
        if (e.dataTransfer.files && e.dataTransfer.files[0]) {
            const file = e.dataTransfer.files[0]
            if (file.size > 10 * 1024 * 1024) {
                setFormError("The selected file is too large. Maximum allowed size is 10MB.")
                return
            }
            setFormError("")
            if (resumeInputRef.current) {
                const dataTransfer = new DataTransfer()
                dataTransfer.items.add(file)
                resumeInputRef.current.files = dataTransfer.files
                setSelectedFileName(file.name)
            }
        }
    }

    const navigate = useNavigate()

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setProfileDropdownOpen(false)
            }
        }
        document.addEventListener("mousedown", handleClickOutside)
        return () => {
            document.removeEventListener("mousedown", handleClickOutside)
        }
    }, [])

    const handleGenerateReport = async () => {
        setFormError("")
        if (!jobDescription || !jobDescription.trim()) {
            setFormError("Job Description is required to generate an interview strategy.")
            return
        }

        const resumeFile = resumeInputRef.current?.files?.[ 0 ]
        if (!resumeFile && (!selfDescription || !selfDescription.trim())) {
            setFormError("Please either upload a Resume or provide a Quick Self-Description to give the AI context on your profile.")
            return
        }

        const result = await generateReport({ jobDescription, selfDescription, resumeFile, mode: aiMode })
        if (result.success && result.data && result.data._id) {
            navigate(`/interview/${result.data._id}`)
        } else {
            setFormError(`Failed to generate interview strategy: ${result.error || "Please verify your inputs and API keys."}`)
        }
    }

    const handleDeleteReport = async (e, id) => {
        e.stopPropagation()
        setFormError("")
        setDeletingId(id)
        const result = await deleteReport(id)
        setDeletingId(null)
        setConfirmDeleteId(null)
        if (!result.success) {
            setFormError(result.error || "Failed to delete interview report.")
        }
    }

    const filteredReports = reports.filter((r) => {
        const title = (r.title || "Untitled Position").toLowerCase()
        const matchesQuery = title.includes(searchQuery.trim().toLowerCase())
        const score = Number(r.matchScore ?? 0)
        const matchesScore =
            scoreFilter === "all" ||
            (scoreFilter === "high" && score >= 80) ||
            (scoreFilter === "mid" && score >= 60 && score < 80) ||
            (scoreFilter === "low" && score < 60)
        return matchesQuery && matchesScore
    })

    if (loading) {
        return (
            <main className='loading-screen'>
                <h1>Loading your interview plan...</h1>
            </main>
        )
    }

    return (
        <div className='home-page'>

            {/* Page Header */}
            <header className='page-header'>
                <h1>Create Your Custom <span className='highlight'>Interview Plan</span></h1>
                <p>Let our AI analyze the job requirements and your unique profile to build a winning strategy.</p>
            </header>

            {/* Main Card */}
            <div className='interview-card'>
                <div className='interview-card__body'>

                    {/* Left Panel - Job Description */}
                    <div className='panel panel--left'>
                        <div className='panel__header'>
                            <span className='panel__icon'>
                                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="7" width="20" height="14" rx="2" ry="2" /><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" /></svg>
                            </span>
                            <h2>Target Job Description</h2>
                            <span className='badge badge--required'>Required</span>
                        </div>
                        <textarea
                            value={jobDescription}
                            onChange={(e) => { setJobDescription(e.target.value) }}
                            className='panel__textarea'
                            placeholder={`Paste the full job description here...\ne.g. 'Senior Frontend Engineer at Google requires proficiency in React, TypeScript, and large-scale system design...'`}
                            maxLength={5000}
                        />
                        <div className='char-counter'>{jobDescription.length} / 5000 chars</div>
                    </div>

                    {/* Vertical Divider */}
                    <div className='panel-divider' />

                    {/* Right Panel - Profile */}
                    <div className='panel panel--right'>
                        <div className='panel__header'>
                            <div className='profile-dropdown-wrapper' ref={dropdownRef}>
                                <button 
                                    className='panel__icon panel__icon--button'
                                    onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
                                    title="View Profile"
                                >
                                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /></svg>
                                </button>
                                {profileDropdownOpen && user && (
                                    <div className='profile-dropdown-menu'>
                                        <div className='dropdown-header'>
                                            <span className='dropdown-label'>Logged in as</span>
                                            <span className='dropdown-username'>{user.username}</span>
                                        </div>
                                        <div className='dropdown-divider' />
                                        <button onClick={handleLogout} className='dropdown-item logout-action'>
                                            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><polyline points="16 17 21 12 16 7" /><line x1="21" y1="12" x2="9" y2="12" /></svg>
                                            Logout
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Upload Resume */}
                        <div className='upload-section'>
                            <label className='section-label'>
                                Upload Resume
                                <span className='badge badge--best'>Best Results</span>
                            </label>
                            <label 
                                className={`dropzone ${dragActive ? 'dropzone--drag-active' : ''}`} 
                                htmlFor='resume'
                                onDragEnter={handleDrag}
                                onDragLeave={handleDrag}
                                onDragOver={handleDrag}
                                onDrop={handleDrop}
                            >
                                <span className='dropzone__icon'>
                                    <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="16 16 12 12 8 16" /><line x1="12" y1="12" x2="12" y2="21" /><path d="M20.39 18.39A5 5 0 0 0 18 9h-1.26A8 8 0 1 0 3 16.3" /></svg>
                                </span>
                                <p className='dropzone__title'>
                                    {selectedFileName ? `Selected: ${selectedFileName}` : "Click to upload or drag & drop"}
                                </p>
                                <p className='dropzone__subtitle'>PDF, DOCX, DOC, TXT, RTF, or ODT (Max 10MB)</p>
                                <input
                                    ref={resumeInputRef}
                                    onChange={(e) => {
                                        if (e.target.files && e.target.files[0]) {
                                            const file = e.target.files[0]
                                            if (file.size > 10 * 1024 * 1024) {
                                                setFormError("The selected file is too large. Maximum allowed size is 10MB.")
                                                e.target.value = ""
                                                setSelectedFileName("")
                                                return
                                            }
                                            setFormError("")
                                            setSelectedFileName(file.name)
                                        } else {
                                            setSelectedFileName("")
                                        }
                                    }}
                                    hidden
                                    type='file'
                                    id='resume'
                                    name='resume'
                                    accept='.pdf,.docx,.txt,.doc,.rtf,.odt'
                                />
                            </label>
                            {selectedFileName && (
                                <div className='selected-file-bar'>
                                    <span className='selected-file-bar__name' title={selectedFileName}>
                                        {selectedFileName}
                                    </span>
                                    <button
                                        type='button'
                                        className='remove-file-btn'
                                        onClick={clearSelectedFile}
                                    >
                                        Remove file
                                    </button>
                                </div>
                            )}
                        </div>

                        {/* OR Divider */}
                        <div className='or-divider'><span>OR</span></div>

                        {/* Quick Self-Description */}
                        <div className='self-description'>
                            <label className='section-label' htmlFor='selfDescription'>Quick Self-Description</label>
                            <textarea
                                value={selfDescription}
                                onChange={(e) => { setSelfDescription(e.target.value) }}
                                id='selfDescription'
                                name='selfDescription'
                                className='panel__textarea panel__textarea--short'
                                placeholder="Briefly describe your experience, key skills, and years of experience if you don't have a resume handy..."
                            />
                        </div>

                        {/* Info Box */}
                        <div className='info-box'>
                            <span className='info-box__icon'>
                                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" stroke="#1a1f27" strokeWidth="2" /><line x1="12" y1="16" x2="12.01" y2="16" stroke="#1a1f27" strokeWidth="2" /></svg>
                            </span>
                            <p>Either a <strong>Resume</strong> or a <strong>Self Description</strong> is required to generate a personalized plan.</p>
                        </div>
                    </div>
                </div>

                {/* Inline Error Banner */}
                {formError && (
                    <div className='error-banner' role='alert'>
                        <span>{formError}</span>
                        <button
                            type='button'
                            className='error-banner__close'
                            onClick={() => setFormError("")}
                            aria-label='Dismiss error'
                        >
                            &times;
                        </button>
                    </div>
                )}

                {/* Card Footer */}
                <div className='interview-card__footer'>
                    <div className='footer-controls'>
                        <div className='mode-toggle' role='group' aria-label='AI generation mode'>
                            <button
                                type='button'
                                className={`mode-toggle__btn ${aiMode === 'fast' ? 'mode-toggle__btn--active' : ''}`}
                                onClick={() => setAiMode('fast')}
                            >
                                Fast (~4s)
                            </button>
                            <button
                                type='button'
                                className={`mode-toggle__btn ${aiMode === 'detailed' ? 'mode-toggle__btn--active' : ''}`}
                                onClick={() => setAiMode('detailed')}
                            >
                                Detailed (~15–25s)
                            </button>
                        </div>
                        <span className='footer-info'>
                            {aiMode === 'fast'
                                ? 'Uses Gemini Flash-Lite for quick results'
                                : 'Uses Gemini Flash for deeper analysis'}
                        </span>
                    </div>
                    <button
                        onClick={handleGenerateReport}
                        disabled={loading}
                        className='generate-btn'>
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l2.4 7.4H22l-6.2 4.5 2.4 7.4L12 17l-6.2 4.3 2.4-7.4L2 9.4h7.6z" /></svg>
                        {loading ? 'Generating Strategy...' : 'Generate My Interview Strategy'}
                    </button>
                </div>
            </div>

            {/* Recent Reports List */}
            {reportsLoading && reports.length === 0 ? (
                <section className='recent-reports'>
                    <h2>My Recent Interview Plans</h2>
                    <p className='report-meta'>Loading recent plans...</p>
                </section>
            ) : reports.length > 0 && (
                <section className='recent-reports'>
                    <div className='recent-reports__header'>
                        <h2>My Recent Interview Plans</h2>
                        <div className='reports-toolbar'>
                            <input
                                type='search'
                                className='reports-search'
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder='Search by role title...'
                                aria-label='Search interview plans'
                            />
                            <select
                                className='reports-filter'
                                value={scoreFilter}
                                onChange={(e) => setScoreFilter(e.target.value)}
                                aria-label='Filter by match score'
                            >
                                <option value='all'>All scores</option>
                                <option value='high'>High (80%+)</option>
                                <option value='mid'>Mid (60–79%)</option>
                                <option value='low'>Low (&lt;60%)</option>
                            </select>
                        </div>
                    </div>
                    {filteredReports.length === 0 ? (
                        <p className='report-meta'>No interview plans match your search or filter.</p>
                    ) : (
                        <ul className='reports-list'>
                            {filteredReports.map(report => (
                                <li key={report._id} className='report-item' onClick={() => navigate(`/interview/${report._id}`)}>
                                    <div className='report-item__top'>
                                        <h3>{report.title || 'Untitled Position'}</h3>
                                        {confirmDeleteId === report._id ? (
                                            <div className='report-item__confirm' onClick={(e) => e.stopPropagation()}>
                                                <button
                                                    type='button'
                                                    className='report-action report-action--danger'
                                                    disabled={deletingId === report._id}
                                                    onClick={(e) => handleDeleteReport(e, report._id)}
                                                >
                                                    {deletingId === report._id ? 'Deleting...' : 'Confirm'}
                                                </button>
                                                <button
                                                    type='button'
                                                    className='report-action'
                                                    disabled={deletingId === report._id}
                                                    onClick={(e) => {
                                                        e.stopPropagation()
                                                        setConfirmDeleteId(null)
                                                    }}
                                                >
                                                    Cancel
                                                </button>
                                            </div>
                                        ) : (
                                            <button
                                                type='button'
                                                className='report-item__delete'
                                                title='Delete interview plan'
                                                aria-label={`Delete ${report.title || 'Untitled Position'}`}
                                                onClick={(e) => {
                                                    e.stopPropagation()
                                                    setConfirmDeleteId(report._id)
                                                }}
                                            >
                                                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6" /><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" /><path d="M10 11v6" /><path d="M14 11v6" /><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" /></svg>
                                            </button>
                                        )}
                                    </div>
                                    <p className='report-meta'>Generated on {new Date(report.createdAt).toLocaleDateString()}</p>
                                    <p className={`match-score ${report.matchScore >= 80 ? 'score--high' : report.matchScore >= 60 ? 'score--mid' : 'score--low'}`}>Match Score: {report.matchScore}%</p>
                                </li>
                            ))}
                        </ul>
                    )}
                </section>
            )}

            {/* Page Footer */}
            <footer className='page-footer'>
                <span>Interview-AI &bull; Powered by Google Gemini</span>
            </footer>
        </div>
    )
}

export default Home
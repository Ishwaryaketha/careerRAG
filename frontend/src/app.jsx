import { useState } from "react";
import {
    uploadResume,
    analyzeResume,
    careerMatch
} from "./services/api";

import Chat from "./Chat";
import "./App.css";

function App() {
    const [file, setFile] = useState(null);
    const [uploaded, setUploaded] = useState(false);
    const [chunks, setChunks] = useState(0);
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState("");
    const [analysis, setAnalysis] = useState(null);
    const [analysisLoading, setAnalysisLoading] = useState(false);
    const [analysisError, setAnalysisError] = useState("");
    const [careerRole, setCareerRole] = useState("");
    const [careerResult, setCareerResult] = useState(null);
    const [careerLoading, setCareerLoading] = useState(false);
    const [careerError, setCareerError] = useState("");
    const [activePage, setActivePage] = useState("dashboard");

    const navItems = [
        { id: "dashboard", label: "🏠 Dashboard" },
        { id: "analyze", label: "✨ Analyze Resume" },
        { id: "chat", label: "💬 AI Chat" },
        { id: "match", label: "🎯 Job Match" },
        { id: "analysis", label: "📊 Analysis" }
    ];

    const handleUpload = async () => {
        if (!file) {
            setMessage("Please select a PDF resume first.");
            return;
        }

        setLoading(true);
        setMessage("");

        try {
            const result = await uploadResume(file);
            console.log("Upload response:", result);

            setUploaded(true);

            const chunkCount =
                result.chunks ??
                result.chunk_count ??
                result.num_chunks ??
                0;

            setChunks(chunkCount);
            setMessage(result.message || "Resume processed successfully.");
        } catch (error) {
            console.error(error);
            setMessage(
                error.message ||
                "Something went wrong while processing the resume."
            );
        } finally {
            setLoading(false);
        }
    };

    const handleAnalyze = async () => {
        setAnalysisLoading(true);
        setAnalysisError("");

        try {
            const result = await analyzeResume();
            console.log("Resume analysis:", result);
            setAnalysis(result);
        } catch (error) {
            console.error("Analysis failed:", error);
            setAnalysisError(error.message);
        } finally {
            setAnalysisLoading(false);
        }
    };

    const handleCareerMatch = async () => {
        if (!careerRole.trim()) {
            setCareerError("Please enter a target role.");
            return;
        }

        setCareerLoading(true);
        setCareerError("");
        setCareerResult(null);

        try {
            const result = await careerMatch(careerRole.trim());
            console.log("Career match:", result);
            setCareerResult(result);
        } catch (error) {
            console.error("Career match failed:", error);
            setCareerError(error.message);
        } finally {
            setCareerLoading(false);
        }
    };

    const renderTopbar = () => (
        <header className="topbar">
            <div>
                <h2>Career based on Your Resume</h2>
                <p>
                    Understand your resume and discover your career opportunities.
                </p>
            </div>

            <div className="profile">
                <div className="avatar">RK</div>
                <div>
                    <strong>Career Profile</strong>
                    <span>Resume Assistant</span>
                </div>
            </div>
        </header>
    );

    const renderDashboard = () => (
        <>
            <section className="stats">
                <div className="stat-card">
                    <div className="stat-icon">🧠</div>
                    <div>
                        <span>Skills</span>
                        <strong>{analysis?.skills?.length || "--"}</strong>
                    </div>
                </div>

                <div className="stat-card">
                    <div className="stat-icon">🚀</div>
                    <div>
                        <span>Projects</span>
                        <strong>{analysis?.projects?.length || "--"}</strong>
                    </div>
                </div>

                <div className="stat-card">
                    <div className="stat-icon">📚</div>
                    <div>
                        <span>Resume Chunks</span>
                        <strong>{chunks || "--"}</strong>
                    </div>
                </div>

                <div className="stat-card">
                    <div className="stat-icon">🎯</div>
                    <div>
                        <span>Job Matches</span>
                        <strong>{careerResult ? `${careerResult.match_score}%` : "--"}</strong>
                    </div>
                </div>
            </section>

            <section className="upload-card">
                <div className="section-heading">
                    <div>
                        <h3>Upload Your Resume</h3>
                        <p>Upload your PDF and let CareerRAG build your profile.</p>
                    </div>

                    {uploaded && <span className="status">✓ Resume Ready</span>}
                </div>

                <div className="upload-box">
                    <div className="upload-icon">📄</div>

                    <div className="upload-content">
                        <h4>{file ? file.name : "Choose your resume"}</h4>
                        <p>PDF files only</p>
                    </div>

                    <label className="choose-button">
                        Choose PDF
                        <input
                            type="file"
                            accept=".pdf"
                            onChange={(event) => {
                                const selectedFile = event.target.files?.[0];
                                if (!selectedFile) return;

                                setFile(selectedFile);
                                setUploaded(false);
                                setChunks(0);
                                setMessage("");
                            }}
                        />
                    </label>

                    <button
                        className="process-button"
                        onClick={handleUpload}
                        disabled={loading}
                    >
                        {loading ? "Processing..." : "Process Resume"}
                    </button>
                </div>

                {message && <div className="message">{message}</div>}
            </section>

            <section className="insights-grid">
                <div className="insight-card">
                    <div className="card-header">
                        <div>
                            <h3>🧠 Career Insights</h3>
                            <p>AI-powered resume analysis</p>
                        </div>
                    </div>

                    {analysis?.skills?.length ? (
                        <div className="insight-body">
                            <div className="skill-list">
                                {analysis.skills.slice(0, 6).map((skill, index) => (
                                    <span key={index} className="skill-tag">
                                        {skill}
                                    </span>
                                ))}
                            </div>
                            <p className="insight-note">
                                Your uploaded resume highlights these core strengths.
                            </p>
                        </div>
                    ) : (
                        <div className="empty-state">
                            <div className="empty-icon">✨</div>
                            <h4>Your career insights</h4>
                            <p>
                                Upload your resume and add your AI analysis to reveal the skills,
                                projects, and experience that matter most.
                            </p>
                        </div>
                    )}
                </div>

                <div className="insight-card">
                    <div className="card-header">
                        <div>
                            <h3>🎯 Job Readiness</h3>
                            <p>Career matching</p>
                        </div>
                    </div>

                    {careerResult ? (
                        <div className="insight-body">
                            <div className="score-inline">
                                <span className="score-ring">{careerResult.match_score}%</span>
                                <div>
                                    <strong>{careerResult.role}</strong>
                                    <p>Resume compatibility score</p>
                                </div>
                            </div>
                            <div className="skill-list">
                                {careerResult.matching_skills?.slice(0, 6).map((skill, index) => (
                                    <span key={index} className="skill-tag">
                                        {skill}
                                    </span>
                                ))}
                            </div>
                        </div>
                    ) : (
                        <div className="empty-state">
                            <div className="empty-icon">🚀</div>
                            <h4>Match yourself with jobs</h4>
                            <p>
                                Compare your resume against a target role and identify the skill gaps
                                worth closing next.
                            </p>
                        </div>
                    )}
                </div>
            </section>
        </>
    );

    const renderAnalysisPage = (title, description, buttonLabel) => (
        <div className="page-panel">
            <div className="page-header">
                <div>
                    <h2>{title}</h2>
                    <p>{description}</p>
                </div>

                <button
                    className="primary-button"
                    onClick={handleAnalyze}
                    disabled={analysisLoading}
                >
                    {analysisLoading ? "Analyzing..." : buttonLabel}
                </button>
            </div>

            {analysisLoading && <div className="analysis-loading">Analyzing your resume...</div>}
            {analysisError && <div className="analysis-error">{analysisError}</div>}

            {analysis ? (
                <section className="analysis-section">
                    <div className="section-title">
                        <div>
                            <h2>Resume Analysis</h2>
                            <p>AI-extracted insights from your resume</p>
                        </div>

                        <div className="analysis-badge">✨ AI Generated</div>
                    </div>

                    <div className="analysis-grid">
                        <div className="analysis-card">
                            <div className="analysis-icon">🧠</div>
                            <h3>Technical Skills</h3>
                            <div className="skill-list">
                                {analysis.skills?.map((skill, index) => (
                                    <span key={index} className="skill-tag">
                                        {skill}
                                    </span>
                                ))}
                            </div>
                        </div>

                        <div className="analysis-card">
                            <div className="analysis-icon">🚀</div>
                            <h3>Projects</h3>
                            {analysis.projects?.length > 0 ? (
                                <ul className="analysis-list">
                                    {analysis.projects.map((project, index) => (
                                        <li key={index}>{project}</li>
                                    ))}
                                </ul>
                            ) : (
                                <p className="empty-analysis">No projects found.</p>
                            )}
                        </div>

                        <div className="analysis-card">
                            <div className="analysis-icon">🎓</div>
                            <h3>Education</h3>
                            {analysis.education?.length > 0 ? (
                                <ul className="analysis-list">
                                    {analysis.education.map((item, index) => (
                                        <li key={index}>{item}</li>
                                    ))}
                                </ul>
                            ) : (
                                <p className="empty-analysis">No education information found.</p>
                            )}
                        </div>

                        <div className="analysis-card">
                            <div className="analysis-icon">📜</div>
                            <h3>Certifications</h3>
                            {analysis.certifications?.length > 0 ? (
                                <ul className="analysis-list">
                                    {analysis.certifications.map((certificate, index) => (
                                        <li key={index}>{certificate}</li>
                                    ))}
                                </ul>
                            ) : (
                                <p className="empty-analysis">No certifications found.</p>
                            )}
                        </div>

                        <div className="analysis-card">
                            <div className="analysis-icon">💼</div>
                            <h3>Experience</h3>
                            {analysis.experience?.length > 0 ? (
                                <ul className="analysis-list">
                                    {analysis.experience.map((item, index) => (
                                        <li key={index}>{item}</li>
                                    ))}
                                </ul>
                            ) : (
                                <p className="empty-analysis">No professional experience found.</p>
                            )}
                        </div>
                    </div>
                </section>
            ) : (
                <div className="page-empty">
                    <div className="empty-icon">✨</div>
                    <h4>Resume analysis is ready when you are</h4>
                    <p>Generate a detailed AI summary of your resume to review skills, projects, and experience.</p>
                </div>
            )}
        </div>
    );

    const renderMatchPage = () => (
        <div className="page-panel">
            <div className="page-header">
                <div>
                    <h2>Job Match</h2>
                    <p>Compare your resume with a target role and uncover the strongest fit.</p>
                </div>
            </div>

            <div className="career-search">
                <input
                    type="text"
                    value={careerRole}
                    onChange={(event) => setCareerRole(event.target.value)}
                    onKeyDown={(event) => {
                        if (event.key === "Enter") handleCareerMatch();
                    }}
                    placeholder="Enter target role e.g. Python Developer"
                />

                <button onClick={handleCareerMatch} disabled={careerLoading}>
                    {careerLoading ? "Analyzing..." : "🎯 Match Career"}
                </button>
            </div>

            {careerError && <div className="analysis-error">{careerError}</div>}

            {careerResult && (
                <div className="career-result">
                    <div className="match-score-card">
                        <div className="score-circle">
                            <span>{careerResult.match_score}%</span>
                        </div>
                        <div>
                            <h3>{careerResult.role}</h3>
                            <p>Resume compatibility score</p>
                        </div>
                    </div>

                    <div className="career-columns">
                        <div className="career-card">
                            <h3>✅ Matching Skills</h3>
                            <div className="skill-list">
                                {careerResult.matching_skills?.map((skill, index) => (
                                    <span key={index} className="skill-tag">
                                        {skill}
                                    </span>
                                ))}
                            </div>
                        </div>

                        <div className="career-card">
                            <h3>📚 Skills to Develop</h3>
                            <div className="skill-list">
                                {careerResult.missing_skills?.map((skill, index) => (
                                    <span key={index} className="missing-skill-tag">
                                        {skill}
                                    </span>
                                ))}
                            </div>
                        </div>

                        <div className="career-card">
                            <h3>💪 Strengths</h3>
                            <ul className="analysis-list">
                                {careerResult.strengths?.map((strength, index) => (
                                    <li key={index}>{strength}</li>
                                ))}
                            </ul>
                        </div>

                        <div className="career-card">
                            <h3>🚀 Recommendations</h3>
                            <ul className="analysis-list">
                                {careerResult.recommendations?.map((recommendation, index) => (
                                    <li key={index}>{recommendation}</li>
                                ))}
                            </ul>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );

    const renderSettingsPage = () => (
        <div className="page-panel">
            <div className="page-header">
                <div>
                    <h2>Settings</h2>
                    <p>Manage your CareerRAG workspace preferences.</p>
                </div>
            </div>

            <div className="settings-grid">
                <div className="settings-card">
                    <h3>Profile</h3>
                    <p>Resume assistant preferences and account details.</p>
                </div>
                <div className="settings-card">
                    <h3>AI Preferences</h3>
                    <p>Adjust your default analysis behavior and assistant style.</p>
                </div>
                <div className="settings-card">
                    <h3>Data Privacy</h3>
                    <p>Review how uploaded resumes are processed and stored.</p>
                </div>
            </div>
        </div>
    );

    const renderPage = () => {
        switch (activePage) {
            case "dashboard":
                return renderDashboard();
            case "analyze":
                return renderAnalysisPage(
                    "Analyze Resume",
                    "Use Gemini-powered resume analysis to review the strongest parts of your profile.",
                    "Run Analysis"
                );
            case "chat":
                return (
                    <div className="page-panel chat-page-panel">
                        <Chat />
                    </div>
                );
            case "match":
                return renderMatchPage();
            case "analysis":
                return renderAnalysisPage(
                    "Analysis",
                    "Review a clean, export-ready view of your resume insights and career strengths.",
                    "Refresh Analysis"
                );
            case "settings":
                return renderSettingsPage();
            default:
                return renderDashboard();
        }
    };

    return (
        <div className="app">
            <aside className="sidebar">
                <div className="logo">
                    <div className="logo-icon">CR</div>
                    <div>
                        <h1>CareerRAG</h1>
                        <span>AI Career Copilot</span>
                    </div>
                </div>

                <nav className="navigation">
                    {navItems.map((item) => (
                        <button
                            key={item.id}
                            className={`nav-item ${activePage === item.id ? "active" : ""}`}
                            onClick={() => setActivePage(item.id)}
                        >
                            <span>{item.label.split(" ")[0]}</span>
                            {item.label.replace(item.label.split(" ")[0], "")}
                        </button>
                    ))}
                </nav>

                <div className="sidebar-bottom">
                    <button
                        className={`nav-item ${activePage === "settings" ? "active" : ""}`}
                        onClick={() => setActivePage("settings")}
                    >
                        <span>⚙️</span>
                        Settings
                    </button>
                </div>
            </aside>

            <main className="main">
                {renderTopbar()}
                {renderPage()}
            </main>
        </div>
    );
}

export default App;
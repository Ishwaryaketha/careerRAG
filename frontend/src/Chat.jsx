import { useState } from "react";
import { askQuestion } from "./services/api";


function Chat() {

    const [question, setQuestion] = useState("");

    const [messages, setMessages] = useState([]);

    const [loading, setLoading] = useState(false);


    const sendQuestion = async () => {

        const trimmedQuestion =
            question.trim();

        if (!trimmedQuestion || loading) {
            return;
        }


        setMessages((previous) => [
            ...previous,
            {
                role: "user",
                content: trimmedQuestion
            }
        ]);


        setQuestion("");

        setLoading(true);


        try {

            const result =
                await askQuestion(trimmedQuestion);

            console.log(
                "RAG response:",
                result
            );


            const answer =
                result.answer ||
                result.response ||
                result.message ||
                "No answer was returned.";


            setMessages((previous) => [
                ...previous,
                {
                    role: "assistant",
                    content: answer,
                    sources:
                        result.sources ||
                        result.context ||
                        []
                }
            ]);


        } catch (error) {

            setMessages((previous) => [
                ...previous,
                {
                    role: "assistant",
                    content:
                        `Error: ${error.message}`
                }
            ]);

        } finally {

            setLoading(false);
        }
    };


    const handleKeyDown = (event) => {

        if (
            event.key === "Enter" &&
            !event.shiftKey
        ) {

            event.preventDefault();

            sendQuestion();
        }
    };


    return (

        <section className="chat-card">


            <div className="chat-header">

                <div>

                    <h3>
                        💬 AI Career Assistant
                    </h3>

                    <p>
                        Ask questions about your resume.
                    </p>

                </div>


                <div className="ai-status">

                    <span></span>

                    RAG Online

                </div>

            </div>


            <div className="chat-messages">


                {messages.length === 0 && (

                    <div className="chat-empty">

                        <div className="chat-empty-icon">
                            ✨
                        </div>

                        <h4>
                            Ask CareerRAG anything
                        </h4>

                        <p>
                            Your questions are answered
                            using information retrieved
                            from your resume.
                        </p>


                        <div className="suggestions">

                            <button
                                onClick={() =>
                                    setQuestion(
                                        "What are my strongest technical skills?"
                                    )
                                }
                            >
                                What are my strongest skills?
                            </button>


                            <button
                                onClick={() =>
                                    setQuestion(
                                        "Summarize my projects."
                                    )
                                }
                            >
                                Summarize my projects
                            </button>


                            <button
                                onClick={() =>
                                    setQuestion(
                                        "What career roles fit my resume?"
                                    )
                                }
                            >
                                What roles fit my profile?
                            </button>

                        </div>

                    </div>

                )}


                {messages.map(
                    (message, index) => (

                        <div
                            key={index}
                            className={
                                message.role === "user"
                                    ? "message-row user-message"
                                    : "message-row assistant-message"
                            }
                        >

                            <div className="message-avatar">

                                {message.role === "user"
                                    ? "You"
                                    : "CR"}

                            </div>


                            <div className="message-content">

                                <div className="message-role">

                                    {message.role === "user"
                                        ? "You"
                                        : "CareerRAG"}

                                </div>


                                <div className="message-text">

                                    {message.content}

                                </div>


                                {message.sources &&
                                    message.sources.length > 0 && (

                                    <div className="sources">

                                        <strong>
                                            🔍 Retrieved Sources
                                        </strong>


                                        {message.sources.map(
                                            (source, sourceIndex) => (

                                                <div
                                                    key={sourceIndex}
                                                    className="source-item"
                                                >

                                                    {typeof source === "string"
                                                        ? source
                                                        : JSON.stringify(source)}

                                                </div>

                                            )
                                        )}

                                    </div>

                                )}

                            </div>

                        </div>

                    )
                )}


                {loading && (

                    <div className="message-row assistant-message">

                        <div className="message-avatar">
                            CR
                        </div>

                        <div className="message-content">

                            <div className="message-role">
                                CareerRAG
                            </div>

                            <div className="typing">

                                <span></span>
                                <span></span>
                                <span></span>

                                Thinking...

                            </div>

                        </div>

                    </div>

                )}

            </div>


            <div className="chat-input-area">

                <textarea
                    value={question}
                    onChange={(event) =>
                        setQuestion(event.target.value)
                    }
                    onKeyDown={handleKeyDown}
                    placeholder="Ask something about your resume..."
                    rows="2"
                    disabled={loading}
                />


                <button
                    className="send-button"
                    onClick={sendQuestion}
                    disabled={
                        loading ||
                        !question.trim()
                    }
                >

                    {loading
                        ? "..."
                        : "Send"}

                </button>

            </div>


            <div className="chat-footer">

                🔒 Answers are generated from your
                uploaded resume using RAG.

            </div>


        </section>

    );
}


export default Chat;
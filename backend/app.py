import os

from flask import Flask, request, jsonify
from flask_cors import CORS
from dotenv import load_dotenv

from google import genai

from rag import RAGSystem


# ============================================================
# ENVIRONMENT
# ============================================================

load_dotenv()


# ============================================================
# FLASK
# ============================================================

app = Flask(__name__)

CORS(app)


# ============================================================
# UPLOADS
# ============================================================

UPLOAD_FOLDER = "uploads"

os.makedirs(
    UPLOAD_FOLDER,
    exist_ok=True
)


# ============================================================
# GEMINI
# ============================================================

api_key = os.getenv("GEMINI_API_KEY")

if not api_key:

    raise ValueError(
        "GEMINI_API_KEY is missing from .env"
    )


client = genai.Client(
    api_key=api_key
)


# ============================================================
# RAG
# ============================================================

rag = RAGSystem()


# ============================================================
# HOME
# ============================================================

@app.route("/")
def home():

    return jsonify({
        "message": "CareerRAG API is running",
        "status": "healthy"
    })


# ============================================================
# UPLOAD RESUME
# ============================================================

@app.route(
    "/upload",
    methods=["POST"]
)
def upload_resume():

    if "file" not in request.files:

        return jsonify({
            "error": "No file uploaded"
        }), 400


    file = request.files["file"]


    if file.filename == "":

        return jsonify({
            "error": "No file selected"
        }), 400


    if not file.filename.lower().endswith(".pdf"):

        return jsonify({
            "error": "Only PDF files are supported"
        }), 400


    # Save PDF

    file_path = os.path.join(
        UPLOAD_FOLDER,
        file.filename
    )

    file.save(file_path)


    try:

        # Process PDF

        number_of_chunks = rag.process_pdf(
            file_path
        )


        print(
            f"Resume processed: "
            f"{number_of_chunks} chunks"
        )


        return jsonify({

            "message":
                "Resume processed successfully",

            "chunks":
                number_of_chunks

        })


    except Exception as e:

        print(
            "Resume processing error:",
            e
        )


        return jsonify({
            "error": str(e)
        }), 500


# ============================================================
# ASK QUESTION
# ============================================================

@app.route(
    "/ask",
    methods=["POST"]
)
def ask_question():

    data = request.get_json()


    # --------------------------------------------------------
    # Validate request
    # --------------------------------------------------------

    if not data:

        return jsonify({
            "error": "Request body is required"
        }), 400


    if "question" not in data:

        return jsonify({
            "error": "Question is required"
        }), 400


    question = data["question"].strip()


    if not question:

        return jsonify({
            "error": "Question cannot be empty"
        }), 400


    try:

        # ====================================================
        # STEP 1 — RETRIEVAL
        # ====================================================

        results = rag.search(
            question,
            top_k=5
        )


        print("\n===================================")
        print("USER QUESTION")
        print("===================================")
        print(question)


        print("\n===================================")
        print("RETRIEVED CHUNKS")
        print("===================================")


        for i, result in enumerate(
            results,
            start=1
        ):

            print(
                f"\nChunk {i}"
            )

            print(
                f"Score: "
                f"{result['score']:.4f}"
            )

            print(
                f"Page: "
                f"{result.get('page', 'N/A')}"
            )

            print(
                result["text"][:500]
            )


        # ====================================================
        # STEP 2 — CHECK RETRIEVAL
        # ====================================================

        if not results:

            return jsonify({

                "answer":
                    "I couldn't find that information "
                    "in the uploaded resume.",

                "sources": []

            })


        # ====================================================
        # STEP 3 — BUILD RAG CONTEXT
        # ====================================================

        context_parts = []


        for i, result in enumerate(
            results,
            start=1
        ):

            context_parts.append(
                f"""
--- RESUME SOURCE {i} ---

Page:
{result.get("page", "Unknown")}

Similarity Score:
{result["score"]:.4f}

Resume Content:
{result["text"]}

--- END SOURCE {i} ---
"""
            )


        context = "\n".join(
            context_parts
        )


        # ====================================================
        # STEP 4 — PROMPT ENGINEERING
        # ====================================================

        prompt = f"""
You are CareerRAG, an AI career assistant.

You answer questions about a user's resume.

The text between <resume_context> and
</resume_context> was retrieved directly from
the user's uploaded resume.

You MUST use this retrieved resume context
to answer the user's question.

IMPORTANT INSTRUCTIONS:

1. Treat the resume context as the source of truth.

2. Answer the user's question using information
   that appears in the resume context.

3. You MAY combine information from multiple
   resume sources when necessary.

4. Do NOT invent information.

5. Do NOT add skills, technologies, projects,
   companies, education, achievements or experience
   that are not present in the resume context.

6. If the requested information is actually present
   in the resume context, ANSWER THE QUESTION.
   Do NOT say that the information is missing.

7. Only say:

"I couldn't find that information in the uploaded resume."

   when the requested information genuinely does
   not appear anywhere in the provided context.

8. Keep the answer clear, professional and concise.

9. When listing skills or technologies, list them
   directly.

10. Do not mention FAISS, embeddings, vector databases,
    similarity scores or internal RAG processing unless
    the user specifically asks about the system.

<resume_context>

{context}

</resume_context>


USER QUESTION:

{question}


Now answer the user's question using ONLY
the resume context above.
"""


        # ====================================================
        # STEP 5 — GEMINI
        # ====================================================

        chat = client.chats.create(
            model="gemini-3.6-flash"
        )


        response = chat.send_message(
            message=prompt
        )


        answer = response.text.strip()


        # ====================================================
        # STEP 6 — RESPONSE
        # ====================================================

        return jsonify({

            "answer": answer,

            "sources": results

        })


    except Exception as e:

        print(
            "\nERROR:",
            str(e)
        )


        return jsonify({

            "error": str(e)

        }), 500

# ============================================================
# RESUME ANALYSIS
# ============================================================

@app.route("/analyze", methods=["GET"])
def analyze_resume():

    try:

        if not rag.chunks:

            return jsonify({
                "error": "Please upload a resume first."
            }), 400


        # Combine all resume chunks
        resume_text = "\n\n".join(
            chunk["text"]
            for chunk in rag.chunks
        )


        prompt = f"""
You are CareerRAG, an AI resume analysis system.

Analyze the resume below and return ONLY valid JSON.

Do not invent information.

Use exactly this structure:

{{
    "skills": [],
    "projects": [],
    "education": [],
    "certifications": [],
    "experience": []
}}

Rules:

- skills: technical skills and technologies
- projects: project names only
- education: degrees, institutions and CGPA/percentage if available
- certifications: certification names
- experience: jobs, internships or relevant roles
- If a category is not present, return an empty array.
- Extract information only from the resume.

RESUME:

{resume_text}
"""


        chat = client.chats.create(
            model="gemini-3.6-flash"
        )


        response = chat.send_message(
            message=prompt
        )


        raw_answer = response.text.strip()


        # Remove markdown JSON fences if Gemini adds them
        raw_answer = raw_answer.replace(
            "```json",
            ""
        ).replace(
            "```",
            ""
        ).strip()


        import json

        analysis = json.loads(
            raw_answer
        )


        return jsonify({

            "skills": analysis.get(
                "skills",
                []
            ),

            "projects": analysis.get(
                "projects",
                []
            ),

            "education": analysis.get(
                "education",
                []
            ),

            "certifications": analysis.get(
                "certifications",
                []
            ),

            "experience": analysis.get(
                "experience",
                []
            )

        })


    except Exception as e:

        print(
            "Analysis error:",
            str(e)
        )


        return jsonify({
            "error": str(e)
        }), 500
   # ============================================================
# CAREER MATCH
# ============================================================

@app.route("/career-match", methods=["POST"])
def career_match():

    data = request.get_json()

    if not data or "role" not in data:

        return jsonify({
            "error": "Target role is required"
        }), 400

    role = data["role"].strip()

    if not role:

        return jsonify({
            "error": "Target role cannot be empty"
        }), 400

    try:

        if not rag.chunks:

            return jsonify({
                "error": "Please upload a resume first."
            }), 400

        # ----------------------------------------------------
        # Retrieve resume information relevant to the role
        # ----------------------------------------------------

        results = rag.search(
            role,
            top_k=5
        )

        context = "\n\n".join(
            result["text"]
            for result in results
        )

        # ----------------------------------------------------
        # Prompt Engineering
        # ----------------------------------------------------

        prompt = f"""
You are CareerRAG, an AI career advisor.

Compare the candidate's resume against this
target career role:

TARGET ROLE:
{role}

Use ONLY the resume information provided below.

Return ONLY valid JSON using this structure:

{{
    "match_score": 0,
    "matching_skills": [],
    "missing_skills": [],
    "strengths": [],
    "recommendations": []
}}

Rules:

1. match_score must be an integer from 0 to 100.

2. matching_skills should contain skills that are
   present in the resume and relevant to the target role.

3. missing_skills should contain important skills for
   the target role that are NOT clearly demonstrated
   in the resume.

4. strengths should contain specific resume-based
   strengths relevant to the role.

5. recommendations should contain practical suggestions
   for improving the candidate's suitability.

6. Do not invent experience.

7. Do not claim the candidate has a skill unless it
   appears in the resume.

8. Keep the response concise and professional.

RESUME CONTEXT:

{context}
"""

        chat = client.chats.create(
            model="gemini-3.6-flash"
        )

        response = chat.send_message(
            message=prompt
        )

        raw_answer = response.text.strip()

        raw_answer = raw_answer.replace(
            "```json",
            ""
        ).replace(
            "```",
            ""
        ).strip()

        import json

        result = json.loads(
            raw_answer
        )

        return jsonify({

            "role": role,

            "match_score":
                result.get(
                    "match_score",
                    0
                ),

            "matching_skills":
                result.get(
                    "matching_skills",
                    []
                ),

            "missing_skills":
                result.get(
                    "missing_skills",
                    []
                ),

            "strengths":
                result.get(
                    "strengths",
                    []
                ),

            "recommendations":
                result.get(
                    "recommendations",
                    []
                )

        })

    except Exception as e:

        print(
            "Career match error:",
            str(e)
        )

        return jsonify({
            "error": str(e)
        }), 500 
# ============================================================
# START SERVER
# ============================================================

if __name__ == "__main__":

    app.run(
        debug=True,
        port=5000
    )
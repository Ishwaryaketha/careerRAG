const API_URL = "http://127.0.0.1:5000";


export async function uploadResume(file) {

    const formData = new FormData();

    formData.append("file", file);

    const response = await fetch(
        `${API_URL}/upload`,
        {
            method: "POST",
            body: formData
        }
    );

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.error || "Upload failed");
    }

    return data;
}


export async function askQuestion(question) {

    const response = await fetch(
        `${API_URL}/ask`,
        {
            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                question: question
            })
        }
    );

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.error || "Question failed");
    }

    return data;
}
export async function analyzeResume() {

    const response = await fetch(
        `${API_URL}/analyze`,
        {
            method: "GET"
        }
    );

    const data = await response.json();

    if (!response.ok) {
        throw new Error(
            data.error || "Resume analysis failed"
        );
    }

    return data;
}
export async function careerMatch(role) {

    const response = await fetch(
        `${API_URL}/career-match`,
        {
            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                role: role
            })
        }
    );

    const data = await response.json();

    if (!response.ok) {
        throw new Error(
            data.error || "Career match failed"
        );
    }

    return data;
}
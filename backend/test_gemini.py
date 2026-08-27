import os
from dotenv import load_dotenv
from google import genai

load_dotenv()

api_key = os.getenv("GEMINI_API_KEY")

print("API key loaded:", bool(api_key))

client = genai.Client(
    api_key=api_key
)

chat = client.chats.create(
    model="gemini-3.6-flash"
)

response = chat.send_message(
    message="Say hello in one short sentence."
)

print("Gemini response:")
print(response.text)
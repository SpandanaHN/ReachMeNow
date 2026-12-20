import requests

payload = {
    "user_id": "aayush_001",
    "message": "Are you intrested in working on a AI linkedin post generator?"
}

response = requests.post(
    "http://127.0.0.1:8000/chat",
    json=payload
)

print(response.json())
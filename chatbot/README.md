# Persona Chatbot Backend

This is the AI chatbot service that powers the profile page chat functionality. It uses NVIDIA's API for embeddings and Groq for chat completions to create personalized AI personas based on user profile data.

## Features

- **NVIDIA Embeddings API** - High-quality text embeddings for vector search (`nv-embedqa-e5-v5`)
- **Groq Chat API** - LLM-powered responses using Llama 3.3 70B
- **pgvector Storage** - PostgreSQL vector storage for efficient similarity search
- **Personality Ingestion** - Automatically chunks and stores user profile data
- **Conversation History** - Maintains chat history per visitor

## Setup

### 1. Install Dependencies

```bash
cd chatbot
pip install -r requirements.txt
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env` and fill in your credentials:

```bash
cp .env.example .env
```

Required variables:
- `NVIDIA_API_KEY` - Get from https://build.nvidia.com/
- `DATABASE_URL` - Supabase PostgreSQL connection string
- `SUPABASE_URL` - Your Supabase project URL
- `SUPABASE_KEY` - Your Supabase service role key

### 3. Run the Server

```bash
uvicorn app:app --reload --port 8000
```

## API Endpoints

### Health Check
```
GET /
```

### Ingest Profile (Called after onboarding)
```
POST /ingest-profile
Content-Type: application/json

{
  "user_id": "uuid",
  "profile_data": {
    "display_name": "John Doe",
    "role": "Consultant",
    "bio": "I help startups...",
    "skills": ["Strategy", "Growth"],
    "work_items": [...],
    "portfolio_items": [...],
    "booking_slots": [...],
    "social_links": {...}
  }
}
```

### Chat with Persona
```
POST /chat
Content-Type: application/json

{
  "user_id": "uuid",
  "visitor_id": "visitor_uuid",
  "message": "Tell me about your work"
}
```

### Check Profile Status
```
GET /profile-status/{user_id}
```

### Clear Persona Data
```
DELETE /clear-persona/{user_id}
```

## How It Works

1. **Onboarding Completion** - When a user completes Step 5, the frontend calls `/ingest-profile` with their complete profile data

2. **Data Chunking** - The backend chunks profile data into searchable documents:
   - Basic info (name, role, bio)
   - Skills
   - Work items (each project is a chunk)
   - Portfolio items
   - Social links
   - Booking availability

3. **Vector Storage** - Each chunk is embedded using NVIDIA's embeddings API and stored in pgvector with metadata including `user_id`

4. **Chat Response** - When a visitor sends a message:
   - Similar chunks are retrieved using vector search (filtered by user_id)
   - A personality-aware prompt is constructed
   - NVIDIA's chat API generates a response in the user's persona
   - Response is streamed back to the frontend

## Architecture

```
Frontend (ProfilePage.jsx)
    |
    |-- POST /chat -->
    |
Chatbot Backend (FastAPI)
    |
    |-- Vector Search --> pgvector (Supabase PostgreSQL)
    |-- Embeddings --> NVIDIA API
    |-- Chat --> NVIDIA API
```

## Frontend Integration

The frontend ProfilePage automatically:
1. Generates a unique `visitor_id` stored in localStorage
2. Calls the chatbot API at `VITE_CHATBOT_API_URL`
3. Shows loading indicators while waiting for responses
4. Displays booking slots from the user's profile

## Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `NVIDIA_API_KEY` | NVIDIA Build API key | Yes |
| `DATABASE_URL` | PostgreSQL connection string | Yes |
| `SUPABASE_URL` | Supabase project URL | Yes |
| `SUPABASE_KEY` | Supabase service role key | Yes |

## Development

To test the chatbot locally:

1. Start the backend: `uvicorn app:app --reload --port 8000`
2. Ensure frontend `.env` has `VITE_CHATBOT_API_URL=http://localhost:8000`
3. Complete onboarding flow or call `/ingest-profile` directly
4. Visit a profile page and test the chat

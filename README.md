# AI-First HCP CRM — Log Interaction Screen

This project is a Customer Relationship Management (CRM)Healthcare Professional (HCP) module focusing on the **Log Interaction Screen**. It provides pharmaceutical field representatives with a dual interface: a structured form or a conversational AI chat.

## Tech Stack
*   **Frontend**: React (Vite) with Redux Toolkit for clean state management, styled with vanilla CSS (Google Inter font, premium dark-slate glassmorphic theme).
*   **Backend**: Python with FastAPI.
*   **AI Agent Framework**: LangGraph.
*   **LLMs**: Groq (`gemma2-9b-it` or `llama-3.3-70b-versatile`).
*   **Database**: SQLite (SQLAlchemy) mapped dynamically for zero-configuration, fully swappable with MySQL/PostgreSQL.

---

## Key Features

1.  **Dual Input Methods**:
    *   **Structured Form**: Traditional input fields, sentiment radios, date/time pickers, dynamic additions for materials shared (with tag-style removal), and samples distributed (with quantity validation).
    *   **AI Assistant Chat (LangGraph)**: Conversational log entry where representatives describe interactions in natural language, and the agent invokes tools to extract fields and update the UI in real-time.
2.  **Mock Voice Note Summarization**:
    *   Allows entering simulated recording transcripts.
    *   Incorporates a **HIPAA Consent Toggle** before enabling AI analysis.
    *   Extracts sentiment, topics, and actions into form fields automatically.
3.  **LangGraph Tool Execution Tracking**:
    *   An interactive console panel logs every step of the graph execution (e.g. `Executing tool search_hcp_tool with args...`), providing visible verification of the agent workflow.
4.  **AI Suggested Follow-ups**:
    *   Generates contextual suggestions (e.g., *Schedule meeting*, *Send PDF brochure*, *Invite to advisory board*) based on discussions.
    *   "Apply" buttons let users instantly append suggestions to the actions text box.
5.  **Edit / Load History**:
    *   Renders logged interactions from the SQLite DB.
    *   "Edit / Load" loads past interactions back into the form slice, switching the portal into edit mode.

---

## LangGraph Agent & Tools

The AI assistant utilizes a `StateGraph` which manages conversational history, current form drafts, selected HCP IDs, and tool execution traces. It implements **5 custom sales-related tools**:

1.  **`search_hcp_tool`**: Searches the database for matching HCPs (by name/specialty/org) and binds the `hcp_id` to the form state.
2.  **`log_interaction_tool`**: Packages parsed fields, adds dynamic follow-up suggestions, and writes a new interaction to the database.
3.  **`edit_interaction_tool`**: Updates field attributes on an existing interaction matching a specific ID.
4.  **`schedule_follow_up_tool`**: Schedules meetings/actions and populates the CRM scheduler.
5.  **`send_materials_tool`**: Logs educational brochures shared and sends simulated PDFs.

### 💡 API Key Fallback Mode
If no `GROQ_API_KEY` environment variable is detected, the agent **seamlessly switches to a rule-based mock LLM parser**. It generates identical LangGraph tool calls and state updates, ensuring the application remains **fully interactive and verifiable** without requiring active Groq API credits.

---

## Getting Started

### Prerequisites
*   Node.js (v18+)
*   Python (v3.12+)

### Run Automatically (Windows)
Double-click `run.bat` in the project root directory. This script will launch:
1.  The FastAPI backend at `http://localhost:8000`
2.  The React Vite development server at `http://localhost:5173`

### Run Manually

#### 1. Setup Backend
```bash
cd backend
# Create virtual environment (if not already done)
python -m venv venv
# Activate virtual environment
venv\Scripts\activate
# Install requirements
pip install -r requirements.txt
# (Optional) Set your Groq API key in .env file
# echo GROQ_API_KEY=your_key_here > .env
# Run verification test script
python verify_backend.py
# Start FastAPI
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

#### 2. Setup Frontend
```bash
cd frontend
# Install dependencies
npm install
# Run dev server
npm run dev -- --host 127.0.0.1 --port 5173
```

Open `http://localhost:5173` in your browser.

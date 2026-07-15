import os
import re
from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from typing import List, Optional, Dict, Any

from app.database import SessionLocal, init_db
import app.crud as crud
import app.schemas as schemas
from app.agent import run_agent_conversation

# Initialize FastAPI app
app = FastAPI(title="AI-First CRM HCP Module - API", version="1.0.0")

# Setup CORS for React Frontend (standard Vite port is 5173)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Dependency to get DB session
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

# Startup event: Initialize database and seed mock data
@app.on_event("startup")
def startup_event():
    init_db()

# --- HCP Endpoints ---

@app.get("/api/hcps", response_model=List[schemas.HCPOut])
def get_hcps(search: Optional[str] = None, db: Session = Depends(get_db)):
    return crud.get_hcps(db, search=search)

@app.post("/api/hcps", response_model=schemas.HCPOut)
def create_hcp(hcp: schemas.HCPCreate, db: Session = Depends(get_db)):
    return crud.create_hcp(db, hcp)

# --- Interaction Endpoints ---

@app.get("/api/interactions", response_model=List[schemas.InteractionOut])
def get_interactions(db: Session = Depends(get_db)):
    # Output list is mapped inside crud.py -> format_interaction
    interactions = crud.get_interactions(db)
    return interactions

@app.post("/api/interactions", response_model=schemas.InteractionOut)
def log_interaction(interaction: schemas.InteractionCreate, db: Session = Depends(get_db)):
    return crud.create_interaction(db, interaction)

@app.put("/api/interactions/{id}", response_model=schemas.InteractionOut)
def edit_interaction(id: int, interaction: schemas.InteractionUpdate, db: Session = Depends(get_db)):
    updated = crud.update_interaction(db, id, interaction)
    if not updated:
        raise HTTPException(status_code=404, detail=f"Interaction {id} not found.")
    return updated

# --- Suggestions Endpoints ---

@app.put("/api/suggestions/{id}", response_model=schemas.SuggestedFollowUpOut)
def update_suggestion_status(id: int, payload: Dict[str, str], db: Session = Depends(get_db)):
    status_val = payload.get("status", "Pending")
    updated = crud.update_suggested_follow_up_status(db, id, status_val)
    if not updated:
        raise HTTPException(status_code=404, detail=f"Suggested follow-up {id} not found.")
    return updated

# --- AI Chat / Agent Endpoint ---

@app.post("/api/chat")
def chat_with_agent(payload: schemas.ChatRequest):
    # Format messages list of pydantic models into dictionaries
    dict_messages = [
        {"role": m.role, "content": m.content}
        for m in payload.messages
    ]
    
    # Run the compiled LangGraph agent
    result = run_agent_conversation(
        chat_messages=dict_messages,
        current_draft=payload.current_draft,
        hcp_id=payload.hcp_context_id
    )
    
    return result

# --- Voice Note Summarize Endpoint ---

@app.post("/api/voice-summarize", response_model=schemas.VoiceSummarizeResponse)
def summarize_voice_note(payload: schemas.VoiceSummarizeRequest):
    if not payload.consent_granted:
        return schemas.VoiceSummarizeResponse(
            success=False,
            error="Summarization requires user consent for voice note processing."
        )
        
    transcript = payload.voice_note_text
    
    # Simple NLP rules to simulate LLM summarization of a voice transcript
    # In a production app, this would call Groq / LLM to extract fields
    
    # 1. Look for HCP name
    hcp_id = 1 # default Dr. Sharma
    if "smith" in transcript.lower():
        hcp_id = 2
    elif "davis" in transcript.lower():
        hcp_id = 3
    elif "kumar" in transcript.lower():
        hcp_id = 4
    elif "foster" in transcript.lower():
        hcp_id = 5
        
    # 2. Inferred sentiment
    sentiment = "Neutral"
    if any(k in transcript.lower() for k in ["positive", "excited", "happy", "interested", "great", "glad"]):
        sentiment = "Positive"
    elif any(k in transcript.lower() for k in ["negative", "unhappy", "not interested", "complained", "rejected"]):
        sentiment = "Negative"
        
    # 3. Type
    int_type = "Meeting"
    if "call" in transcript.lower() or "phone" in transcript.lower():
        int_type = "Call"
    elif "email" in transcript.lower():
        int_type = "Email"
        
    # 4. Extract topics
    topics = "General product overview"
    if "oncoboost" in transcript.lower():
        topics = "OncoBoost clinical trial details and Phase III results"
    elif "efficacy" in transcript.lower() or "benefits" in transcript.lower():
        topics = "Product efficacy and benefits discussion"
        
    # 5. Extract outcomes
    outcomes = "Reviewed product brochures. Discussion was collaborative."
    if "agreed" in transcript.lower() or "schedule" in transcript.lower():
        outcomes = "Agreed to follow up and schedule another discussion."
        
    # 6. Extract follow-ups
    follow_up = "Send follow-up materials"
    if "week" in transcript.lower() or "month" in transcript.lower():
        follow_up = "Schedule a follow-up conversation"
        
    # Compose voice note summary
    summary = f"Voice note transcript summarized:\n- Discussed topics including: {topics}.\n- Inferred Sentiment: {sentiment}.\n- Action item: {follow_up}."

    extracted_fields = {
        "hcp_id": hcp_id,
        "interaction_type": int_type,
        "topics_discussed": topics,
        "sentiment": sentiment,
        "outcomes": outcomes,
        "follow_up_actions": follow_up
    }
    
    # Add materials if mentioned
    if "pdf" in transcript.lower() or "study" in transcript.lower():
        extracted_fields["materials_shared"] = ["OncoBoost Phase III PDF"]
    elif "brochure" in transcript.lower():
        extracted_fields["materials_shared"] = ["Product brochure"]
        
    return schemas.VoiceSummarizeResponse(
        success=True,
        summary=summary,
        extracted_fields=extracted_fields
    )

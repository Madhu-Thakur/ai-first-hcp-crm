from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
from datetime import datetime

# Suggested Follow Up
class SuggestedFollowUpBase(BaseModel):
    suggestion_text: str
    status: str = "Pending"

class SuggestedFollowUpCreate(SuggestedFollowUpBase):
    pass

class SuggestedFollowUpOut(SuggestedFollowUpBase):
    id: int
    interaction_id: Optional[int] = None

    class Config:
        from_attributes = True

# HCP Schemas
class HCPBase(BaseModel):
    name: str
    specialty: str
    email: Optional[str] = None
    phone: Optional[str] = None
    clinic_address: Optional[str] = None
    organization: Optional[str] = None

class HCPCreate(HCPBase):
    pass

class HCPOut(HCPBase):
    id: int

    class Config:
        from_attributes = True

# Interaction Schemas
class InteractionBase(BaseModel):
    hcp_id: int
    interaction_type: str
    date: str
    time: str
    attendees: Optional[str] = None
    topics_discussed: Optional[str] = None
    sentiment: Optional[str] = None
    outcomes: Optional[str] = None
    follow_up_actions: Optional[str] = None
    materials_shared: Optional[List[str]] = Field(default_factory=list)
    samples_distributed: Optional[List[Dict[str, Any]]] = Field(default_factory=list)
    voice_note_summary: Optional[str] = None

class InteractionCreate(InteractionBase):
    pass

class InteractionUpdate(BaseModel):
    hcp_id: Optional[int] = None
    interaction_type: Optional[str] = None
    date: Optional[str] = None
    time: Optional[str] = None
    attendees: Optional[str] = None
    topics_discussed: Optional[str] = None
    sentiment: Optional[str] = None
    outcomes: Optional[str] = None
    follow_up_actions: Optional[str] = None
    materials_shared: Optional[List[str]] = None
    samples_distributed: Optional[List[Dict[str, Any]]] = None
    voice_note_summary: Optional[str] = None

class InteractionOut(InteractionBase):
    id: int
    created_at: datetime
    suggested_follow_ups: List[SuggestedFollowUpOut] = []

    class Config:
        from_attributes = True

# Chat & AI Assistant
class ChatMessage(BaseModel):
    role: str  # user, assistant, system
    content: str
    timestamp: Optional[str] = None

class ChatRequest(BaseModel):
    messages: List[ChatMessage]
    current_draft: Optional[Dict[str, Any]] = None  # Current fields filled in the form
    hcp_context_id: Optional[int] = None

class ChatResponse(BaseModel):
    messages: List[ChatMessage]
    updated_draft: Dict[str, Any]
    tool_calls: Optional[List[Dict[str, Any]]] = Field(default_factory=list)

# Voice Note Simulation
class VoiceSummarizeRequest(BaseModel):
    voice_note_text: str  # Simulated transcript of the voice note
    consent_granted: bool

class VoiceSummarizeResponse(BaseModel):
    success: bool
    summary: Optional[str] = None
    extracted_fields: Optional[Dict[str, Any]] = None
    error: Optional[str] = None

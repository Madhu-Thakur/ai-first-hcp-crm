import json
from sqlalchemy.orm import Session
from sqlalchemy import or_
from app.database import HCP, Interaction, SuggestedFollowUp
from app.schemas import HCPCreate, InteractionCreate, InteractionUpdate

# HCP CRUD
def get_hcp(db: Session, hcp_id: int):
    return db.query(HCP).filter(HCP.id == hcp_id).first()

def get_hcps(db: Session, search: str = None):
    query = db.query(HCP)
    if search:
        query = query.filter(
            or_(
                HCP.name.ilike(f"%{search}%"),
                HCP.specialty.ilike(f"%{search}%"),
                HCP.organization.ilike(f"%{search}%")
            )
        )
    return query.all()

def create_hcp(db: Session, hcp: HCPCreate):
    db_hcp = HCP(**hcp.model_dump())
    db.add(db_hcp)
    db.commit()
    db.refresh(db_hcp)
    return db_hcp

# Helper to format DB interaction to Schema output
def format_interaction(db_interaction: Interaction) -> dict:
    if not db_interaction:
        return None
    
    try:
        materials = json.loads(db_interaction.materials_shared) if db_interaction.materials_shared else []
    except Exception:
        materials = []
        
    try:
        samples = json.loads(db_interaction.samples_distributed) if db_interaction.samples_distributed else []
    except Exception:
        samples = []

    return {
        "id": db_interaction.id,
        "hcp_id": db_interaction.hcp_id,
        "interaction_type": db_interaction.interaction_type,
        "date": db_interaction.date,
        "time": db_interaction.time,
        "attendees": db_interaction.attendees,
        "topics_discussed": db_interaction.topics_discussed,
        "sentiment": db_interaction.sentiment,
        "outcomes": db_interaction.outcomes,
        "follow_up_actions": db_interaction.follow_up_actions,
        "materials_shared": materials,
        "samples_distributed": samples,
        "voice_note_summary": db_interaction.voice_note_summary,
        "created_at": db_interaction.created_at,
        "suggested_follow_ups": [
            {"id": s.id, "interaction_id": s.interaction_id, "suggestion_text": s.suggestion_text, "status": s.status}
            for s in db_interaction.suggested_follow_ups
        ]
    }

# Interaction CRUD
def get_interaction(db: Session, interaction_id: int):
    db_interaction = db.query(Interaction).filter(Interaction.id == interaction_id).first()
    return format_interaction(db_interaction)

def get_interactions(db: Session):
    interactions = db.query(Interaction).order_by(Interaction.created_at.desc()).all()
    return [format_interaction(i) for i in interactions]

def create_interaction(db: Session, interaction: InteractionCreate):
    # Serialize list/dict fields to JSON strings
    m_shared = json.dumps(interaction.materials_shared) if interaction.materials_shared is not None else "[]"
    s_dist = json.dumps(interaction.samples_distributed) if interaction.samples_distributed is not None else "[]"

    db_interaction = Interaction(
        hcp_id=interaction.hcp_id,
        interaction_type=interaction.interaction_type,
        date=interaction.date,
        time=interaction.time,
        attendees=interaction.attendees,
        topics_discussed=interaction.topics_discussed,
        sentiment=interaction.sentiment,
        outcomes=interaction.outcomes,
        follow_up_actions=interaction.follow_up_actions,
        materials_shared=m_shared,
        samples_distributed=s_dist,
        voice_note_summary=interaction.voice_note_summary
    )
    db.add(db_interaction)
    db.commit()
    db.refresh(db_interaction)

    # Automatically generate some suggested follow-ups based on the topics and follow-up actions text
    # These will be seeded dynamically
    suggestions = []
    actions_text = (interaction.follow_up_actions or "").lower()
    topics_text = (interaction.topics_discussed or "").lower()

    # Heuristics for suggestions
    if "schedule" in actions_text or "meet" in actions_text or "call" in actions_text:
        suggestions.append("Schedule follow-up meeting in 2 weeks")
    if "send" in actions_text or "material" in actions_text or "brochure" in actions_text or "pdf" in actions_text:
        # Check if OncoBoost is discussed
        if "oncoboost" in topics_text:
            suggestions.append("Send OncoBoost Phase III PDF")
        else:
            suggestions.append("Send product brochure and clinical efficacy data")
    if "advisory" in actions_text or "board" in actions_text or "invite" in actions_text:
        hcp = get_hcp(db, interaction.hcp_id)
        hcp_name = hcp.name if hcp else "HCP"
        suggestions.append(f"Add {hcp_name} to advisory board invite list")
    
    # Default fallback suggestion if none generated
    if not suggestions:
        suggestions.append("Schedule a follow-up call next month")
        suggestions.append("Share latest clinical trials overview")

    for suggestion_text in suggestions:
        db_sug = SuggestedFollowUp(
            interaction_id=db_interaction.id,
            suggestion_text=suggestion_text,
            status="Pending"
        )
        db.add(db_sug)
    
    db.commit()
    db.refresh(db_interaction)
    return format_interaction(db_interaction)

def update_interaction(db: Session, interaction_id: int, interaction: InteractionUpdate):
    db_interaction = db.query(Interaction).filter(Interaction.id == interaction_id).first()
    if not db_interaction:
        return None
    
    update_data = interaction.model_dump(exclude_unset=True)
    
    for key, value in update_data.items():
        if key == "materials_shared":
            db_interaction.materials_shared = json.dumps(value)
        elif key == "samples_distributed":
            db_interaction.samples_distributed = json.dumps(value)
        else:
            setattr(db_interaction, key, value)
            
    db.commit()
    db.refresh(db_interaction)
    return format_interaction(db_interaction)

# Suggested Follow Ups CRUD
def get_suggested_follow_ups(db: Session, interaction_id: int = None):
    query = db.query(SuggestedFollowUp)
    if interaction_id:
        query = query.filter(SuggestedFollowUp.interaction_id == interaction_id)
    return query.all()

def update_suggested_follow_up_status(db: Session, suggestion_id: int, status: str):
    db_sug = db.query(SuggestedFollowUp).filter(SuggestedFollowUp.id == suggestion_id).first()
    if db_sug:
        db_sug.status = status
        db.commit()
        db.refresh(db_sug)
    return db_sug

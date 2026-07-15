from sqlalchemy import create_engine, Column, Integer, String, Text, ForeignKey, DateTime
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker, relationship
from datetime import datetime
from app.config import DATABASE_URL

Base = declarative_base()
engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False} if "sqlite" in DATABASE_URL else {})
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

class HCP(Base):
    __tablename__ = "hcps"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False, index=True)
    specialty = Column(String(100), nullable=False)
    email = Column(String(100), nullable=True)
    phone = Column(String(50), nullable=True)
    clinic_address = Column(String(255), nullable=True)
    organization = Column(String(100), nullable=True)

    interactions = relationship("Interaction", back_populates="hcp")

class Interaction(Base):
    __tablename__ = "interactions"

    id = Column(Integer, primary_key=True, index=True)
    hcp_id = Column(Integer, ForeignKey("hcps.id"), nullable=False)
    interaction_type = Column(String(50), nullable=False)  # Meeting, Call, Email, Webcast, Advisory Board
    date = Column(String(20), nullable=False)  # YYYY-MM-DD
    time = Column(String(20), nullable=False)  # HH:MM
    attendees = Column(String(255), nullable=True)  # Comma-separated names
    topics_discussed = Column(Text, nullable=True)
    sentiment = Column(String(20), nullable=True)  # Positive, Neutral, Negative
    outcomes = Column(Text, nullable=True)
    follow_up_actions = Column(Text, nullable=True)
    materials_shared = Column(Text, nullable=True)  # JSON String of Shared Materials
    samples_distributed = Column(Text, nullable=True)  # JSON String of Samples Distributed
    voice_note_summary = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    hcp = relationship("HCP", back_populates="interactions")
    suggested_follow_ups = relationship("SuggestedFollowUp", back_populates="interaction", cascade="all, delete-orphan")

class SuggestedFollowUp(Base):
    __tablename__ = "suggested_follow_ups"

    id = Column(Integer, primary_key=True, index=True)
    interaction_id = Column(Integer, ForeignKey("interactions.id"), nullable=True)
    suggestion_text = Column(String(255), nullable=False)
    status = Column(String(20), default="Pending")  # Pending, Applied, Dismissed

    interaction = relationship("Interaction", back_populates="suggested_follow_ups")

def init_db():
    Base.metadata.create_all(bind=engine)
    
    # Seed data
    db = SessionLocal()
    try:
        if db.query(HCP).count() == 0:
            mock_hcps = [
                HCP(
                    name="Dr. Anil Sharma",
                    specialty="Oncology",
                    email="anil.sharma@metro-oncology.com",
                    phone="+1-555-0199",
                    clinic_address="Room 402, Metro Cancer Institute, New Delhi",
                    organization="Metro Cancer Institute"
                ),
                HCP(
                    name="Dr. Sarah Smith",
                    specialty="Cardiology",
                    email="sarah.smith@heartcare.org",
                    phone="+1-555-0210",
                    clinic_address="Suite 10, Heart Care Association, New York",
                    organization="Heart Care Association"
                ),
                HCP(
                    name="Dr. Emily Davis",
                    specialty="Endocrinology",
                    email="emily.davis@citydiabetes.com",
                    phone="+1-555-0322",
                    clinic_address="1st Floor, City Diabetes Center, Boston",
                    organization="City Diabetes Center"
                ),
                HCP(
                    name="Dr. Rajesh Kumar",
                    specialty="Neurology",
                    email="rajesh.kumar@neurology-spine.in",
                    phone="+91-9876543210",
                    clinic_address="Brain & Spine Clinic, Sector 15, Gurgaon",
                    organization="Brain & Spine Hospital"
                ),
                HCP(
                    name="Dr. Jane Foster",
                    specialty="Pediatrics",
                    email="jane.foster@childrens-pediatrics.org",
                    phone="+1-555-0455",
                    clinic_address="Children's General Hospital, San Francisco",
                    organization="Children's General Hospital"
                )
            ]
            db.add_all(mock_hcps)
            db.commit()
            print("Database seeded with mock HCPs successfully.")
    except Exception as e:
        print(f"Error seeding database: {e}")
        db.rollback()
    finally:
        db.close()

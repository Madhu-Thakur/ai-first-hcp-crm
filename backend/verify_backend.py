import os
import sys

# Add app directory to path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from app.database import init_db, SessionLocal, HCP, Interaction
from app.agent import run_agent_conversation
import app.crud as crud

def test_backend():
    print("--- 1. Initializing Database ---")
    init_db()
    
    db = SessionLocal()
    try:
        hcps = db.query(HCP).all()
        print(f"HCPs count: {len(hcps)}")
        for h in hcps:
            print(f"  - {h.name} ({h.specialty})")
            
        print("\n--- 2. Testing LangGraph Agent (Conversational Search Tool) ---")
        # Simulate typing "find oncology" in the chat assistant
        user_msg = "search Oncology doctors"
        messages = [{"role": "user", "content": user_msg}]
        draft = {}
        
        result = run_agent_conversation(chat_messages=messages, current_draft=draft)
        
        print("Agent output messages:")
        for m in result["messages"]:
            print(f"  [{m['role'].upper()}]: {m['content']}")
            if m.get("tool_calls"):
                print(f"  Tool Calls: {m['tool_calls']}")
                
        print(f"\nUpdated form draft after search: {result['updated_draft']}")
        
        print("\n--- 3. Testing LangGraph Agent (Interaction Logging Tool) ---")
        # Simulate typing "Met with Dr. Sarah Smith, discussed Cardiology efficacy, positive sentiment, shared brochure"
        user_msg_log = "I met with Dr. Sarah Smith today. We discussed Cardiology efficacy. Sentiment was Positive and I shared the brochure. I will send the efficacy PDF tomorrow."
        messages.append({"role": "assistant", "content": "I can help you search or log."})
        messages.append({"role": "user", "content": user_msg_log})
        
        # Pass hcp_id to help the mock LLM context (Dr. Sarah Smith has ID 2)
        result_log = run_agent_conversation(
            chat_messages=messages, 
            current_draft=result["updated_draft"], 
            hcp_id=2
        )
        
        print("Agent output messages:")
        for m in result_log["messages"][-2:]:
            print(f"  [{m['role'].upper()}]: {m['content']}")
            if m.get("tool_calls"):
                print(f"  Tool Calls: {m['tool_calls']}")
                
        print(f"\nUpdated form draft after logging: {result_log['updated_draft']}")
        
        # Verify db record
        print("\n--- 4. Verifying DB Record ---")
        interactions = db.query(Interaction).all()
        print(f"Total interactions in DB: {len(interactions)}")
        for idx, i in enumerate(interactions):
            hcp = crud.get_hcp(db, i.hcp_id)
            print(f"  Interaction {idx + 1}:")
            print(f"    Doctor: {hcp.name if hcp else 'Unknown'}")
            print(f"    Type: {i.interaction_type}")
            print(f"    Date: {i.date}")
            print(f"    Topics: {i.topics_discussed}")
            print(f"    Sentiment: {i.sentiment}")
            print(f"    Follow up: {i.follow_up_actions}")
            print(f"    Materials: {i.materials_shared}")
            
    finally:
        db.close()

if __name__ == "__main__":
    test_backend()

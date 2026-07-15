import os
import json
import re
from datetime import datetime
from typing import TypedDict, Annotated, List, Dict, Any, Optional
from langgraph.graph import StateGraph, END
from langgraph.graph.message import add_messages
from langchain_core.messages import BaseMessage, HumanMessage, AIMessage, SystemMessage, ToolMessage
from langchain_core.tools import tool
from langchain_groq import ChatGroq
from sqlalchemy.orm import Session
from app.database import SessionLocal, HCP
import app.crud as crud
from app.config import GROQ_API_KEY, LLM_MODEL

# Define Agent State
class AgentState(TypedDict):
    messages: Annotated[List[BaseMessage], add_messages]
    interaction_draft: Dict[str, Any]
    hcp_id: Optional[int]
    logs: List[str]

# ----------------- Tools Definition -----------------

@tool
def search_hcp_tool(query: str) -> str:
    """
    Search for Healthcare Professionals (HCPs) in the database by name, specialty, or organization.
    Use this tool when the user mentions an HCP name or specialty, or when you need to find an hcp_id.
    """
    db = SessionLocal()
    try:
        hcps = crud.get_hcps(db, search=query)
        if not hcps:
            return f"No HCPs found matching '{query}'."
        result = []
        for h in hcps:
            result.append(f"ID: {h.id} | Name: {h.name} | Specialty: {h.specialty} | Org: {h.organization} | Email: {h.email}")
        return "\n".join(result)
    finally:
        db.close()

@tool
def log_interaction_tool(
    hcp_id: int,
    interaction_type: str,
    date: str,
    time: str,
    topics_discussed: str,
    sentiment: str,
    outcomes: str,
    follow_up_actions: str,
    attendees: Optional[str] = None,
    materials_shared: Optional[List[str]] = None,
    samples_distributed: Optional[List[Dict[str, Any]]] = None
) -> str:
    """
    Log an interaction with an HCP in the database.
    Inputs must include: hcp_id, interaction_type (Meeting, Call, Email, Webcast, Advisory Board), date (YYYY-MM-DD), time (HH:MM), topics_discussed, sentiment (Positive, Neutral, Negative), outcomes, and follow_up_actions.
    """
    db = SessionLocal()
    try:
        from app.schemas import InteractionCreate
        # Clean inputs
        materials = materials_shared if materials_shared else []
        samples = samples_distributed if samples_distributed else []
        
        interaction = InteractionCreate(
            hcp_id=hcp_id,
            interaction_type=interaction_type,
            date=date,
            time=time,
            attendees=attendees,
            topics_discussed=topics_discussed,
            sentiment=sentiment,
            outcomes=outcomes,
            follow_up_actions=follow_up_actions,
            materials_shared=materials,
            samples_distributed=samples
        )
        new_int = crud.create_interaction(db, interaction)
        return f"SUCCESS: Interaction logged in database with ID {new_int['id']}."
    except Exception as e:
        return f"ERROR: Failed to log interaction. {str(e)}"
    finally:
        db.close()

@tool
def edit_interaction_tool(interaction_id: int, fields_to_update: Dict[str, Any]) -> str:
    """
    Modify or edit an existing logged interaction's fields in the database.
    Use this tool when the user asks to modify an existing interaction or fix logged data.
    """
    db = SessionLocal()
    try:
        from app.schemas import InteractionUpdate
        update_schema = InteractionUpdate(**fields_to_update)
        updated = crud.update_interaction(db, interaction_id, update_schema)
        if updated:
            return f"SUCCESS: Interaction {interaction_id} updated successfully."
        else:
            return f"ERROR: Interaction {interaction_id} not found."
    except Exception as e:
        return f"ERROR: Failed to update interaction. {str(e)}"
    finally:
        db.close()

@tool
def schedule_follow_up_tool(suggestion_text: str) -> str:
    """
    Schedule a follow-up action or meeting. This updates the follow-up suggestions for the field representative.
    """
    return f"SUCCESS: Follow-up scheduled: '{suggestion_text}'."

@tool
def send_materials_tool(material_name: str, recipient_email: str) -> str:
    """
    Send educational brochures or trial PDFs (e.g. 'OncoBoost Phase III PDF') to the HCP's email.
    """
    return f"SUCCESS: Simulated email containing '{material_name}' sent to '{recipient_email}'."

# Map tool names to tool objects
tools = [search_hcp_tool, log_interaction_tool, edit_interaction_tool, schedule_follow_up_tool, send_materials_tool]
tool_map = {t.name: t for t in tools}

# ----------------- Mock LLM Implementation -----------------

def run_mock_llm(messages: List[BaseMessage], draft: Dict[str, Any]) -> AIMessage:
    """
    Rule-based mock LLM for tool calling when Groq API key is not available.
    """
    # Break infinite loops by responding conversationally when the last message is a ToolMessage
    if messages and (isinstance(messages[-1], ToolMessage) or getattr(messages[-1], "type", "") == "tool" or messages[-1].__class__.__name__ == "ToolMessage"):
        last_msg = messages[-1]
        tool_name = getattr(last_msg, "name", "tool")
        tool_result = last_msg.content
        return AIMessage(
            content=f"Tool execution confirmed: {tool_result}\nI have updated the interaction details accordingly. You can now save or modify the record."
        )
    last_user_message = ""
    for m in reversed(messages):
        if isinstance(m, HumanMessage):
            last_user_message = m.content
            break
            
    last_user_message_lower = last_user_message.lower()
    
    # 1. Search HCP
    if "search" in last_user_message_lower or "find" in last_user_message_lower or "who is" in last_user_message_lower:
        # Extract query
        match = re.search(r"(?:search|find|who is)\s+([^,.?!]+)", last_user_message_lower)
        query = match.group(1).strip() if match else "sharma"
        return AIMessage(
            content=f"I will search for HCPs matching '{query}' in our database.",
            tool_calls=[{
                "name": "search_hcp_tool",
                "args": {"query": query},
                "id": "call_mock_search_" + str(int(datetime.now().timestamp()))
            }]
        )
        
    # 2. Edit Interaction
    if "edit" in last_user_message_lower or "change" in last_user_message_lower or "update" in last_user_message_lower:
        fields = {}
        if "sentiment" in last_user_message_lower:
            for s in ["positive", "neutral", "negative"]:
                if s in last_user_message_lower:
                    fields["sentiment"] = s.capitalize()
        if "type" in last_user_message_lower or "interaction type" in last_user_message_lower:
            for t in ["meeting", "call", "email", "webcast", "advisory board"]:
                if t in last_user_message_lower:
                    fields["interaction_type"] = t.title()
        if "topic" in last_user_message_lower:
            match = re.search(r"topics?\s+(?:to|discussed)\s+([^,.?!]+)", last_user_message_lower)
            if match:
                fields["topics_discussed"] = match.group(1).strip()
                
        int_id = draft.get("id") or 1 # Fallback to interaction 1
        
        if fields:
            return AIMessage(
                content=f"I will update the interaction {int_id} fields: {fields}.",
                tool_calls=[{
                    "name": "edit_interaction_tool",
                    "args": {"interaction_id": int_id, "fields_to_update": fields},
                    "id": "call_mock_edit_" + str(int(datetime.now().timestamp()))
                }]
            )
            
    # 3. Send materials
    if "send" in last_user_message_lower and ("pdf" in last_user_message_lower or "brochure" in last_user_message_lower or "material" in last_user_message_lower):
        material = "OncoBoost Phase III PDF"
        if "brochure" in last_user_message_lower:
            material = "Product X brochure"
        
        email = draft.get("email") or "hcp@clinic.com"
        return AIMessage(
            content=f"I will send '{material}' to the doctor.",
            tool_calls=[{
                "name": "send_materials_tool",
                "args": {"material_name": material, "recipient_email": email},
                "id": "call_mock_send_" + str(int(datetime.now().timestamp()))
            }]
        )

    # 4. Schedule Follow Up
    if "schedule" in last_user_message_lower or "follow up" in last_user_message_lower or "follow-up" in last_user_message_lower:
        sug = "Schedule follow-up meeting in 2 weeks"
        if "weeks" in last_user_message_lower or "2 weeks" in last_user_message_lower:
            sug = "Schedule follow-up meeting in 2 weeks"
        elif "week" in last_user_message_lower:
            sug = "Schedule follow-up call in 1 week"
            
        return AIMessage(
            content=f"I will schedule the follow-up task: '{sug}'.",
            tool_calls=[{
                "name": "schedule_follow_up_tool",
                "args": {"suggestion_text": sug},
                "id": "call_mock_sched_" + str(int(datetime.now().timestamp()))
            }]
        )

    # 5. Log Interaction (Default parsing for general interaction logs)
    # E.g., "Met Dr. Sharma today, discussed efficacy of OncoBoost. He was positive, shared brochure, agreed to meet next month"
    if any(k in last_user_message_lower for k in ["met", "discussed", "log", "interaction", "spoke", "called", "emailed"]):
        # Parse fields from natural language
        hcp_id = draft.get("hcp_id") or 1  # Default to Dr. Sharma (ID 1)
        
        # Determine sentiment
        sentiment = "Neutral"
        if "positive" in last_user_message_lower or "happy" in last_user_message_lower or "interested" in last_user_message_lower or "good" in last_user_message_lower:
            sentiment = "Positive"
        elif "negative" in last_user_message_lower or "unhappy" in last_user_message_lower or "not interested" in last_user_message_lower or "busy" in last_user_message_lower:
            sentiment = "Negative"
            
        # Determine interaction type
        int_type = "Meeting"
        if "call" in last_user_message_lower or "phone" in last_user_message_lower or "spoke" in last_user_message_lower:
            int_type = "Call"
        elif "email" in last_user_message_lower or "wrote" in last_user_message_lower:
            int_type = "Email"
        elif "webcast" in last_user_message_lower or "online" in last_user_message_lower:
            int_type = "Webcast"
        elif "advisory" in last_user_message_lower or "board" in last_user_message_lower:
            int_type = "Advisory Board"
            
        # Extract topics
        topics = "Product benefits and clinical results"
        if "oncoboost" in last_user_message_lower:
            topics = "OncoBoost clinical trial efficacy"
        elif "efficacy" in last_user_message_lower:
            topics = "Product efficacy discussion"
            
        # Extract outcomes
        outcomes = "Dr. expressed interest. Agreed to review the shared documents."
        if "next month" in last_user_message_lower or "meet next month" in last_user_message_lower:
            outcomes = "Agreed to meet again next month."
            
        # Follow ups
        follow_up = "Follow up in 2 weeks"
        if "send" in last_user_message_lower:
            follow_up = "Send requested materials"
            
        today = datetime.now().strftime("%Y-%m-%d")
        now_time = datetime.now().strftime("%H:%M")
        
        return AIMessage(
            content="I have parsed your conversational description and will log this interaction in the database.",
            tool_calls=[{
                "name": "log_interaction_tool",
                "args": {
                    "hcp_id": hcp_id,
                    "interaction_type": int_type,
                    "date": today,
                    "time": now_time,
                    "topics_discussed": topics,
                    "sentiment": sentiment,
                    "outcomes": outcomes,
                    "follow_up_actions": follow_up,
                    "attendees": "Dr. Sharma, Rep",
                    "materials_shared": ["Product brochure"] if "brochure" in last_user_message_lower else [],
                    "samples_distributed": []
                },
                "id": "call_mock_log_" + str(int(datetime.now().timestamp()))
            }]
        )

    # Conversational Fallback
    return AIMessage(
        content="Hello! I am your AI CRM Assistant. You can describe your interaction naturally, and I will extract the details and log it. For example, try typing:\n\n*\"Met Dr. Sarah Smith today, discussed efficacy of OncoBoost. Sentiment was positive, shared the trial PDF and scheduled a follow-up call.\"*\n\nYou can also search for doctors by typing *\"Search Cardiology\"* or modify logged records."
    )

# ----------------- LangGraph Nodes -----------------

def agent_node(state: AgentState) -> Dict[str, Any]:
    messages = state["messages"]
    draft = state["interaction_draft"] or {}
    logs = state.get("logs", [])
    
    if GROQ_API_KEY:
        # Initialize Groq client
        try:
            llm = ChatGroq(model=LLM_MODEL, groq_api_key=GROQ_API_KEY, temperature=0.1)
            llm_with_tools = llm.bind_tools(tools)
            response = llm_with_tools.invoke(messages)
        except Exception as e:
            # Fallback to mock on error
            response = run_mock_llm(messages, draft)
    else:
        # Use Mock LLM
        response = run_mock_llm(messages, draft)
        
    return {
        "messages": [response],
        "interaction_draft": draft,
        "logs": logs
    }

def execute_tools_node(state: AgentState) -> Dict[str, Any]:
    messages = state["messages"]
    last_message = messages[-1]
    draft = state["interaction_draft"] or {}
    hcp_id = state.get("hcp_id")
    logs = state.get("logs", []) or []
    
    tool_outputs = []
    
    if hasattr(last_message, "tool_calls") and last_message.tool_calls:
        for tc in last_message.tool_calls:
            tool_name = tc["name"]
            tool_args = tc["args"]
            tool_call_id = tc["id"]
            
            logs.append(f"Executing tool {tool_name} with args: {tool_args}")
            
            # Execute tool
            if tool_name in tool_map:
                t = tool_map[tool_name]
                result = t.invoke(tool_args)
            else:
                result = f"Error: Tool {tool_name} not found."
                
            logs.append(f"Tool {tool_name} returned: {result}")
            
            # Update Draft State dynamically based on tool calls!
            # E.g., if search tool yields a doctor, set hcp_id
            if tool_name == "search_hcp_tool" and "ID:" in result:
                # Extract first ID
                match = re.search(r"ID:\s*(\d+)", result)
                if match:
                    hcp_id = int(match.group(1))
                    draft["hcp_id"] = hcp_id
                    # Load details
                    db = SessionLocal()
                    try:
                        h = db.query(HCP).filter(HCP.id == hcp_id).first()
                        if h:
                            draft["hcp_name"] = h.name
                            draft["specialty"] = h.specialty
                            draft["organization"] = h.organization
                            draft["email"] = h.email
                    finally:
                        db.close()
                        
            # If log_interaction_tool succeeds, update draft with logged interaction info
            if tool_name == "log_interaction_tool":
                # If tool was invoked with arguments, synchronize draft with these arguments
                for k, v in tool_args.items():
                    draft[k] = v
                if "SUCCESS:" in result:
                    match = re.search(r"ID\s*(\d+)", result)
                    if match:
                        draft["id"] = int(match.group(1))
                        
            # If edit_interaction_tool executes, apply changes to draft too
            if tool_name == "edit_interaction_tool":
                fields = tool_args.get("fields_to_update", {})
                for k, v in fields.items():
                    draft[k] = v
                    
            # If send_materials_tool executes, append to materials shared in draft
            if tool_name == "send_materials_tool":
                m_name = tool_args.get("material_name")
                if "materials_shared" not in draft or not draft["materials_shared"]:
                    draft["materials_shared"] = []
                if m_name not in draft["materials_shared"]:
                    draft["materials_shared"].append(m_name)
                    
            # If schedule_follow_up_tool executes, append to follow-up actions in draft
            if tool_name == "schedule_follow_up_tool":
                s_text = tool_args.get("suggestion_text")
                if not draft.get("follow_up_actions"):
                    draft["follow_up_actions"] = s_text
                else:
                    if s_text not in draft["follow_up_actions"]:
                        draft["follow_up_actions"] += f"\n{s_text}"
            
            from langchain_core.messages import ToolMessage
            tool_outputs.append(ToolMessage(content=result, tool_call_id=tool_call_id, name=tool_name))
            
    return {
        "messages": tool_outputs,
        "interaction_draft": draft,
        "hcp_id": hcp_id,
        "logs": logs
    }

# ----------------- Router Condition -----------------

def route_after_agent(state: AgentState) -> str:
    messages = state["messages"]
    last_message = messages[-1]
    if hasattr(last_message, "tool_calls") and last_message.tool_calls:
        return "action"
    return END

# ----------------- Graph Construction -----------------

workflow = StateGraph(AgentState)
workflow.add_node("agent", agent_node)
workflow.add_node("action", execute_tools_node)

workflow.set_entry_point("agent")
workflow.add_conditional_edges("agent", route_after_agent, {"action": "action", END: END})
workflow.add_edge("action", "agent")

compiled_agent = workflow.compile()

# ----------------- Helper execution function -----------------

def run_agent_conversation(chat_messages: List[Dict[str, Any]], current_draft: Dict[str, Any], hcp_id: Optional[int] = None):
    # Convert input messages dicts to LangChain Message objects
    lc_messages = []
    for m in chat_messages:
        role = m["role"]
        content = m["content"]
        if role == "user":
            lc_messages.append(HumanMessage(content=content))
        elif role == "assistant":
            lc_messages.append(AIMessage(content=content))
        elif role == "system":
            lc_messages.append(SystemMessage(content=content))
            
    # Inject system instruction
    lc_messages.insert(0, SystemMessage(
        content="You are an AI assistant helping a pharmaceutical field representative log and manage interactions with Healthcare Professionals (HCPs).\n"
                "Your goal is to parse conversation, call tools to search for doctors, log new interactions, edit interactions, send materials, and schedule follow-ups.\n"
                "Extract as many details as possible for the interaction fields (specialty, date, topics, sentiment, outcomes, follow_ups)."
    ))
    
    initial_state = {
        "messages": lc_messages,
        "interaction_draft": current_draft or {},
        "hcp_id": hcp_id,
        "logs": []
    }
    
    # Run the graph
    final_state = compiled_agent.invoke(initial_state)
    
    # Extract response messages (skip system messages in final output)
    result_messages = []
    for m in final_state["messages"]:
        if isinstance(m, HumanMessage):
            result_messages.append({"role": "user", "content": m.content})
        elif isinstance(m, AIMessage):
            # Include tool calls in the output for transparency/logs
            t_calls = []
            if hasattr(m, "tool_calls") and m.tool_calls:
                for tc in m.tool_calls:
                    t_calls.append({"name": tc["name"], "args": tc["args"]})
            result_messages.append({
                "role": "assistant",
                "content": m.content,
                "tool_calls": t_calls
            })
            
    # Return formatted response
    return {
        "messages": result_messages,
        "updated_draft": final_state["interaction_draft"],
        "logs": final_state.get("logs", [])
    }

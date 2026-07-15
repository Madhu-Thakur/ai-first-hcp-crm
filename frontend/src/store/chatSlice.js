import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { setDraft } from './interactionSlice';

const API_BASE_URL = 'http://localhost:8000/api';

export const sendMessageToAgent = createAsyncThunk(
  'chat/sendMessageToAgent',
  async ({ messageText, currentDraft, hcpContextId }, { getState, dispatch }) => {
    const state = getState();
    const chatHistory = state.chat.messages;

    // Build message payloads
    const newHumanMsg = { role: 'user', content: messageText };
    const allMessages = [...chatHistory, newHumanMsg];

    const response = await fetch(`${API_BASE_URL}/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messages: allMessages,
        current_draft: currentDraft,
        hcp_context_id: hcpContextId || null,
      }),
    });

    if (!response.ok) {
      throw new Error('Failed to communicate with LangGraph AI agent');
    }

    const data = await response.json();

    // The data contains: messages (updated message history), updated_draft, logs
    // Sync the form draft in the interaction slice!
    if (data.updated_draft) {
      dispatch(setDraft(data.updated_draft));
    }

    return {
      userMessage: newHumanMsg,
      agentResponse: data.messages[data.messages.length - 1], // Last message is the agent response
      logs: data.logs || [],
    };
  }
);

const chatSlice = createSlice({
  name: 'chat',
  initialState: {
    messages: [
      {
        role: 'assistant',
        content: 'Hello! I am your AI CRM Assistant. You can describe your interaction naturally, and I will extract the details and log it. For example, try typing:\n\n*"Met Dr. Sarah Smith today, discussed efficacy of OncoBoost. Sentiment was positive, shared the trial PDF and scheduled a follow-up call."*',
      },
    ],
    logs: [],
    loading: false,
    error: null,
  },
  reducers: {
    addMessage: (state, action) => {
      state.messages.push(action.payload);
    },
    clearChat: (state) => {
      state.messages = [
        {
          role: 'assistant',
          content: 'Chat cleared. How can I help you log or manage your interactions today?',
        },
      ];
      state.logs = [];
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(sendMessageToAgent.pending, (state, action) => {
        state.loading = true;
        // Pre-emptively add user message for instant UI response
        const { messageText } = action.meta.arg;
        state.messages.push({ role: 'user', content: messageText });
      })
      .addCase(sendMessageToAgent.fulfilled, (state, action) => {
        state.loading = false;
        const { agentResponse, logs } = action.payload;
        if (agentResponse) {
          state.messages.push(agentResponse);
        }
        state.logs = logs;
      })
      .addCase(sendMessageToAgent.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message;
        state.messages.push({
          role: 'assistant',
          content: `Sorry, I encountered an error: ${action.error.message}. Please make sure the backend is running at http://localhost:8000.`,
        });
      });
  },
});

export const { addMessage, clearChat } = chatSlice.actions;

export default chatSlice.reducer;

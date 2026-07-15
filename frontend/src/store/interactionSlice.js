import { createSlice } from '@reduxjs/toolkit';

const getTodayDate = () => {
  const today = new Date();
  const yyyy = today.getFullYear();
  const mm = String(today.getMonth() + 1).padStart(2, '0');
  const dd = String(today.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
};

const getCurrentTime = () => {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
};

const initialState = {
  id: null, // set when editing an existing interaction
  hcp_id: '',
  hcp_name: '',
  interaction_type: 'Meeting',
  date: getTodayDate(),
  time: getCurrentTime(),
  attendees: '',
  topics_discussed: '',
  materials_shared: [],
  samples_distributed: [],
  sentiment: 'Neutral',
  outcomes: '',
  follow_up_actions: '',
  voice_note_summary: '',
};

const interactionSlice = createSlice({
  name: 'interaction',
  initialState,
  reducers: {
    updateField: (state, action) => {
      const { field, value } = action.payload;
      state[field] = value;
    },
    setDraft: (state, action) => {
      const draft = action.payload;
      // Merge draft updates into state
      Object.keys(state).forEach((key) => {
        if (draft[key] !== undefined) {
          state[key] = draft[key];
        }
      });
      // Handle special mapping for HCP if hcp_id changed
      if (draft.hcp_id && !draft.hcp_name) {
        state.hcp_id = draft.hcp_id;
      }
    },
    addMaterial: (state, action) => {
      const material = action.payload;
      if (!state.materials_shared.includes(material)) {
        state.materials_shared.push(material);
      }
    },
    removeMaterial: (state, action) => {
      const material = action.payload;
      state.materials_shared = state.materials_shared.filter((m) => m !== material);
    },
    addSample: (state, action) => {
      const { name, quantity } = action.payload;
      const parsedQty = parseInt(quantity, 10) || 1;
      const existing = state.samples_distributed.find((s) => s.name.toLowerCase() === name.toLowerCase());
      if (existing) {
        existing.quantity += parsedQty;
      } else {
        state.samples_distributed.push({ name, quantity: parsedQty });
      }
    },
    removeSample: (state, action) => {
      const name = action.payload;
      state.samples_distributed = state.samples_distributed.filter((s) => s.name !== name);
    },
    resetForm: (state) => {
      return {
        ...initialState,
        date: getTodayDate(),
        time: getCurrentTime(),
      };
    },
  },
});

export const {
  updateField,
  setDraft,
  addMaterial,
  removeMaterial,
  addSample,
  removeSample,
  resetForm,
} = interactionSlice.actions;

export default interactionSlice.reducer;

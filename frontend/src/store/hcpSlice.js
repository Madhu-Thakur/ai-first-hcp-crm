import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';

const API_BASE_URL = 'http://localhost:8000/api';

export const fetchHCPs = createAsyncThunk('hcp/fetchHCPs', async (search = '') => {
  const url = search ? `${API_BASE_URL}/hcps?search=${encodeURIComponent(search)}` : `${API_BASE_URL}/hcps`;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error('Failed to fetch HCPs');
  }
  return response.json();
});

export const fetchHistory = createAsyncThunk('hcp/fetchHistory', async () => {
  const response = await fetch(`${API_BASE_URL}/interactions`);
  if (!response.ok) {
    throw new Error('Failed to fetch interactions history');
  }
  return response.json();
});

const hcpSlice = createSlice({
  name: 'hcp',
  initialState: {
    hcps: [],
    history: [],
    status: 'idle',
    historyStatus: 'idle',
    error: null,
    searchQuery: '',
  },
  reducers: {
    setSearchQuery: (state, action) => {
      state.searchQuery = action.payload;
    },
    addHcpLocal: (state, action) => {
      state.hcps.push(action.payload);
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch HCPs
      .addCase(fetchHCPs.pending, (state) => {
        state.status = 'loading';
      })
      .addCase(fetchHCPs.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.hcps = action.payload;
      })
      .addCase(fetchHCPs.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.error.message;
      })
      // Fetch History
      .addCase(fetchHistory.pending, (state) => {
        state.historyStatus = 'loading';
      })
      .addCase(fetchHistory.fulfilled, (state, action) => {
        state.historyStatus = 'succeeded';
        state.history = action.payload;
      })
      .addCase(fetchHistory.rejected, (state) => {
        state.historyStatus = 'failed';
      });
  },
});

export const { setSearchQuery, addHcpLocal } = hcpSlice.actions;

export default hcpSlice.reducer;

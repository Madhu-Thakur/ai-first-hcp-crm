import { configureStore } from '@reduxjs/toolkit';
import interactionReducer from './interactionSlice';
import hcpReducer from './hcpSlice';
import chatReducer from './chatSlice';

export const store = configureStore({
  reducer: {
    interaction: interactionReducer,
    hcp: hcpReducer,
    chat: chatReducer,
  },
});

import { createSlice } from '@reduxjs/toolkit';
import { RESET_STATE } from './actionDispatch';

const initialState = {
  token: localStorage.getItem('token') || null,
  profile: null,
};

const slice = createSlice({
  name: 'account',
  initialState,
  reducers: {
    setAccount: (state, action) => {
      const { token, profile } = action.payload;
      state.token = token;
      state.profile = profile;
      localStorage.setItem('token', token);
    },
    clearCredentials: (state) => {
      state.token = null;
      state.profile = null;
      localStorage.removeItem('token');
    },
  },
});

const signoutreducer = (state = initialState, action) => {
  switch (action.type) {
    case RESET_STATE:
      return initialState;
    default:
      return state;
  }
};

export const { setAccount, clearCredentials } = slice.actions;
export const selectAuth = (state) => state.account;
export default slice.reducer;
export { signoutreducer };

export type AuthUser = {
  id: string;
  name: string;
  email: string;
  image?: string | null;
};

export type AuthStatus = {
  configured: boolean;
  authenticated: boolean;
  user: AuthUser | null;
  googleConnected: boolean;
  googleSheetsScope: boolean;
  error: boolean;
};

export const signedOutStatus: AuthStatus = {
  configured: false,
  authenticated: false,
  user: null,
  googleConnected: false,
  googleSheetsScope: false,
  error: false,
};

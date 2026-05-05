export type LoginTokenResponse = {
  app_token?: string;
  login_hint?: string;
  expires_at?: string | number;
  ms_refresh_token?: string;
};

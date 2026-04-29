export type AuthQuickLink = {
  label: string;
  href: string;
};

export type LoginTokenResponse = {
  app_token?: string;
  login_hint?: string;
  expires_at?: string | number;
};

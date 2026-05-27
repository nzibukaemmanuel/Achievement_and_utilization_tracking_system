export type CurrentUser = {
  id: string;
  fullName: string;
  email: string;
  role: string;
};

export type GetCurrentUserResponse = {
  getCurrentUser: CurrentUser;
};

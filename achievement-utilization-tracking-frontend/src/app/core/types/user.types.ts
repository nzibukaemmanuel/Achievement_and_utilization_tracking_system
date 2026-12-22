import { UserRole } from '@core/enums/user-role.enum';

export { UserRole };

export type UploadedByUser = {
  email: string;
  firstName: string;
  lastName: string;
};

export type CurrentUser = {
  id: string;
  fullName: string;
  email: string;
  role: string;
};

export type GetCurrentUserResponse = {
  getCurrentUser: CurrentUser;
};

export type GqlUser = {
  id: string;
  fullName: string;
  email: string;
  role: UserRole | null;
  roleAssignedAt: string | null;
  roleAssignedBy: { id: string; fullName: string } | null;
  isActive: boolean;
};

export type GetUsersResponse = {
  users: {
    content: GqlUser[];
    meta: {
      currentPage: number;
      totalPages: number;
      totalElements: number;
      pageSize: number;
      isFirst: boolean;
      isLast: boolean;
    };
  };
};

export type GetUsersVars = {
  input: { page: number; pageSize: number; sortBy: string; sortDirection: string };
};

export type GetUserResponse = { user: GqlUser };
export type GetUserVars = { id: string };

export type UpdateUserRoleResponse = {
  updateUserRole: Pick<
    GqlUser,
    'id' | 'fullName' | 'email' | 'role' | 'roleAssignedAt' | 'roleAssignedBy'
  >;
};

export type UpdateUserRoleVars = { id: string; role: UserRole };

export type RemoveUserRoleResponse = {
  removeUserRole: Pick<GqlUser, 'id' | 'fullName' | 'email' | 'role' | 'roleAssignedAt'>;
};

export type RemoveUserRoleVars = { id: string };

export type CreateUserResponse = {
  createUser: GqlUser;
};

export type CreateUserVars = { email: string; role?: UserRole };

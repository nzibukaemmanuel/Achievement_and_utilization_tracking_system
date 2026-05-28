export type PageMeta = {
  length?: number;
  pageSize?: number;
  totalElements: number;
  totalPages: number;
  currentPage: number;
  isFirst?: boolean;
  isLast?: boolean;
};

export type GqlPage<T> = {
  content: T[];
  meta: PageMeta;
};

export type PageInput = {
  page: number;
  pageSize: number;
  sortBy?: string;
  sortDirection?: string;
};
export type FilterById = {
  projectId?: string;
  periodId?: string;
  metricId?: string;
};

export type GqlWithId = {
  id: string;
};

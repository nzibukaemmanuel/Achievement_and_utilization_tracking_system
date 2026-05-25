export interface GqlPageMeta {
  length?: number;
  pageSize?: number;
  totalElements: number;
  totalPages: number;
  currentPage: number;
  isFirst?: boolean;
  isLast?: boolean;
}

export interface GqlPage<T> {
  content: T[];
  meta: GqlPageMeta;
}

export interface PageInput {
  page: number;
  pageSize: number;
}

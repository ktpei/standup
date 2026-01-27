export interface PaginatedResponse<T> {
  data: T[];
  cursor: string | null;
  has_more: boolean;
}

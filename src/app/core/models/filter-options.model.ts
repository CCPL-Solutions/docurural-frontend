export interface FilterCategoryOption {
  id: number;
  name: string;
}

export interface FilterUserOption {
  id: number;
  fullName: string;
}

export interface FilterOptionsResponse {
  categories: FilterCategoryOption[];
  users: FilterUserOption[] | null;
  /** Estados del flujo que el usuario puede filtrar; sin él, el filtro no se muestra (FR-007). */
  workflowStatuses?: string[];
}


export type Order = 'asc' | 'desc'

export type ListParams = {
    limit: number;
    offset: number;
    userId?: string | undefined;
}

export type searchSortedListParams = {
    q?: string | undefined,
    createdFrom?: Date | undefined,
    createdTo?: Date | undefined,
    order?: Order | undefined,
    order_by?: 'createdAt' | 'username' | undefined,
    limit: number;
    offset: number;
    userId?: string | undefined;
}
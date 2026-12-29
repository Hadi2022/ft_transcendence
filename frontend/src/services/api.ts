// -- Errors class --

export class ApiError extends Error {
    status: number;
    code: string;
    details: Record<string, string>;
    
    constructor(status: number, message: string,
                code: string, details: Record<string, string>) {
        super(message)
        this.status = status
        this.code = code
        this.details = details
    }
}

type ApiErrorBody = {
    error?: {
        message?: string
        code?: string
        details?: Record<string, string>
    }
}

export function createApiError(status: number, body: ApiErrorBody | null): ApiError {
    return new ApiError(
        status,
        body?.error?.message ?? "Unexpected server error",
        body?.error?.code ?? "UNKNOWN",
        body?.error?.details ?? {}
    )
}

export async function throwApiError(res: Response): Promise<never> {
    const body = await res.json().catch(() => null)

    throw createApiError(res.status, body)
}
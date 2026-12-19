import { createApiError } from "./api"

export class InvalidResponseError extends Error {
    constructor() {
        super("Unexpected response format")
        this.name = "InvalidResponseError"
    }
}

export function getResponseData(body: unknown): Record<string, unknown> | null {
    if (typeof body !== "object" || body === null || !("data" in body))
        return null

    const { data } = body
    if (typeof data !== "object" || data === null)
        return null
    
    return data as Record<string, unknown>
}

export type UploadProgress = 
    | { phase: "uploading", percent: number | null}
    | { phase: "processing" }

type UploadRequest<T> = {
    method: "POST" | "PUT"
    url: string
    body: FormData
    signal?: AbortSignal
    onProgress?: (progress: UploadProgress) => void
    parseResponse: (body: unknown) => T | null
}

export function uploadWithProgress<T>(
    { method, url, body, signal, onProgress, parseResponse }: UploadRequest<T>
): Promise<T> {
    return new Promise<T>((resolve, reject) => {
        if (signal?.aborted) {
            reject(new DOMException("Upload aborted", "AbortError"))
            return
        }

        const xhr = new XMLHttpRequest()
        xhr.open(method, url)
        xhr.withCredentials = true
        xhr.responseType = "json"

        function handleAbortSignal() {
            xhr.abort()
        }
        
        function cleanup() {
            signal?.removeEventListener("abort", handleAbortSignal)
        }

        xhr.upload.onprogress = (e) => {
            onProgress?.({
                phase: "uploading",
                percent: e.lengthComputable ? Math.round((e.loaded / e.total) * 100) : null
            })
        }

        xhr.upload.onload = () => {
            onProgress?.({ phase: "processing" })
        }

        xhr.onload = () => {
            cleanup()
            if (xhr.status < 200 || xhr.status >= 300) {
                reject(createApiError(xhr.status, xhr.response))
                return
            }
            const result = parseResponse(xhr.response)
            if (result === null) {
                reject(new InvalidResponseError())
                return
            }
            resolve(result)
        }

        xhr.onerror = () => {
            cleanup()
            reject(new TypeError("Network request failed"))
        }

        xhr.onabort = () => {
            cleanup()
            reject(new DOMException("Upload aborted", "AbortError"))
        }

        signal?.addEventListener("abort", handleAbortSignal, { once: true })
        onProgress?.({ phase: "uploading", percent: 0 })
        xhr.send(body)
    })
}
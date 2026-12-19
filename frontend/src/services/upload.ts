import { createApiError } from "./api"

export type UploadProgress = 
    | { phase: "uploading", percent: number | null}
    | { phase: "processing" }

type UploadRequest = {
    method: "POST" | "PUT"
    url: string
    body: FormData
    signal?: AbortSignal
    onProgress?: (progress: UploadProgress) => void
}

export function uploadWithProgress<T>(
    { method, url, body, signal, onProgress }: UploadRequest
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

        xhr.onload= () => {
            cleanup()
            if (xhr.status < 200 || xhr.status >= 300) {
                reject(createApiError(xhr.status, xhr.response))
                return
            }
            if (xhr.response === null) {
                reject(new SyntaxError("Invalid JSON response"))
                return
            }
            resolve(xhr.response as T)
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
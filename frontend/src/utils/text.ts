export const POST_TEXT_MAX_SIZE = 100 * 1024
export const POST_TEXT_MIME = "text/plain"

export type TextValidationResult =
    | {
        valid: true
        content: string
    }
    | {
        valid: false
        error: "invalidType" | "tooLarge" | "invalidContent" | "readError"
    }

export async function validateTextFile(
    file: File
): Promise<TextValidationResult> {

    if (
        file.type !== POST_TEXT_MIME ||
        !/^.+\.txt$/i.test(file.name)
    ) {
        return {
            valid: false,
            error: "invalidType"
        }
    }

    if (file.size > POST_TEXT_MAX_SIZE) {
        return {
            valid: false,
            error: "tooLarge"
        }
    }

    if (file.size === 0) {
        return {
            valid: false,
            error: "invalidContent"
        }
    }

    let buffer: ArrayBuffer

    try {
        buffer = await file.arrayBuffer()
    } catch {
        return {
            valid: false,
            error: "readError"
        }
    }

    let content: string

    try {
        const decoder = new TextDecoder("utf-8", {
            fatal: true
        })

        content = decoder.decode(buffer)
    } catch {
        return {
            valid: false,
            error: "invalidContent"
        }
    }

    if (content.trim().length === 0) {
        return {
            valid: false,
            error: "invalidContent"
        }
    }

    // Reject control characters except tab, LF and CR.
    // eslint-disable-next-line no-control-regex
    if (/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/.test(content)) {
        return {
            valid: false,
            error: "invalidContent"
        }
    }

    return {
        valid: true,
        content
    }
}

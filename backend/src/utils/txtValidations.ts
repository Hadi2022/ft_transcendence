import { POST_TEXT_MAX_SIZE } from "../constants/imageUpload.ts";
import { FileInvalidContentError, FileInvalidFormatError, FileTooLargeError } from "../errors/fileTxtError.ts";

import type { ValidatedText } from "../types/image.ts";

export async function validateText(
    buffer: Buffer,
    field: string
): Promise<ValidatedText> {

    if (!buffer || buffer.length === 0) {
        throw new FileInvalidContentError(field);
    }

    if (buffer.length > POST_TEXT_MAX_SIZE) {
        throw new FileTooLargeError(field);
    }

    let content: string;

    try {
        const decoder = new TextDecoder('utf-8', {
            fatal: true
        });

        content = decoder.decode(buffer);

    } catch {
        throw new FileInvalidContentError(field);
    }

    if (content.trim().length === 0) {
        throw new FileInvalidContentError(field);
    }

    if (/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/.test(content)) {
        throw new FileInvalidContentError(field);
    }

    return {
        buffer,
        format: 'txt'
    };
}
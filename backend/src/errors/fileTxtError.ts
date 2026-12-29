import { ErrorCodes } from "@transcendence/shared/errors/error-codes";
import { BadRequestError, PayloadTooLargeError, UnsupportedMediaTypeError } from "./HttpErrors.ts";
import { ErrorDetails } from "@transcendence/shared/errors/error-details";


export class FileInvalidContentError extends BadRequestError {
    constructor(field: string) {
        super({
            message: 'File content is invalid',
            code: ErrorCodes.VALIDATION_ERROR,
            details: {
                [field]: ErrorDetails.FILE_INVALID_CONTENT
            }
        });
    }
}

export class FileTooLargeError extends PayloadTooLargeError {

    constructor(field: string) {
        super({
            message: 'File exceeds the maximum allowed size',
            details: {
                [field]: ErrorDetails.FILE_TOO_LARGE,
            },
        })
    }
}

export class FileInvalidFormatError extends UnsupportedMediaTypeError {

    constructor(field: string) {
        super({
            message: 'Unsupported file format',
            details: {
                [field]: ErrorDetails.FILE_INVALID_FORMAT,
            },
        })
    }
}

export class FileNameTooLongError extends BadRequestError {
    constructor(field: string) {
        super({
            message: 'File name exceeds the maximum allowed length',
            code: ErrorCodes.VALIDATION_ERROR,
            details: {
                [field]: ErrorDetails.FILE_NAME_TOO_LONG
            }
        });
    }
}
import multer from 'multer';
import path from 'node:path';
import type { Request, Response, NextFunction } from 'express';
import {  ImageRequiredError, ImageTooLargeError, InvalidMultipartError } from '../errors/imageErrors.ts';
import { ALLOWED_IMAGE_MIMES, ALLOWED_TEXT_MIME, POST_IMAGE_MAX_SIZE, POST_TEXT_MAX_SIZE } from '../constants/imageUpload.ts';
import { BadRequestError } from '../errors/HttpErrors.ts';
import { ErrorCodes } from '@transcendence/shared/errors/error-codes';
import { FileInvalidFormatError, FileTooLargeError } from '../errors/fileTxtError.ts';

const MAX_FILE_SIZE = Math.max(
    POST_IMAGE_MAX_SIZE,
    POST_TEXT_MAX_SIZE
);

const upload = multer({
    storage: multer.memoryStorage(),

    defParamCharset: 'utf-8',

    limits: {
        files: 1,
        fileSize: MAX_FILE_SIZE,
        fields: 5,
        fieldSize: 16 * 1024
    },

    fileFilter: (_req, file, callback) => {
        if (ALLOWED_IMAGE_MIMES.includes(file.mimetype)) {
            return callback(null, true);
        }

        if (file.mimetype === ALLOWED_TEXT_MIME) {
            return callback(null, true);
        }

        return callback(
            new FileInvalidFormatError(file.fieldname)
        );
    }
})

export function postUpload(
    req: Request,
    res: Response,
    next: NextFunction
) {
    if (!req.is('multipart/form-data')) {
        return next(new InvalidMultipartError('file'));
    }
    upload.single('image')(req, res, (error) => {

         if (error instanceof Error && error.name === 'FileInvalidFormatError') {
                return next(new FileInvalidFormatError('file'));
            }
        if (error instanceof multer.MulterError) {
            if (error.code === 'LIMIT_FILE_SIZE') {
                return next(new FileTooLargeError('file'));
            }
            if (error.code === 'LIMIT_FILE_COUNT') {
                return next(new BadRequestError({
                    message: 'Only one image or text file is allowed.',
                    code: ErrorCodes.BAD_REQUEST,
                }));
            }
            if (error.code === 'LIMIT_UNEXPECTED_FILE') {
                return next(new BadRequestError({
                    message: 'Unexpected file field.',
                    code: ErrorCodes.BAD_REQUEST,
                }));
            }
            return next(new InvalidMultipartError('file'));
           
        }
        if (error) {
            return next(new InvalidMultipartError('file'));
        }
        const file = req.file;

        if (!file) {
            return next(new ImageRequiredError('file'));
        }

        if (file.mimetype === ALLOWED_TEXT_MIME) {
            if (file.size > POST_TEXT_MAX_SIZE) {
                return next(new FileTooLargeError('text'));
            }

            if (path.extname(file.originalname).toLowerCase() !== '.txt') {
                return next(new FileInvalidFormatError('text'));
            }
        } else {
            if (file.size > POST_IMAGE_MAX_SIZE) {
                return next(new ImageTooLargeError('image'));
            }
        }

        next();
    });
}
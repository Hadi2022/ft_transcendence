import multer from 'multer';
import path from 'node:path';
import type { Request, Response, NextFunction } from 'express';
import { FileInvalidFormatError, FileTooLargeError, ImageInvalidFormatError, ImageRequiredError, ImageTooLargeError } from '../errors/imageErrors.ts';
import { ALLOWED_IMAGE_MIMES, ALLOWED_TEXT_MIME, POST_IMAGE_MAX_SIZE, POST_TEXT_MAX_SIZE } from '../constants/imageUpload.ts';

const MAX_FILE_SIZE = Math.max(
    POST_IMAGE_MAX_SIZE,
    POST_TEXT_MAX_SIZE
);

const upload = multer({
    storage: multer.memoryStorage(),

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
});

export function postUpload(
    req: Request,
    res: Response,
    next: NextFunction
) {
    upload.single('image')(req, res, (error) => {
        if (error) {
            return next(error);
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
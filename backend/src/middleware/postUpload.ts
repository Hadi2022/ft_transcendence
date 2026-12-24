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
        if (file.fieldname === 'image') {
            if (!ALLOWED_IMAGE_MIMES.includes(file.mimetype)) {
                return callback(
                    new ImageInvalidFormatError(file.fieldname)
                );
            }

            return callback(null, true);
        }

        if (file.fieldname === 'text') {
            if (file.mimetype !== ALLOWED_TEXT_MIME) {
                return callback(
                    new FileInvalidFormatError(file.fieldname)
                );
            }

            return callback(null, true);
        }

        return callback(null, false);
    }
});

export function postUpload(
    req: Request,
    res: Response,
    next: NextFunction
) {
    upload.fields([
        { name: 'image', maxCount: 1 },
        { name: 'text', maxCount: 1 }
    ])(req, res, (error) => {
        if (error) {
            return next(error);
        }

        const files = req.files as {
            image?: Express.Multer.File[];
            text?: Express.Multer.File[];
        } | undefined;

        const image = files?.image?.[0];
        const text = files?.text?.[0];

        if (!image && !text) {
            return next(new ImageRequiredError("file"));
        }

        if (image && image.size > POST_IMAGE_MAX_SIZE) {
            return next(new ImageTooLargeError("image"));
        }

        if (text) {
            if (text.size > POST_TEXT_MAX_SIZE) {
                return next(new FileTooLargeError("text"));
            }

            if (path.extname(text.originalname).toLowerCase() !== '.txt') {
                return next(new FileInvalidFormatError("text"));
            }
        }

        next();
    });
}
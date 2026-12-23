import type {
    ALLOWED_IMAGE_FORMATS,
    UPLOAD_DIRECTORIES,
} from '../constants/imageUpload.ts';

export type ImageFormat =
    typeof ALLOWED_IMAGE_FORMATS[number];

export type ImageDirectory =
    keyof typeof UPLOAD_DIRECTORIES;

export interface ValidatedImage {
    buffer: Buffer;
    format: ImageFormat;
}

export interface ValidatedText {
    buffer: Buffer;
    format: 'txt';
}

export const TypeImage = {
    POST: 'posts',
    thumbnail : 'thumbnails',
    avatar : 'avatars',

} as const;

export type TypeImage = (typeof TypeImage)[keyof typeof TypeImage];
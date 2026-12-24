import sharp from 'sharp';
import type { Metadata } from 'sharp';

import { ALLOWED_IMAGE_FORMATS, MAX_IMAGE_PIXELS } from '../constants/imageUpload.ts';

import type {
    ImageFormat,
    ValidatedImage,
    ValidatedText,
} from '../types/image.ts';

import { ImageInvalidFormatError, ImageInvalidContentError } from '../errors/imageErrors.ts';


function isAllowedFormat(
    format: string | undefined
): format is ImageFormat {

    return ALLOWED_IMAGE_FORMATS.some(
        allowed => allowed === format
    );
}

export async function validateText(
    buffer: Buffer,
    field: string
): Promise<ValidatedText> {
    // Placeholder for text validation logic
    
    return {
        buffer,
        format: 'txt',
    }
}

export async function validateImage(
    buffer: Buffer,
    field: string
): Promise<ValidatedImage> {

    let image: ReturnType<typeof sharp>
    let metadata: Metadata

    try {
        image = sharp(buffer, {
            failOn: 'warning',
            limitInputPixels: MAX_IMAGE_PIXELS,
        })

        metadata = await image.metadata()

    } catch {
        throw new ImageInvalidContentError(field)
    }

    if (!isAllowedFormat(metadata.format)) {
        throw new ImageInvalidFormatError(field)
    }

    if (!metadata.width || !metadata.height) {
        throw new ImageInvalidContentError(field)
    }

    if (metadata.pages && metadata.pages > 1) {
        throw new ImageInvalidContentError(field)
    }

    try {
        await image.raw().toBuffer();
    } catch {
        throw new ImageInvalidContentError(field)
    }

    return {
        buffer,
        format: metadata.format,
    }
}

import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { mkdir, unlink } from 'node:fs/promises';
import * as imageCleaningService from '../services/imageCleaningService.ts';


import {
    UPLOAD_ROOT,
    UPLOAD_PUBLIC_PATH,
    UPLOAD_DIRECTORIES,
} from '../constants/imageUpload.ts';

import {
    TypeImage,
    type ImageDirectory,
    type ValidatedImage,
} from '../types/image.ts';

import {
    BadRequestError,
    InternalError,
} from '../errors/HttpErrors.ts';
import sharp from 'sharp';


const IMAGE_FILENAME_PATTERN =
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.(jpg|png|webp)$/


export function getStorageDirectory(
    directory: ImageDirectory
): string {

    if (!Object.hasOwn(UPLOAD_DIRECTORIES, directory)) {
        throw new BadRequestError({
            message: 'Invalid image directory',
        })
    }

    return path.join(
        UPLOAD_ROOT,
        UPLOAD_DIRECTORIES[directory]
    )
}

export async function saveImage(
    image: ValidatedImage,
    directory: ImageDirectory,
    constraints: { width: number, height: number, quality: number },
): Promise<string> {

    const storageDirectory = getStorageDirectory(directory)
    const filename = `${randomUUID()}.${'webp'}`
    const filePath = path.join(
        storageDirectory,
        filename
    )
    try {
        await mkdir(storageDirectory, {
            recursive: true,
        })
        await sharp(image.buffer).rotate().resize(
            constraints.width,
            constraints.height,
            { fit: 'inside', withoutEnlargement: true })
            .webp({ quality: constraints.quality })
            .toFile(filePath);
    } catch {
        try {
            await unlink(filePath);
        } catch (error) {
            if (!(error instanceof Error && 'code' in error && error.code === 'ENOENT')) {            
                try {
                    await imageCleaningService.createLog({
                        pathToFile: `${UPLOAD_PUBLIC_PATH}/${directory}/${filename}`,
                        directory: directory,
                        status: 'failed',
                        lastError: 'Failed to clean up after failed image save.'
                    });
                } catch (error) {
                    console.error('Failed to create cleaning log for failed image save cleanup:', error);
                }
                console.error('Errors during cleanup of failed image save:', {
                    filePath,
                });
            }

        }
        throw new InternalError({
            message: 'Failed to save image',
        })
    }

    return `${UPLOAD_PUBLIC_PATH}/${directory}/${filename}`
}

export async function deleteImage(
    publicPath: string,
    directory: ImageDirectory
): Promise<void> {

    const storageDirectory = getStorageDirectory(directory);

    const expectedPrefix =
        `${UPLOAD_PUBLIC_PATH}/${directory}/`

    if (!publicPath.startsWith(expectedPrefix)) {
        throw new BadRequestError({
            message: 'Invalid image path',
        })
    }

    const filename = publicPath.slice(
        expectedPrefix.length
    )

    if (!IMAGE_FILENAME_PATTERN.test(filename)) {
        throw new BadRequestError({
            message: 'Invalid image filename',
        })
    }

    const filePath = path.join(
        storageDirectory,
        filename
    )

    try {
        await unlink(filePath);
    } catch (error) {

        if (
            error instanceof Error &&
            'code' in error &&
            error.code === 'ENOENT'
        ) {
            return;
        }

        throw new InternalError({
            message: 'Failed to delete image',
        })
    }
}

export function isValidImageFilename(filename: string): boolean {
    return IMAGE_FILENAME_PATTERN.test(filename);
}
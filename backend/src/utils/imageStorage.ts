import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { mkdir, writeFile, unlink } from 'node:fs/promises';

import {
    UPLOAD_ROOT,
    UPLOAD_PUBLIC_PATH,
    UPLOAD_DIRECTORIES,
    IMAGE_EXTENSIONS,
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
    type: TypeImage = TypeImage.POST
): Promise<string> {

    if (
        type !== TypeImage.POST &&
        type !== TypeImage.thumbnail &&
        type !== TypeImage.avatar
    ) {
        throw new BadRequestError({
            message: 'Invalid image type',
        })
    }

    const storageDirectory = getStorageDirectory(directory)

    //    const extension = IMAGE_EXTENSIONS[image.format]
    const filename = `${randomUUID()}.${'webp'}`

    const filePath = path.join(
        storageDirectory,
        filename
    )

    try {
        await mkdir(storageDirectory, {
            recursive: true,
        })
        switch (type) {
            case TypeImage.POST:
                await sharp(image.buffer).rotate().resize(1080, 1350, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 80 }).toFile(filePath);
                break;
            case TypeImage.thumbnail:
                await sharp(image.buffer).rotate().resize(300, 300, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 75 }).toFile(filePath);
                break;
            case TypeImage.avatar:
                await sharp(image.buffer).rotate().resize(256, 256, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 80 }).toFile(filePath);
                break;
            default:
                throw new BadRequestError({
                    message: 'Invalid image type',
                })
        }
        /*        await writeFile(filePath, image.buffer, {
                    flag: 'wx',
                })
        */
    } catch {
        unlink(filePath);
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

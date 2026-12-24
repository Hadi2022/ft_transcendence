import { randomUUID } from "node:crypto";
import type { ImageDirectory, ValidatedText } from "../types/image.ts";
import { getStorageDirectory } from "./imageStorage.ts";
import path from "node:path";
import { writeFile, mkdir, unlink } from "node:fs/promises";
import { UPLOAD_PUBLIC_PATH } from "../constants/imageUpload.ts";
import { BadRequestError, InternalError } from "../errors/HttpErrors.ts";
import * as imageCleaningLogService from '../services/imageCleaningLogService.ts';

const TXT_FILENAME_PATTERN =
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.(txt)$/


export async function saveText(
    file: ValidatedText,
    directory: ImageDirectory
): Promise<string> {
    const storageDirectory = getStorageDirectory(directory)
    const filename = `${randomUUID()}.txt`
    const filePath = path.join(
        storageDirectory,
        filename
    )
    try {
        await mkdir(storageDirectory, {
            recursive: true,
        })
        await writeFile(filePath, file.buffer)

    } catch {
        try {
            await unlink(filePath)
        } catch (error) {
            if (!(error instanceof Error && 'code' in error && error.code === 'ENOENT')) {
                try {
                    await imageCleaningLogService.createLog({
                        pathToFile: `${UPLOAD_PUBLIC_PATH}/${directory}/${filename}`,
                        directory: directory,
                        status: 'failed',
                        lastError: 'Failed to clean up after failed file save.'
                    });
                } catch (error) {
                    console.error('Failed to create cleaning log for failed file save cleanup:', error);
                }
                console.error('Errors during cleanup of failed file save:', {
                    filePath,
                });
            }
        }
        throw new InternalError({
            message: 'Failed to save text file',
        })
    }
    return `${UPLOAD_PUBLIC_PATH}/${directory}/${filename}`
}

export async function deleteText(
    publicPath: string,
    directory: ImageDirectory
): Promise<void> {

    const storageDirectory = getStorageDirectory(directory);

    const expectedPrefix =
        `${UPLOAD_PUBLIC_PATH}/${directory}/`

    if (!publicPath.startsWith(expectedPrefix)) {
        throw new BadRequestError({
            message: 'Invalid file path',
        })
    }

    const filename = publicPath.slice(
        expectedPrefix.length
    )

    if (!TXT_FILENAME_PATTERN.test(filename)) {
        throw new BadRequestError({
            message: 'Invalid text filename',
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
            message: 'Failed to delete text file',
        })
    }
}

export function isValidTextFilename(filename: string): boolean {
    return TXT_FILENAME_PATTERN.test(filename);
}
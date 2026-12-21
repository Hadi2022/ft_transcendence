import path from 'node:path';
import { readdir, stat } from 'node:fs/promises';
import type { Dirent } from 'node:fs';
import * as imageCleaningLogRepository from '../repositories/imageCleaningLogRepository.ts';

import {
    getStorageDirectory,
    deleteImage,
    isValidImageFilename
} from '../utils/imageStorage.ts';

import type { ImageDirectory } from '../types/image.ts';
import { UPLOAD_PUBLIC_PATH } from '../constants/imageUpload.ts';

const ORPHAN_IMAGE_GRACE_PERIOD_MS = 24 * 60 * 60 * 1000;

export type OrphanCleanupResult = {
    scanned: number;
    deleted: number;
    skipped: number;
    failed: number;
};

const IMAGE_DIRECTORIES: ImageDirectory[] = [
    'posts',
    'avatars'
];

export async function cleanupOrphanImages(
    gracePeriodMs: number = ORPHAN_IMAGE_GRACE_PERIOD_MS
): Promise<OrphanCleanupResult> {

    if (!Number.isFinite(gracePeriodMs) || gracePeriodMs < 0) {
        throw new RangeError('Invalid orphan cleanup grace period');
    }

    const result: OrphanCleanupResult = {
        scanned: 0,
        deleted: 0,
        skipped: 0,
        failed: 0
    };

    const olderThan = Date.now() - gracePeriodMs;

    for (const directory of IMAGE_DIRECTORIES) {
        const storageDirectory = getStorageDirectory(directory);

        let files: Dirent[];

        try {
            files = await readdir(storageDirectory, {
                withFileTypes: true
            });
        } catch (error) {
            if (
                error instanceof Error &&
                'code' in error &&
                error.code === 'ENOENT'
            ) {
                continue;
            }

            console.error(
                `Failed to read image directory ${directory}:`,
                error
            );

            result.failed++;
            continue;
        }

        for (const file of files) {

            if (!file.isFile()) {
                continue;
            }

            result.scanned++;

            if (!isValidImageFilename(file.name)) {
                result.skipped++;
                continue;
            }

            const filePath = path.join(
                storageDirectory,
                file.name
            );

            const publicPath = `${UPLOAD_PUBLIC_PATH}/${directory}/${file.name}`;

            try {
                const fileStats = await stat(filePath);

                if (fileStats.mtimeMs > olderThan) {
                    result.skipped++;
                    continue;
                }

                const hasCleaningLog =
                    await imageCleaningLogRepository.isImageCleaningLogRegistered(
                        publicPath,
                        directory
                    );

                if (hasCleaningLog) {
                    result.skipped++;
                    continue;
                }

                const isReferenced =
                    await imageCleaningLogRepository.isImageReferenced(
                        publicPath,
                        directory
                    );

                if (isReferenced) {
                    result.skipped++;
                    continue;
                }

                await deleteImage(publicPath, directory);

                result.deleted++;

            } catch (error) {
                console.error(
                    `Failed to process possible orphan image ${publicPath}:`,
                    error
                );

                result.failed++;
            }
        }
    }

    return result;
}

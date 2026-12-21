import * as imageCleaningLogRepository from '../repositories/imageCleaningLogRepository.ts';
import type { ImageCleaningLog, } from '../repositories/imageCleaningLogRepository.ts';
import { deleteImage } from '../utils/imageStorage.ts';
import * as imageCleaningLogService from './imageCleaningLogService.ts';

const CLEANING_LEASE_DURATION_MS = 5 * 60 * 1000;

async function cleanImage(log: ImageCleaningLog): Promise<void> {
    if (log.directory !== 'posts' && log.directory !== 'avatars') {
        throw new Error(`Unknown directory type: ${log.directory}`);
    }

    await deleteImage(log.pathToFile, log.directory);
}

type CleaningResultStatus = 'completed' | 'failed' | 'blocked';

async function registerCleaningResult(
    logId: string,
    status: CleaningResultStatus,
    error: unknown = null
): Promise<void> {

    if (status === 'completed') {
        await imageCleaningLogService.updateLogStatus(logId, 'completed', null);
        return;
    }

    if (error === null) {
        throw new Error(`An error is required for status '${status}'.`);
    }

    const errorMessage = error instanceof Error
        ? error.message
        : String(error);

    await imageCleaningLogService.updateLogStatus(logId, status, errorMessage);
}

export type CleaningResult = {
    cleaned: number;
    failed: number;
    blocked: number;
    skipped: number;
};

export async function processPendingLogs(): Promise<CleaningResult> {
    const result: CleaningResult = {
        cleaned: 0,
        failed: 0,
        blocked: 0,
        skipped: 0
    };
    const leaseExpiredBefore = new Date(
        Date.now() - CLEANING_LEASE_DURATION_MS
    );
    const pendingLogs = await imageCleaningLogService.getPendingLogs();

    for (const log of pendingLogs) {
        let claimedLog: ImageCleaningLog | null;

        try {
            claimedLog = await imageCleaningLogRepository.claimCleaningLog(log.id, leaseExpiredBefore);
        } catch (error) {
            result.failed++;
            console.error(`Failed to claim cleaning log ${log.id}:`, error);
            continue;
        }

        if (!claimedLog) {
            result.skipped++;
            continue;
        }

        try {
            const isReferenced = await imageCleaningLogRepository.isImageReferenced(
                claimedLog.pathToFile,
                claimedLog.directory
            );

            if (isReferenced) {
                await registerCleaningResult(
                    claimedLog.id,
                    'blocked',
                    new Error('Image is still referenced in the database.')
                );

                result.blocked++;
                continue;
            }

            await cleanImage(claimedLog);

            await registerCleaningResult(claimedLog.id, 'completed');
            result.cleaned++;

        } catch (error) {
            console.error(`Failed to process cleaning log ${claimedLog.id}:`, error);

            try {
                await registerCleaningResult(claimedLog.id, 'failed', error);
            } catch (statusError) {
                console.error(
                    `Failed to register cleaning result for log ${claimedLog.id}:`,
                    statusError
                );
            }

            result.failed++;
        }
    }

    return result;
}

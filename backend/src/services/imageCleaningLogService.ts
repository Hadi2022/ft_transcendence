
import * as imageCleaningLogRepository from '../repositories/imageCleaningLogRepository.ts';
import type {
    ImageCleaningLog,
    NewImageCleaningLogData
} from '../repositories/imageCleaningLogRepository.ts';

const CLEANING_LEASE_DURATION_MS = 5 * 60 * 1000;

export async function createLog(
    data: NewImageCleaningLogData
): Promise<ImageCleaningLog> {
    try {
        return await imageCleaningLogRepository.createCleaningLog(data);
    } catch (error) {
        console.error('Error creating image cleaning log:', error);
        throw error;
    }
}

export async function getPendingLogs(): Promise<ImageCleaningLog[]> {
    const leaseExpiredBefore = new Date(
        Date.now() - CLEANING_LEASE_DURATION_MS
    );

    return imageCleaningLogRepository.getPendingCleaningLogs(
        leaseExpiredBefore
    );
}

export async function updateLogStatus(
    logId: string,
    status: imageCleaningLogRepository.CleaningLogStatus,
    lastError?: string | null
): Promise<ImageCleaningLog> {
    try {
        return await imageCleaningLogRepository.updateCleaningLogStatus(
            logId,
            status,
            lastError
        );
    } catch (error) {
        console.error('Error updating image cleaning log status:', error);
        throw error;
    }
}

export async function deleteLog(logId: string): Promise<void> {
    try {
        await imageCleaningLogRepository.deleteCleaningLog(logId);
    } catch (error) {
        console.error('Error deleting image cleaning log:', error);
        throw error;
    }
}

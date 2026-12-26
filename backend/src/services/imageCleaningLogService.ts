
import * as imageCleaningLogRepository from '../repositories/imageCleaningLogRepository.ts';
import type {
    FileCleaningLog,
    NewFileCleaningLogData
} from '../repositories/imageCleaningLogRepository.ts';

const CLEANING_LEASE_DURATION_MS = 5 * 60 * 1000;

export async function createLog(
    data: NewFileCleaningLogData
): Promise<FileCleaningLog> {
    try {
        return await imageCleaningLogRepository.createCleaningLog(data);
    } catch (error) {
        console.error('Error creating file cleaning log:', error);
        throw error;
    }
}

export async function getPendingLogs(): Promise<FileCleaningLog[]> {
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
): Promise<FileCleaningLog> {
    try {
        return await imageCleaningLogRepository.updateCleaningLogStatus(
            logId,
            status,
            lastError
        );
    } catch (error) {
        console.error('Error updating file cleaning log status:', error);
        throw error;
    }
}

export async function deleteLog(logId: string): Promise<void> {
    try {
        await imageCleaningLogRepository.deleteCleaningLog(logId);
    } catch (error) {
        console.error('Error deleting file cleaning log:', error);
        throw error;
    }
}

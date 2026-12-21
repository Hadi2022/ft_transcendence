
import { prisma } from "../db/prisma/prisma.ts";
import type { CleaningStatus } from "@prisma/client";

export type CleaningLogStatus = CleaningStatus;
export type NewImageCleaningLogData = {

    pathToFile: string;
    directory: string;
    status: CleaningLogStatus;
    lastError?: string | null;
    claimedAt?: Date | null;

};

export type ImageCleaningLog = {
    id: string;
    pathToFile: string;
    directory: string;
    status: CleaningLogStatus;
    lastError: string | null;
    createdAt: Date;
    updatedAt: Date;
    completedAt: Date | null;
    claimedAt: Date | null;
    attempts: number;
};


export async function createCleaningLog(
    _data: NewImageCleaningLogData
): Promise<ImageCleaningLog> {

    try {
        const log = await prisma.imageCleaningLog.create({
            data: _data
        });
        return log;
    } catch (error) {
        console.error("Error creating image cleaning log:", error);
        throw error;
    }
}

export async function getPendingCleaningLogs(
    leaseExpiredBefore: Date
): Promise<ImageCleaningLog[]> {
    return prisma.imageCleaningLog.findMany({
        where: {
            OR: [
                { status: 'pending' },
                { status: 'failed' },
                {
                    status: 'processing',
                    OR: [
                        { claimedAt: null },
                        { claimedAt: { lt: leaseExpiredBefore } }
                    ]
                }
            ]
        },
        orderBy: { createdAt: 'asc' }
    });
}



export async function updateCleaningLogStatus(
    logId: string,
    status: CleaningLogStatus,
    lastError?: string | null,
): Promise<ImageCleaningLog> {

    try {
        const updatedLog = await prisma.imageCleaningLog.update({
            where: { id: logId },
            data: {
                status,
                completedAt: status === 'completed' ? new Date() : null,
                ...(lastError !== undefined ? { lastError } : {})
            }
        });
        return updatedLog;
    } catch (error) {
        console.error(`Error updating cleaning log with ID ${logId}:`, error);
        throw error;
    }
}

export async function incrementCleaningLogAttempts(
    logId: string
): Promise<ImageCleaningLog> {

    try {
        return await prisma.imageCleaningLog.update({
            where: { id: logId },
            data: {
                attempts: {
                    increment: 1
                }
            }
        });
    } catch (error) {
        console.error(`Error incrementing attempts for cleaning log ${logId}:`, error);
        throw error;
    }
}

export async function deleteCleaningLog(logId: string): Promise<void> {
    try {
        await prisma.imageCleaningLog.delete({
            where: { id: logId }
        });
    } catch (error) {
        console.error(`Error deleting cleaning log with ID ${logId}:`, error);
        throw error;
    }
}

export async function isImageReferenced(pathTofile: string, directory: string): Promise<boolean> {

    if (directory !== 'posts' && directory !== 'avatars') {
        throw new Error(`Unknown directory type: ${directory}`);
    }
    else if (directory === 'posts') {
        const checkPost = await prisma.post.findFirst({
            select: {
                id: true
            },
            where: {
                OR: [
                    { multimediaUrl: pathTofile },
                    { thumbnailUrl: pathTofile }
                ]
            }
        });
        return checkPost !== null;
    }
    else {
        const checkAvatar = await prisma.user.findFirst({
            select: {
                id: true
            },
            where: {
                avatarUrl: pathTofile
            }
        });
        return checkAvatar !== null;
    }

}

export async function claimCleaningLog(
    logId: string,
    leaseExpiredBefore: Date
): Promise<ImageCleaningLog | null> {
    const result = await prisma.imageCleaningLog.updateMany({
        where: {
            id: logId,
            OR: [
                { status: { in: ['pending', 'failed'] } },
                {
                    status: 'processing',
                    OR: [
                        { claimedAt: null },
                        { claimedAt: { lt: leaseExpiredBefore } }
                    ]
                }
            ]
        },
        data: {
            status: 'processing',
            attempts: { increment: 1 },
            claimedAt: new Date()
        }
    });

    if (result.count === 0) return null;

    return prisma.imageCleaningLog.findUnique({
        where: { id: logId }
    });
}

export async function isImageCleaningLogRegistered(
    pathToFile: string,
    directory: string
): Promise<boolean> {

    const log = await prisma.imageCleaningLog.findFirst({
        select: {
            id: true
        },
        where: {
            pathToFile,
            directory,
            status: { in: ['pending', 'processing', 'failed'] }
        }
    });

    return log !== null;
}
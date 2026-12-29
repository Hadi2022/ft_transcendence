import { purgeExpiredSessionsJob } from "../services/sessionService.ts";
import { CLEANUP_INTERVAL_MS } from "../constants/session.ts";
import { processPendingLogs } from "../services/imageCleaningService.ts";
import { cleanupOrphanFiles } from "../services/orphanImageCleanupService.ts";


let isRunning = false;

export const runSessionCleanup = async () => {

    if (isRunning)
        return;

    isRunning = true;

    try {
        try {
            const deletedSessions = await purgeExpiredSessionsJob();

            console.log(
                `[SessionCleanup] Cleanup completed: ${deletedSessions.count} expired sessions removed.`
            );
        } catch (error) {
            console.error("[SessionCleanup] Session cleanup failed:", error);
        }

        try {
            const fileResult = await processPendingLogs();

            console.log(
                `[SessionCleanup] Files: ${fileResult.cleaned} cleaned, ` +
                `${fileResult.failed} failed, ` +
                `${fileResult.blocked} blocked, ` +
                `${fileResult.skipped} skipped`
            );
        } catch (error) {
            console.error("[SessionCleanup] Image log cleanup failed:", error);
        }

        try {
            const orphanFiles = await cleanupOrphanFiles();

            console.log(
                `[SessionCleanup] Orphan Files: ${orphanFiles.deleted} deleted, ` +
                `${orphanFiles.failed} failed, ` +
                `${orphanFiles.skipped} skipped ` +
                `${orphanFiles.scanned} scanned`
            );
        } catch (error) {
            console.error("[SessionCleanup] Orphan file cleanup failed:", error);
        }

    } finally {
        isRunning = false;
    }
};

export const startSessionCleanUp = (intervalMS = CLEANUP_INTERVAL_MS) => {
    void runSessionCleanup();

    const timer = setInterval(() => {
        void runSessionCleanup();
    }, intervalMS);

    timer.unref();
};

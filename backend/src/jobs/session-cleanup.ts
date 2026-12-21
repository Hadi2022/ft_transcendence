import { purgeExpiredSessionsJob } from "../services/sessionService.ts";
import { CLEANUP_INTERVAL_MS } from "../constants/session.ts";
import { processPendingLogs } from "../services/imageCleaningService.ts";
import { cleanupOrphanImages } from "../services/orphanImageCleanupService.ts";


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
            const imageResult = await processPendingLogs();

            console.log(
                `[SessionCleanup] Images: ${imageResult.cleaned} cleaned, ` +
                `${imageResult.failed} failed, ` +
                `${imageResult.blocked} blocked, ` +
                `${imageResult.skipped} skipped`
            );
        } catch (error) {
            console.error("[SessionCleanup] Image log cleanup failed:", error);
        }

        try {
            const orphanImages = await cleanupOrphanImages();

            console.log(
                `[SessionCleanup] Orphan Images: ${orphanImages.deleted} deleted, ` +
                `${orphanImages.failed} failed, ` +
                `${orphanImages.skipped} skipped` +
                `${orphanImages.scanned} scanned`
            );
        } catch (error) {
            console.error("[SessionCleanup] Orphan image cleanup failed:", error);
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

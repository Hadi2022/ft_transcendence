import { unlink } from "node:fs/promises";
import path from "node:path";
import { InternalError } from "../errors/HttpErrors.ts";

 export async function deleteStoredFile(
    storageDirectory: string,
    filename: string,
    fileType: 'image' | 'text'
): Promise<void> {

    const filePath = path.join(storageDirectory, filename);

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
            message: `Failed to delete ${fileType} file`,
        });
    }
}
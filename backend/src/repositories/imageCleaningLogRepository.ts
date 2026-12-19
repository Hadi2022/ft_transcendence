import { prisma } from "../db/prisma/prisma.ts";
import type { CleaningStatus } from "@prisma/client";

export type CleaningLogStatus = CleaningStatus;
export type NewImageCleaningLogData = {
    id: string;
    pathToFile: string;
    directory: string;
    status: CleaningLogStatus;
    lastError: string | null;

};

export type ImageCleaningLog = {
    id: string;
    pathToFile: string;
    directory: string;
    status: CleaningLogStatus;
    lastError: string | null;
    createdAt: Date;
    updatedAt: Date;
};


export async function createCleaniongLog(
    _data: NewImageCleaningLogData
): Promise<ImageCleaningLog> {

    try{
        const log = await prisma.imageCleaningLog.create({
            data: _data
        });
        return log;
    }catch(error){
        console.error("Error creating image cleaning log:", error);
        throw error;
    }


}
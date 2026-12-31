
import { z } from "zod";
import { chatErrors } from "../error-codes/SocketErrors.ts";

export const messageContentField = z.string(chatErrors.invalid)
    .trim()
    .min(1, chatErrors.invalid)
    .max(200, chatErrors.tooLong)

export const messageSchema = z.object({
    to: z.uuid(chatErrors.invalid).toLowerCase(),
    content: messageContentField,
})
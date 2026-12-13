import { z } from "zod";
import { ErrorDetails as E } from '@transcendence/shared/errors/error-details'

export const idParamSchema = z.object({ id: z.uuid(E.INVALID_UUID) });
export const orderSchema = z.enum(['asc', 'desc'], E.INVALID_ORDER);


const unsignedIntParam = (defaultValue: number) =>
  z
    .string()
    .regex(/^\d+$/, E.INVALID_VALUE)
    .transform(Number)
    .default(defaultValue)

const limitParam = unsignedIntParam(20).pipe(z.number().min(1).max(100))
const offsetParam = unsignedIntParam(0).pipe(z.number().int().min(0).max(2147483647))
const userIdParamSchema = z.uuid(E.INVALID_UUID).optional()

export const queryParamsPaginationSchema = z.object({
  limit:limitParam,
	offset:offsetParam,
}).strict()

export const queryParamsSchema = z.object({
	limit:limitParam,
	offset:offsetParam,
	userId:userIdParamSchema,
}).strict()

const isoDateSchema = z.iso.datetime({
    offset: true,
}).transform((value) => new Date(value));

const orderBySchema = z.enum(['created_at', 'username'], E.INVALID_ORDER_BY)

export const queryParamsSearchUserSchema = z.object({
	q: z.string().trim().max(100).optional(),
	createdFrom: isoDateSchema.optional(),
	createdTo: isoDateSchema.optional(),
	order: orderSchema.optional(),
	order_by: orderBySchema.optional(),
	limit: limitParam,
	offset: offsetParam,
})

export const queryParamsSearchPostSchema = queryParamsSearchUserSchema.extend({
	userId: userIdParamSchema,
	order_by: z.enum(['created_at']).optional(),
}).strict()
import { Prisma } from '@prisma/client'
import { prisma } from '../db/prisma/prisma.ts'
import { RecordNotFoundError, UniqueConstraintError } from '../errors/RepositoryErrors.ts'
import type { LikeKey } from '../types/like.ts'

export const create = async (data: LikeKey) => {
	try {
		return await prisma.postLike.create({
			data
		})
	} catch (err) {
		if (err instanceof Prisma.PrismaClientKnownRequestError) {
			if (err.code === 'P2002')
				throw new UniqueConstraintError()
			if (err.code === 'P2003')
				throw new RecordNotFoundError()
		}
		throw err
	}
}

export const deleteByLikeKey = async (likeKey: LikeKey) => {
	try {
		return await prisma.postLike.delete({
			where: {
				postId_userId: likeKey
			}
		})
	} catch (err) {
		if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2025')
			throw new RecordNotFoundError()
		throw err
	}
}

export const countPostLikes = (postId: string) => {
	return prisma.postLike.count({
		where: {
			postId
		}
	})
}

export const findByLikeKey = (likeKey: LikeKey) => {
	return prisma.postLike.findUnique({
		where: {
			postId_userId: likeKey
		}
	})
}
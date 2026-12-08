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

export const likePost = async (postId: string, userId: string) => {
	for (let attempt = 0; ; attempt++) {
		try {
			return await prisma.$transaction(async (tx) => {
				const post = await tx.post.findUnique({
					where: { id: postId },
					select: { id: true }
				})
				if (!post)
					throw new RecordNotFoundError()				
				const create = await tx.postLike.createMany({
						data: { postId, userId },
						skipDuplicates: true
					})
				const likeCount = await tx.postLike.count({ where: { postId } })
				return { likeCount, likedByMe: true, created: create.count > 0 }
			}, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable })
		}catch (error) {
			if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2034' && attempt < 4) {
				await new Promise(resolve => setTimeout(resolve, 10 * (attempt + 1)))
				continue
			}
			if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2003')
				throw new RecordNotFoundError()
			throw error
		}
	}
}


export const unLikePost = async (postId: string, userId: string) => {
	for (let attempt = 0; ; attempt++) {
		try {
			return await prisma.$transaction(async (tx) => {
				const post = await tx.post.findUnique({
					where: { id: postId },
					select: { id: true }
				})
				if (!post)
					throw new RecordNotFoundError()

				const unLiked =  await tx.postLike.deleteMany({
						where: { postId, userId }
					})
				const likeCount = await tx.postLike.count({ where: { postId } })

				return { likeCount, likedByMe: false }
			}, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable })
		} catch (error) {
			if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2034' && attempt < 4) {
				await new Promise(resolve => setTimeout(resolve, 10 * (attempt + 1)))
				continue
			}
			if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2003')
				throw new RecordNotFoundError()
			throw error
		}
	}
}

export const findByLikeKey = (likeKey: LikeKey) => {
	return prisma.postLike.findUnique({
		where: {
			postId_userId: likeKey
		}
	})
}
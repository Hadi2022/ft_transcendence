import { prisma } from '../db/prisma/prisma.ts';
import type { NewPostData, Post, PostDelete, ListPostsResult } from '../types/post.ts';
import { Prisma } from '@prisma/client';
import { userProfileOmit } from './userRepository.ts';
import { GenericConstraintError, RecordNotFoundError } from '../errors/RepositoryErrors.ts';
import type { searchSortedListParams } from '../types/query.ts';

/** Includes interaction counts and the viewer's like status. */
const interactionInfoInclude = (userId: string) => ({
    _count: {
        select: {
            likes: true,
            comments: true
        }
    },
    likes: {
        where: { userId },
        select: { userId: true },
        take: 1
    }
});

/** Maps internal interaction data to the public post representation. */
const withInteractionInfo = <T extends {
    _count: {
        likes: number;
        comments: number;
    };
    likes: { userId: string }[];
}>(post: T) => {
    const { _count, likes, ...postData } = post;

    return {
        ...postData,
        likeCount: _count.likes,
        likedByMe: likes.length > 0,
        commentCount: _count.comments
    };
};

export async function createPost(
    _data: NewPostData
): Promise<Post> {
    try {
        const post = await prisma.post.create({
            data: {
                userId: _data.userId,
                multimediaUrl: _data.multimediaUrl,
                thumbnailUrl: _data.thumbnailUrl,
                caption: _data.caption ?? null,
                originalFileName: _data.originalFileName ?? null,
                mediaType: _data.mediaType,  
            },
            include: {
                user: {
                    omit: userProfileOmit
                },
                ...interactionInfoInclude(_data.userId)
            }
        });
        return withInteractionInfo(post);
    } catch (error: unknown) {
        if (error instanceof Prisma.PrismaClientKnownRequestError) {
            if (error.code === 'P2003')
                throw new RecordNotFoundError('User not found');
            else if (error.code === 'P2025')
                throw new RecordNotFoundError();
        }
        throw error;
    }
}

export async function deletePost(
    _idPost: string,
    _idUser: string
): Promise<PostDelete> {
    try {
        const deletedPost = await prisma.post.delete({
            where: { id: _idPost, userId: _idUser },
            select: {
                id: true,
                userId: true,
                multimediaUrl: true,
                thumbnailUrl: true,
                originalFileName: true,
                mediaType: true
            }
        });
        return deletedPost;
    } catch (error: unknown) {
        if (error instanceof Prisma.PrismaClientKnownRequestError) {
            if (error.code === 'P2025') {
                throw new RecordNotFoundError();
            } // foreign key constraint
            if (error.code === 'P2003') {
                throw new GenericConstraintError(error.message);
            }
        }
        throw error;
    }
}

export async function getPostById(
    _idPost: string
): Promise<PostDelete | null> {
    return await prisma.post.findUnique({
        where: { id: _idPost },
        select: {
            id: true,
            userId: true,
            multimediaUrl: true,
            thumbnailUrl: true,
            originalFileName: true,
            mediaType: true
        }
    });
}

export async function getPublicPostById(
    id: string,
    viewerId: string
): Promise<Post | null> {
    const post = await prisma.post.findUnique({
        where: { id },
        include: {
            user: {
                omit: userProfileOmit
            },
            ...interactionInfoInclude(viewerId)
        }
    });
    return post ? withInteractionInfo(post) : null;
}

export async function updatePost(
    _idPost: string,
    _caption: string | null,
    viewerId: string
): Promise<Post> {
    try {
        const post = await prisma.post.update({
            where: { id: _idPost },
            data: {
                caption: _caption
            },
            include: {
                user: { omit: userProfileOmit },
                ...interactionInfoInclude(viewerId)
            }
        });
        return withInteractionInfo(post);
    } catch (error: unknown) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025')
            throw new RecordNotFoundError('Post not found');
        throw error;
    }
}

export async function listPosts(postParams: searchSortedListParams, viewerId: string): Promise<ListPostsResult> {
     const { q, createdFrom, createdTo, order, order_by, limit, offset, userId } = postParams;
    const searchTerm = q?.trim();
    const where: Prisma.PostWhereInput = {};

    if (userId !== undefined)
        where.userId = userId;

    if (searchTerm) {
        const escapedSearchTerm = searchTerm.replace(/[\\%_]/g, '\\$&');
        where.caption = {
            contains: escapedSearchTerm,
            mode: 'insensitive',
        };
    }
    if (createdFrom || createdTo) {
        where.createdAt = {
            ...(createdFrom && { gte: createdFrom }),
            ...(createdTo && { lt: createdTo }),
        };
    }
    const orderByClause: Prisma.PostOrderByWithRelationInput[] = [
        order_by === 'createdAt'
            ? { createdAt: order ?? 'desc' }
            : { createdAt: order ?? 'desc' },
        { id: order ?? 'desc' },
    ];

    const [data, total] = await Promise.all([
        prisma.post.findMany({
            where,
            orderBy: orderByClause,
            take: limit,
            skip: offset,
            include: {
                user: {
                    omit: userProfileOmit
                },
                ...interactionInfoInclude(viewerId)
            }
        }),
        prisma.post.count({
            where
        })
    ]);

    return { data: data.map(withInteractionInfo), pagination: { total } };
}

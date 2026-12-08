import { Prisma } from "@prisma/client";
import type { Comment, CommentData, ListCommentsResult } from "../types/comments.ts";
import { GenericConstraintError, RecordNotFoundError } from "../errors/RepositoryErrors.ts";
import { userProfileOmit } from "./userRepository.ts";
import { prisma } from "../db/prisma/prisma.ts";


export const createComment = async (
        commentData: CommentData
): Promise<Comment> => {
    try{
        const comment = await prisma.comment.create({
            data: {
                postId: commentData.postId, 
                userId: commentData.userId,
                content: commentData.content
            },
            include: {
                user: {
                    omit: userProfileOmit
                }
            }
        });
        return comment;
    }catch (error: unknown) {
        if (error instanceof Prisma.PrismaClientKnownRequestError) {
            if (error.code === 'P2003')
                throw new RecordNotFoundError('User or Post not found');
            else if (error.code === 'P2025')
                throw new RecordNotFoundError();
        }
        throw error;
    }
}

export const deleteComment = async (
    deteteCommentData: { commentId: string, userId: string, postId: string }
): Promise<Comment> => {
    try{
        const comment = await prisma.comment.delete({
            where: {
                id: deteteCommentData.commentId,
                userId: deteteCommentData.userId,
                postId: deteteCommentData.postId
            },
            include: {
                user: {
                    omit: userProfileOmit
                }
            }
        });
        return comment;
    } catch (error: unknown) {
        if (error instanceof Prisma.PrismaClientKnownRequestError) {
            if (error.code === 'P2003')
                throw new RecordNotFoundError('User or Post not found');
            else if (error.code === 'P2025')
                throw new GenericConstraintError(error.message);
        }
        throw error;
    }
}

export const getCommentById = async (
    commentId: string
): Promise<Comment | null> => {
    
    return await prisma.comment.findUnique({
        where: { id: commentId },
        include: {
            user: {
                omit: userProfileOmit
            }
        }
    });
}

export const getCommentsByPostId = async (
    postId: string,
    limit: number,
    offset: number  
): Promise<ListCommentsResult> => {

    const where: Prisma.CommentWhereInput = {
        postId: postId
    };
    const [data, count] = await Promise.all([
        prisma.comment.findMany({
            where,
            orderBy: [
                { createdAt: 'asc' },
                { id: 'asc' }
            ],
            take: limit,
            skip: offset,
            select: {
                id: true,
                postId: true,
                userId: true,
                content: true,
                createdAt: true,
                user: {
                    omit: userProfileOmit 
                }
            }
        }),
        prisma.comment.count({
            where
        })
    ]);
    return {
        data: data.map((comment) => ({
            id: comment.id,
            postId: comment.postId,
            userId: comment.userId,
            content: comment.content,
            createdAt: comment.createdAt,
            user: comment.user
        })),
        pagination: {total: count}
    };
}
       

 

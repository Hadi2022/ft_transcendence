import * as commentRepository from '../repositories/commentRepository.ts'
import * as postRepository from '../repositories/postRepository.ts'
import {
    CommentNotFoundError,
    ForbiddenAccessCommentError
} from '../errors/commentErrors.ts'
import { PostNotFoundError } from '../errors/postErrors.ts'
import { RecordNotFoundError } from '../errors/RepositoryErrors.ts'
import type {
    Comment,
    PublicComment,
    PublicCommentList
} from '../types/comments.ts'


const ensurePostExists = async (postId: string): Promise<void> => {
    const post = await postRepository.getPostById(postId)

    if (!post)
        throw new PostNotFoundError('Post not found')
}


const toPublicComment = (comment: Comment): PublicComment => {
    return {
        id: comment.id,
        postId: comment.postId,
        content: comment.content,
        createdAt: comment.createdAt.toISOString(),
        author: comment.user
    }
}


export const createComment = async (
    postId: string,
    userId: string,
    content: string
): Promise<PublicComment> => {

    await ensurePostExists(postId)

    try {
        const comment = await commentRepository.createComment({
            postId,
            userId,
            content
        })

        return toPublicComment(comment)

    } catch (error) {
        if (error instanceof RecordNotFoundError)
            throw new PostNotFoundError('User or post not found')

        throw error;
    }
}


export const getComments = async (
    postId: string,
    limit: number,
    offset: number
): Promise<PublicCommentList> => {

    await ensurePostExists(postId)

    const result = await commentRepository.getCommentsByPostId(
        postId,
        limit,
        offset
    )

    return {
        comments: result.data.map(toPublicComment),
        total: result.pagination.total,
        limit,
        offset
    }
}


export const deleteComment = async (
    postId: string,
    commentId: string,
    userId: string
): Promise<void> => {

    await ensurePostExists(postId);

    const comment = await commentRepository.getCommentById(
        commentId,
        postId
    )

    if (!comment)
        throw new CommentNotFoundError()

    if (comment.userId !== userId)
        throw new ForbiddenAccessCommentError()

    try {
        await commentRepository.deleteComment({
            postId,
            commentId,
            userId
        })

    } catch (error) {
        if (error instanceof RecordNotFoundError)
            throw new CommentNotFoundError();

        throw error
    }
}

import * as postRepository from '../repositories/postRepository.ts';
import { PostNotFoundError, ForbiddenAccessPostError, InternalPostError } from '../errors/postErrors.ts';
import { deleteImage, saveImage } from '../utils/imageStorage.ts';
import { RecordNotFoundError } from '../errors/RepositoryErrors.ts';
import type { ListPostsResult, Post, PostUpload, UpdatePostData } from '../types/post.ts';
import { type ImageDirectory, type ValidatedImage, type ValidatedText } from '../types/image.ts';
import { validateImage } from '../utils/imageValidation.ts';
import { UserNotFoundError } from '../errors/userErrors.ts';
import * as postLikeRepository from '../repositories/postLikeRepository.ts';
import * as imageCleaningLogService from './imageCleaningLogService.ts';
import type { MediaType } from '@prisma/client';
import { deleteText, saveText } from '../utils/txtStorage.ts';
import { validateText } from '../utils/txtValidations.ts';

interface queryParamsPosts {
	q?: string | undefined,
	createdFrom?: Date | undefined,
	createdTo?: Date | undefined,
	order?: 'asc' | 'desc' | undefined,
	order_by?: 'createdAt' | 'username' | undefined,
	limit: number,
	offset: number,
	userId?: string | undefined
}

export const getPostById = async (postId: string) => {
	return postRepository.getPostById(postId);
}

export const getPublicPostById = async (postId: string, viewerId: string) => {
	return postRepository.getPublicPostById(postId, viewerId);
}

export const getPosts = async (
	params: queryParamsPosts, viewerId: string): Promise<ListPostsResult> => {

	return await postRepository.listPosts(params, viewerId)
}

const rollbackImage = (
	imageUrl: string,
	lastError: string
): Promise<void> => {
	return rollbackFile(imageUrl, lastError, deleteImage);
};

const rollbackText = (
	textUrl: string,
	lastError: string
): Promise<void> => {
	return rollbackFile(textUrl, lastError, deleteText);
};

const rollbackFile = async (
	fileUrl: string,
	lastError: string,
	deleteOperation: (url: string, directory: ImageDirectory) => Promise<void>
): Promise<void> => {

	if (!fileUrl)
		return;

	try {
		await deleteOperation(fileUrl, 'posts');
	} catch (error) {
		console.error(`Failed to delete file during rollback: ${fileUrl}`, error);

		try {
			await imageCleaningLogService.createLog({
				pathToFile: fileUrl,
				directory: 'posts',
				status: 'failed',
				lastError
			});
		} catch (logError) {
			console.error(
				`Failed to register file cleaning log: ${fileUrl}`,
				logError
			);
		}
	}
};

export const createPost = async (
    postData: PostUpload,
    userId: string,
    caption: string | null,
): Promise<Post> => {

    let multimediaUrl = '';
    let thumbnailUrl: string | null = null;
    let mediaType: MediaType;
    let originalFileName: string | null = null;
	let uploadedMediaType: MediaType | null = null;

    try {

        if (postData.type === 'image') {

            const validatedImage = await validateImage(
                postData.buffer,
                'image'
            );
            uploadedMediaType = 'IMAGE';
            mediaType = 'IMAGE';

            multimediaUrl = await saveImage(
                validatedImage,
                'posts',
                { width: 1080, height: 1350, quality: 80 }
            );

            thumbnailUrl = await saveImage(
                validatedImage,
                'posts',
                { width: 300, height: 300, quality: 75 }
            );

        } else if (postData.type === 'text') {

            const validatedText = await validateText(
                postData.buffer,
                'text'
            );
            uploadedMediaType = 'TEXT';
            mediaType = 'TEXT';
            originalFileName = postData.originalFileName;

            multimediaUrl = await saveText(
                validatedText,
                'posts'
            );

        } else {

            throw new InternalPostError({
                message: 'Unsupported media type',
                details: 'This media type is not supported for post creation.',
            });
        }

        return await postRepository.createPost({
            userId,
            multimediaUrl,
            thumbnailUrl,
            caption,
            mediaType,
            originalFileName
        });

    } catch (error) {

        if (uploadedMediaType === 'IMAGE') {

            if (multimediaUrl) {
                await rollbackImage(
                    multimediaUrl,
                    'Failed to roll back post image.'
                );
            }

            if (thumbnailUrl) {
                await rollbackImage(
                    thumbnailUrl,
                    'Failed to roll back post thumbnail.'
                );
            }

        } else if (uploadedMediaType === 'TEXT' && multimediaUrl) {

            await rollbackText(
                multimediaUrl,
                'Failed to roll back post text file.'
            );
        }

        if (error instanceof RecordNotFoundError) {
            throw new UserNotFoundError(error.message);
        }

        throw error;
    }
};


export const deletePost = async (
    postId: string,
    userId: string
) => {

    let deletedPost

    try {
        deletedPost = await postRepository.deletePost(postId, userId);
    } catch (error) {
        if (error instanceof RecordNotFoundError) {
            throw new PostNotFoundError('Post not found')
        }
        throw error
    }

    if (deletedPost.mediaType === 'TEXT') {
        await rollbackFile(
            deletedPost.multimediaUrl,
            'Failed to delete post text file.',
            deleteText
        )
    } else {
        await rollbackFile(
            deletedPost.multimediaUrl,
            'Failed to delete post image.',
            deleteImage
        )

        if (deletedPost.thumbnailUrl) {
            await rollbackFile(
                deletedPost.thumbnailUrl,
                'Failed to delete post thumbnail.',
                deleteImage
            );
        }
    }
}

export const updatePost = async (postId: string, userId: string, data: UpdatePostData) => {

	const post = await getPostById(postId)
	if (!post) {
		throw new PostNotFoundError("Post not found.");
	}
	if (userId != post.userId) {
		throw new ForbiddenAccessPostError('Only the author of the post can edit it.')
	}

	try {
		return await postRepository.updatePost(postId, data.caption, userId);
	} catch (error) {
		if (error instanceof RecordNotFoundError) {
			throw new PostNotFoundError('Post not found');
		}
		throw error;

	}

}

export const likePost = async (postId: string, userId: string) => {
	try {
		const result = await postLikeRepository.likePost(postId, userId)
		return { likeCount: result.likeCount, likedByMe: true, created: result.created }
	} catch (error) {
		if (error instanceof RecordNotFoundError) {
			throw new PostNotFoundError('Post not found');
		}
		throw error;
	}
}

export const unLikePost = async (postId: string, userId: string) => {
	try {
		const result = await postLikeRepository.unLikePost(postId, userId)
		return { likeCount: result.likeCount, likedByMe: false }
	} catch (error) {
		if (error instanceof RecordNotFoundError) {
			throw new PostNotFoundError('Post not found');
		}
		throw error;
	}
}
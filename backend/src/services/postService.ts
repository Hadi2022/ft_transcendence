import * as postRepository from '../repositories/postRepository.ts';
import { PostNotFoundError, ForbiddenAccessPostError, InternalPostError } from '../errors/postErrors.ts';
import { deleteImage, saveImage } from '../utils/imageStorage.ts';
import { RecordNotFoundError } from '../errors/RepositoryErrors.ts';
import type { ListPostsResult, Post, PostUpload, UpdatePostData } from '../types/post.ts';
import { type ValidatedImage, type ValidatedText } from '../types/image.ts';
import { validateImage, validateText } from '../utils/imageValidation.ts';
import { UserNotFoundError } from '../errors/userErrors.ts';
import * as postLikeRepository from '../repositories/postLikeRepository.ts';
import * as imageCleaningLogService from './imageCleaningLogService.ts';
import type { MediaType } from '@prisma/client';
import { saveText } from '../utils/txtStorage.ts';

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


const rollbackImage = async (
	imageUrl: string,
	lastError: string
): Promise<void> => {
	if (!imageUrl)
		return

	try {
		await deleteImage(imageUrl, 'posts');
	} catch (error) {
		console.error(`Failed to delete image during rollback: ${imageUrl}`, error)

		try {
			await imageCleaningLogService.createLog({
				pathToFile: imageUrl,
				directory: 'posts',
				status: 'failed',
				lastError
			})
		} catch (logError) {
			console.error(
				`Failed to register image cleaning log: ${imageUrl}`,
				logError
			)
		}
	}
}




export const createPost = async (
	postData: PostUpload,
	userId: string,
	caption: string | null,
): Promise<Post> => {

	let validatedImage: ValidatedImage;
	let validatedText: ValidatedText;
	let mediaType: MediaType;
	let originalFileName: string | null = null;
	if (postData.type === 'image') {
		validatedImage = await validateImage(postData.buffer, 'image');
		mediaType = 'IMAGE';
	} else if (postData.type === 'text') {
		validatedText = await validateText(postData.buffer, 'text');
		mediaType = 'TEXT';
		originalFileName = postData.originalFileName;
	} else {
		throw new InternalPostError({
			message: 'Unsupported media type',
			details: `This media type is not supported for post creation.`,
		});
	}


	let multimediaUrl = ''
	let thumbnailUrl = ''

	try {
		if (mediaType === 'IMAGE') {
			multimediaUrl = await saveImage(
				validatedImage!,
				'posts',
				{ width: 1080, height: 1350, quality: 80 }
			)

			thumbnailUrl = await saveImage(
				validatedImage!,
				'posts',
				{ width: 300, height: 300, quality: 75 }
			)
		}else if (mediaType === 'TEXT') {
			multimediaUrl = await saveText(
				validatedText!,
				'posts',
			)
		}

		return await postRepository.createPost({
			userId,
			multimediaUrl,
			thumbnailUrl,
			caption,
			mediaType,
			originalFileName
		})

	} catch (error) {

		await rollbackImage(
			multimediaUrl,
			'Failed to roll back post image.'
		)

		await rollbackImage(
			thumbnailUrl,
			'Failed to roll back post thumbnail.'
		)

		if (error instanceof RecordNotFoundError)
			throw new UserNotFoundError(error.message);

		throw error
	}
}


export const deletePost = async (postId: string, userId: string) => {

	let deletedPost;
	try {
		deletedPost = await postRepository.deletePost(postId, userId);
	} catch (error) {
		if (error instanceof RecordNotFoundError) {
			throw new PostNotFoundError('Post not found');
		}
		throw error;
	}

	try {
		await deleteImage(deletedPost.multimediaUrl, 'posts')
	} catch (error) {
		try {
			await imageCleaningLogService.createLog({
				pathToFile: deletedPost.multimediaUrl,
				directory: 'posts',
				status: 'failed',
				lastError: 'Failed to delete post image.'
			});
		} catch (error) {
			console.error('Failed to create cleaning log for failed post deletion:', error);
		}
		console.error('Deletion failed for image: ', {
			multimediaUrl: deletedPost.multimediaUrl,
			postId,
		})
	}
	const thumbnailUrl = deletedPost.thumbnailUrl;
	if (thumbnailUrl) {
		try {
			await deleteImage(thumbnailUrl, 'posts')
		} catch (error) {
			try {
				await imageCleaningLogService.createLog({
					pathToFile: thumbnailUrl,
					directory: 'posts',
					status: 'failed',
					lastError: 'Failed to delete post thumbnail.'
				});
			} catch (error) {
				console.error('Failed to create cleaning log for failed post thumbnail deletion:', error);
			}
			console.error('Deletion failed for image: ', {
				thumbnailUrl,
				postId,
			})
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
import * as postRepository from '../repositories/postRepository.ts';
import { PostNotFoundError, ForbiddenAccessPostError, InternalPostError } from '../errors/postErrors.ts';
import { deleteImage, saveImage } from '../utils/imageStorage.ts';
import { RecordNotFoundError } from '../errors/RepositoryErrors.ts';
import type { ListPostsResult, Post, UpdatePostData } from '../types/post.ts';
import { type ValidatedImage } from '../types/image.ts';
import { validateImage } from '../utils/imageValidation.ts';
import { UserNotFoundError } from '../errors/userErrors.ts';
import * as postLikeRepository from '../repositories/postLikeRepository.ts';
import * as imageCleaningService from './imageCleaningService.ts';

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

export const createPost = async (
	userId: string,
	imageBuffer: Buffer,
	caption: string | null = null): Promise<Post> => {

	const validatedImage: ValidatedImage = await validateImage(imageBuffer, 'image');

	let multimediaUrl: string = '';
	let thumbnailUrl: string = '';

	try {
		multimediaUrl = await saveImage(validatedImage, 'posts', { width: 1080, height: 1350, quality: 80 });
		thumbnailUrl = await saveImage(validatedImage, 'posts', { width: 300, height: 300, quality: 75 });
		return await postRepository.createPost({
			userId,
			multimediaUrl,
			thumbnailUrl,
			caption
		})
	} catch (error) {
		try {
			if (multimediaUrl)
				await deleteImage(multimediaUrl, 'posts');
		} catch (error) {
			imageCleaningService.createLog({
				pathToFile: multimediaUrl,
				directory: 'posts',
				status: 'failed',
				lastError: 'Failed to roll back post image.'
			});
			throw new InternalPostError({
				message: 'Failed to roll back post image',
				details: 'Registered cleaning log for failed image.',
				filePath: multimediaUrl
			});
		} finally {
			try {
				if (thumbnailUrl)
					await deleteImage(thumbnailUrl, 'posts');
			} catch (error) {
				imageCleaningService.createLog({
					pathToFile: thumbnailUrl,
					directory: 'posts',
					status: 'failed',
					lastError: 'Failed to roll back post thumbnail.'
				});
				throw new InternalPostError({
					message: 'Failed to roll back post image',
					details: 'Registered cleaning log for failed thumbnail.',
					filePath: thumbnailUrl
				});
			}
		}
		if (error instanceof RecordNotFoundError)
			throw new UserNotFoundError(error.message);

		throw error;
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
			await imageCleaningService.createLog({
				pathToFile: deletedPost.multimediaUrl,
				directory: 'posts',
				status: 'failed',
				lastError: 'Failed to delete post image.'
			});
		} catch (error) {
			console.error('Failed to create cleaning log for failed post deletion:', error);
		}
		try {
			await imageCleaningService.createLog({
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
				await imageCleaningService.createLog({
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
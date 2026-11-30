import * as postRepository from '../repositories/postRepository.ts';
import { PostNotFoundError, ForbiddenAccessPostError, InternalPostError, ConflictPostError, BadRequestPostsError } from '../errors/postErrors.ts';
import { deleteImage, getStorageDirectory, saveImage } from '../utils/imageStorage.ts';
import path from 'node:path';
import { promises as fs } from 'fs';
import { UPLOAD_PUBLIC_PATH } from '../constants/imageUpload.ts';
import { RecordNotFoundError } from '../errors/RepositoryErrors.ts';
import type { ListPostsResult, Post, UpdatePostData } from '../types/post.ts';
import type { ValidatedImage } from '../types/image.ts';
import { validateImage } from '../utils/imageValidation.ts';
import { UserNotFoundError } from '../errors/userErrors.ts';

const IMAGE_FILENAME_PATTERN =
	/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.(jpg|png|webp)$/

interface queryParamsPosts {
	limit: number ,
	offset: number,
	userId?: string | undefined
}

export const getPostById = async (postId: string) => {
	return postRepository.getPostById(postId);
}

export const getPublicPostById = async (postId: string) => {
	return postRepository.getPublicPostById(postId);
}

export const getPosts = async (
	params: queryParamsPosts) : Promise<ListPostsResult> =>{

	return await postRepository.listPosts(params)
}

export const createPost = async (
	userId: string,
	imageBuffer: Buffer,
	caption: string | null = null): Promise<Post> => {

	const validatedImage: ValidatedImage = await validateImage(imageBuffer, 'image');

	const multimediaUrl = await saveImage(validatedImage, 'posts');

	try {
		return await postRepository.createPost({
			userId,
			multimediaUrl,
			caption
		})
	} catch (error) {
		try {
			await deleteImage(multimediaUrl, 'posts');
		} catch (error) {
			throw new InternalPostError({
				message: 'Failed to roll back post image',
				details: 'The image must be deleted manually.',
				filePath: multimediaUrl
			});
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
	}
	catch (err) {
		console.log('Deletion failed for image: ', {
			multimediaUrl: deletedPost.multimediaUrl, 
			postId,
		})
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
		return await postRepository.updatePost(postId, data.caption);
	} catch (error) {
        if (error instanceof RecordNotFoundError) {
            throw new PostNotFoundError('Post not found');
        }
		throw error;

	}

}

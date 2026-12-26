import { idParamSchema, queryParamsSearchPostSchema } from "@transcendence/shared/schemas/common";
import type { Response } from "express";
import type { AuthenticatedRequest } from "../types/express/Request.js";
import { BadRequestError, ForbiddenError, NotFoundError } from "../errors/HttpErrors.ts";
import { ErrorCodes } from "@transcendence/shared/errors/error-codes";
import { formatZodErrors } from "../utils/zod.ts";
import * as postService from '../services/postService.ts'
import { ForbiddenAccessPostError, PostNotFoundError } from "../errors/postErrors.ts";
import { updatePostSchema, uploadPostSchema } from "@transcendence/shared/schemas/post";
import { ErrorDetails } from "@transcendence/shared/errors/error-details";
import type { PostUpload } from "../types/post.ts";
import { ALLOWED_TEXT_MIME, ORIGINAL_FILE_NAME_MAX_LENGTH } from "../constants/imageUpload.ts";
import { FileNameTooLongError } from "../errors/fileTxtError.ts";


const deletePost = async (
	req: AuthenticatedRequest,
	res: Response) => {

	const parsedIdPost = idParamSchema.safeParse(req.params)
	if (!parsedIdPost.success)
		throw new BadRequestError({
			code: ErrorCodes.VALIDATION_ERROR,
			message: 'Invalid UUID in route parameter',
			details: formatZodErrors(parsedIdPost.error),
		})

	try {
		await postService.deletePost(parsedIdPost.data.id, req.user.id);
		return res.status(204).send();
	} catch (error) {
		if (error instanceof PostNotFoundError)
			throw new NotFoundError({ message: error.message })

		throw error;
	}

}

const updatePost = async (
	req: AuthenticatedRequest,
	res: Response) => {

	const parsedIdPost = idParamSchema.safeParse(req.params)
	if (!parsedIdPost.success)
		throw new BadRequestError({
			code: ErrorCodes.VALIDATION_ERROR,
			message: 'Invalid UUID in route parameter',
			details: formatZodErrors(parsedIdPost.error),
		})

	const captionParse = updatePostSchema.safeParse(req.body);
	if (!captionParse.success)
		throw new BadRequestError({
			code: ErrorCodes.VALIDATION_ERROR,
			message: 'Input contains invalid fields',
			details: formatZodErrors(captionParse.error),
		})

	try {
		const updatedPost = await postService.updatePost(parsedIdPost.data.id, req.user.id, captionParse.data);
		return res.status(200).json({
			data: updatedPost
		});

	} catch (error) {
		if (error instanceof ForbiddenAccessPostError)
			throw new ForbiddenError({ message: error.message })
		else if (error instanceof PostNotFoundError)
			throw new NotFoundError({ message: error.message })

		throw error;
	}
}

const uploadPost = async (req: AuthenticatedRequest, res: Response) => {

    const userId = req.user.id;

    const dataPostParsed = uploadPostSchema.safeParse(req.body);

    if (!dataPostParsed.success)
        throw new BadRequestError({
            code: ErrorCodes.VALIDATION_ERROR,
            message: 'Caption malformed',
            details: formatZodErrors(dataPostParsed.error),
        });

    const file = req.file;

    if (!file) {
        throw new BadRequestError({
            code: ErrorCodes.BAD_REQUEST,
            message: 'Image or text is required.'
        });
    }

    let postUpload: PostUpload;

    if (file.mimetype === ALLOWED_TEXT_MIME) {
		if (file.originalname.length > ORIGINAL_FILE_NAME_MAX_LENGTH) {
			throw new FileNameTooLongError('file');
		}
        postUpload = {
            type: 'text',
            buffer: file.buffer,
            originalFileName: file.originalname
        };
    } else {
        postUpload = {
            type: 'image',
            buffer: file.buffer
        };
    }

    const postCreated = await postService.createPost(
        postUpload,
        userId,
        dataPostParsed.data.caption ?? null,
    );

    return res.status(201).json({
        data: postCreated
    });
};

const getPostById = async (req: AuthenticatedRequest, res: Response) => {

	const parsedIdPost = idParamSchema.safeParse(req.params)
	if (!parsedIdPost.success)
		throw new BadRequestError({
			code: ErrorCodes.VALIDATION_ERROR,
			message: 'Invalid UUID in route parameter',
			details: formatZodErrors(parsedIdPost.error),
		})
	try {
		const post = await postService.getPublicPostById(parsedIdPost.data.id, req.user.id)
		if (!post)
			throw new NotFoundError({
				message: 'Post not found',
				code: ErrorCodes.NOT_FOUND,
			})
		return res.status(200).json({
			data: post
		})
	} catch (error) {
		throw error;
	}

}

const getPosts = async (req: AuthenticatedRequest, res: Response) => {

	const parsed = queryParamsSearchPostSchema.safeParse(req.query)
	if (!parsed.success)
		throw new BadRequestError({
			code: ErrorCodes.VALIDATION_ERROR,
			message: 'Invalid post query parameters',
			details: formatZodErrors(parsed.error),
		})
	if (parsed.data.createdFrom && parsed.data.createdTo && parsed.data.createdFrom >= parsed.data.createdTo)
		throw new BadRequestError({
			code: ErrorCodes.VALIDATION_ERROR,
			message: 'Invalid query parameters',
			details: {
				createdFrom: ErrorDetails.INVALID_VALUE,
				createdTo: ErrorDetails.INVALID_VALUE
			}
		})
	const { data, pagination } = await postService.getPosts({
		...parsed.data,
		order_by: parsed.data.order_by === 'created_at' ? 'createdAt' : parsed.data.order_by
	}, req.user.id)
	return res.status(200).json({ data, pagination })
}

const likePost = async (req: AuthenticatedRequest, res: Response) => {
	const parsedIdPost = idParamSchema.safeParse(req.params)
	if (!parsedIdPost.success)
		throw new BadRequestError({
			code: ErrorCodes.VALIDATION_ERROR,
			message: 'Invalid UUID in route parameter',
			details: formatZodErrors(parsedIdPost.error),
		})

	let likedPost;
	try {
		likedPost = await postService.likePost(parsedIdPost.data.id, req.user.id)
	} catch (error) {
		if (error instanceof PostNotFoundError)
			throw new NotFoundError({ message: error.message })

		throw error;
	}

	if (likedPost.created)
		return res.status(201).json(
			{
				data:
					{ likeCount: likedPost.likeCount, likedByMe: likedPost.likedByMe }
			}
		)
	else
		return res.status(200).json(
			{
				data:
					{ likeCount: likedPost.likeCount, likedByMe: likedPost.likedByMe }
			}
		)

}

const unLikePost = async (req: AuthenticatedRequest, res: Response) => {
	const parsedIdPost = idParamSchema.safeParse(req.params)
	if (!parsedIdPost.success)
		throw new BadRequestError({
			code: ErrorCodes.VALIDATION_ERROR,
			message: 'Invalid UUID in route parameter',
			details: formatZodErrors(parsedIdPost.error),
		})

	try {
		const unlikedPost = await postService.unLikePost(parsedIdPost.data.id, req.user.id)
		return res.status(200).json({
			data: { likeCount: unlikedPost.likeCount, likedByMe: unlikedPost.likedByMe }
		})
	} catch (error) {
		if (error instanceof PostNotFoundError)
			throw new NotFoundError({ message: "Liked post not found" })

		throw error
	}
}

export { deletePost, uploadPost, updatePost, getPostById, getPosts, likePost, unLikePost }

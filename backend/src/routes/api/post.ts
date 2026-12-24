import express from 'express'
import { requireAuth } from '../../middleware/auth.ts'
import { deletePost, getPostById, getPosts, likePost, unLikePost, updatePost, uploadPost } from '../../controllers/postController.ts'
import { authed } from '../../utils/authed.ts'
import { imageUpload } from '../../middleware/imageUpload.ts'
import { POST_MAX_SIZE } from '../../constants/imageUpload.ts'
import {
    createComment,
    getComments,
    deleteComment
} from '../../controllers/commentController.ts'
import { postUpload } from '../../middleware/postUpload.ts'

const router = express.Router()

router.delete(
	'/:id',
	requireAuth,
	authed(deletePost)
)

router.patch(
	'/:id',
	requireAuth,
	authed(updatePost)
)

router.get(
	'/:id',
	requireAuth,
	authed(getPostById)
)

router.get(
	'/',
	requireAuth,
	authed(getPosts)
)

router.post(
	'/',
	requireAuth,
	postUpload,
	authed(uploadPost)
)

router.post(
	'/:id/likes',
	requireAuth,
	authed(likePost)
)

router.delete(
	'/:id/likes',
	requireAuth,
	authed(unLikePost)
)

router.post(
    '/:id/comments',
    requireAuth,
    authed(createComment)
)

router.get(
    '/:id/comments',
    requireAuth,
    authed(getComments)
)

router.delete(
    '/:id/comments/:commentId',
    requireAuth,
    authed(deleteComment)
)

export default router

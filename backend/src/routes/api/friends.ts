import express from 'express'
import { requireAuth } from '../../middleware/auth.ts'
import { authed } from '../../utils/authed.ts'
import { getFriends, deleteFriendById } from '../../controllers/friendController.ts'


const router = express.Router()

router.get('/', requireAuth, authed(getFriends))
router.delete('/:id', requireAuth, authed(deleteFriendById))

export default router

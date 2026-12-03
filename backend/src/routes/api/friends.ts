import express from 'express'
import { requireAuth } from '../../middleware/auth.ts'
import { authed } from '../../utils/authed.ts'
import { getFriends, deleteFriend } from '../../controllers/friendController.ts'


const router = express.Router()

router.get('/', requireAuth, authed(getFriends))
router.delete('/:id', requireAuth, authed(deleteFriend))

export default router

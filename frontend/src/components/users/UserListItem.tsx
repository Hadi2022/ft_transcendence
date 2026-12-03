import type { ReactNode } from "react"
import type { UserProfile } from "../../services/auth"
import { Link } from "react-router"
import UserAvatar from "../posts/UserAvatar"

type UserListItemProp = {
    user: UserProfile
    actions?: ReactNode
    avatarBadge?: ReactNode
}

export default function UserListItem({ user, actions, avatarBadge }: UserListItemProp) {
    return (
        <li className="flex items-center gap-3 py-3">
            <Link to={`/users/${user.username}`}
                    className="flex min-w-0 flex-1 items-center gap-3 hover:opacity-80 transition-opacity">

                <div className="relative shrink-0">
                    <UserAvatar src={user.avatarUrl} className="size-12" />
                    { avatarBadge }
                </div>
                
                <div className="min-w-0">
                    <p className="truncate font-semibold">{ user.username }</p>
                    { user.name && (
                        <p className="truncate text-sm text-soft-text">{ user.name }</p>
                    )}
                </div>
            </Link>
            { actions }
        </li>
    )
}
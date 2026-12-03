import { useTranslation } from "react-i18next";
import FriendsList from "./components/FriendsList";

export default function FriendsPage() {
    
    const { t } = useTranslation()

    return (
        <div className="mx-auto flex w-full max-w-lg flex-col gap-4">
            <h2 className="text-2xl font-semibold">{ t("friends.title") }</h2>
            <FriendsList />
        </div>
    )
}

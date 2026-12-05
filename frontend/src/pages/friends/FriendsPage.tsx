import { useTranslation } from "react-i18next";
import FriendsList from "./components/FriendsList";
import { useState } from "react";
import FriendRequestsList from "./components/FriendRequestsList";

export default function FriendsPage() {
    
    const { t } = useTranslation()
    const [friendsVersion, setFriendsVersion] = useState(0)

    return (
        <div className="mx-auto flex w-full max-w-lg flex-col gap-4">
            <h2 className="text-2xl font-semibold">{ t("friends.title") }</h2>
            
            <section className="flex flex-col gap-2">
                <h3 className="text-lg font-semibold">
                    { t("friends.requests.title") }
                </h3>
                <FriendRequestsList onAccepted={() => setFriendsVersion(v => v + 1)} />
            </section>

            <hr className="border-soft-text/20" />
            
            <FriendsList key={friendsVersion}/>
        </div>
    )
}

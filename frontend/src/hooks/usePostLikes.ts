import { useContext } from "react";
import { PostLikesContext } from "../contexts/PostLikesContext";

export function usePostLikes() {
    const context = useContext(PostLikesContext)

    if (context === null)
        throw new Error("usePostLikes must be used within a PostLikesProvider")

    return context
}
import { useContext } from "react";
import { PostCommentCountsContext } from "../contexts/PostCommentCountsContext"

export function usePostCommentCounts() {
    const context = useContext(PostCommentCountsContext)

    if (context === null)
        throw new Error("usePostCommentCounts must be used within a PostCommentCountsProvider")

    return context
}
import type { UserProfile } from "../types/user.ts";

/** Internal comment representation returned by the repository. */
export type Comment = {
    id: string;
    postId: string;
    userId: string;
    content: string;
    createdAt: Date;
    user: UserProfile;
}

/** Paginated comment collection returned by the repository. */
export type ListCommentsResult = {
    data: Comment[];
    pagination: {
        total: number;
    };
}

/** Data required to create a new comment in the repository. */
export type CommentData = {
    postId: string;
    userId: string;
    content: string;
}

/** Public comment representation exposed through the API. */
export type PublicComment = {
    id: string;
    postId: string;
    content: string;
    createdAt: string;
    author: UserProfile;
}

/** Paginated public comment collection exposed through the API. */
export type PublicCommentList = {
    comments: PublicComment[];
    total: number;
    limit: number;
    offset: number;
}

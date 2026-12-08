import type { UserProfile } from "../types/user.ts";


export type Comment = {
    id: string;
    postId: string;
    userId: string;
    content: string;
    createdAt: Date;
    user: UserProfile;
}

export type ListCommentsResult = {
    data: Comment[];
    pagination: {
        total: number;
    };
}

export type CommentData = {
    postId: string;
    userId: string;
    content: string;
}
import type { UserProfile } from "./user.ts"

export type NewPostData = {
    userId: string
	multimediaUrl: string
    thumbnailUrl: string | null
    caption: string | null
}

export type Post = {
    id : string;
    userId : string;
    multimediaUrl : string;
    thumbnailUrl : string | null;
    caption : string|null;
    createdAt : Date;
    updatedAt : Date;
    user:UserProfile;
    likeCount: number;
    likedByMe: boolean | null;
    commentCount: number;
}

export type PostDelete = Omit<Post,
    'caption'   |
    'createdAt' |
    'updatedAt' |
    'user' |
    'likeCount' |
    'likedByMe' |
    'commentCount'
>

export type UpdatePostData = {
    caption: string | null
}

export type ListPostsResult = {
    data: Post[];
    pagination:{
        total: number;
    }

}

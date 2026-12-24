import type { UserProfile } from "./user.ts"
import type {MediaType } from '@prisma/client'

export type NewPostData = {
    userId: string
	multimediaUrl: string
    thumbnailUrl: string | null
    caption: string | null
    originalFileName: string | null
    mediaType: MediaType
}

export type Post = {
    id : string;
    userId : string;
    multimediaUrl : string;
    thumbnailUrl : string | null;
    originalFileName: string | null;
    caption : string|null;
    createdAt : Date;
    updatedAt : Date;
    user:UserProfile;
    likeCount: number;
    likedByMe: boolean | null;
    commentCount: number;
    mediaType: MediaType;
}

export type PostDelete = Omit<Post,
    'caption'   |
    'createdAt' |
    'updatedAt' |
    'user' |
    'likeCount' |
    'likedByMe' |
    'commentCount' |
    'originalFileName' |
    'mediaType'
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

export type PostUpload =
    | {
        type: 'image';
        buffer: Buffer;
    }
    | {
        type: 'text';
        buffer: Buffer;
        originalFileName: string;
    };
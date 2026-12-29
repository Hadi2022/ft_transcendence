export class CommentNotFoundError extends Error {
    constructor(message = 'Comment not found') {
        super(message);
        this.name = 'CommentNotFoundError'
    }
}

export class ForbiddenAccessCommentError extends Error {
    constructor(message = 'Only the author can delete this comment') {
        super(message)
        this.name = 'ForbiddenAccessCommentError'
    }
}

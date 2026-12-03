import { prisma } from '../db/prisma/prisma.ts';
import type { Friend, FriendRelation, FriendshipStatus, ListFriendsResult } from '../types/friend.ts';
import { UniqueConstraintError, GenericConstraintError, RecordNotFoundError } from '../errors/RepositoryErrors.ts';
import { Prisma } from '@prisma/client';
import type { ListParams, Order } from '../types/query.ts';
import { userProfileOmit } from './userRepository.ts';
import { PrismaClientKnownRequestError } from '@prisma/client/runtime/client';

export const create = async (data: FriendRelation) => {
    let friend;

    try {
        friend = await prisma.friend.create({
            data
        });
    } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code == 'P2002')
            throw new UniqueConstraintError('Friend status exists');
        else if (error instanceof Prisma.PrismaClientKnownRequestError && error.code == 'P2004')
            throw new GenericConstraintError('Constraint violation');

        throw error;
    }

    return friend;
};

export const findManyPendingByReceiver = async (receiver: string) => {
    const order: Order = 'desc';

    return prisma.friend.findMany({
        where: {
            receiverId: receiver,
            status: 'pending',
        },
        orderBy: [{ createdAt: order }],
        include: {
            sender: {
                omit: userProfileOmit
            },
        },
    });
};

export const findManyAcceptedById = async (userId: string) => {
    const order: Order = 'desc';

    return prisma.friend.findMany({
        where: {
            status: 'accepted',
            OR: [
                {
                    senderId: userId,
                },
                {
                    receiverId: userId,
                },
            ]
        },
        orderBy: [{ createdAt: order }],
    });
};

export const getFriends = async (
    userId: string,
    { limit, offset }: ListParams,
): Promise<ListFriendsResult> => {
    const order: Order = 'desc';

    const where = {
        status: 'accepted',
        OR: [
            { senderId: userId },
            { receiverId: userId },
        ],
    } satisfies Prisma.FriendWhereInput;

    const [rows, total] = await Promise.all([
        prisma.friend.findMany({
            where,
            orderBy: [
                { createdAt: order },
                { id: order },
            ],
            include: {
                sender: {
                    omit: userProfileOmit,
                },
                receiver: {
                    omit: userProfileOmit,
                },
            },
            take: limit,
            skip: offset,
        }),
        prisma.friend.count({ where }),
    ]);

    const data: ListFriendsResult['data'] = rows.map((row) => ({
        friendshipId : row.id,
        user: row.senderId === userId ? row.receiver : row.sender,
    }));

    return {
        data,
        pagination: { total },
    };
};

export const findOpenRequest = async (data: FriendRelation) => {
    return prisma.friend.findUnique({
        where: {
            senderId_receiverId: { ...data },
            status: 'pending',
        }
    });
};

export const findBidirectional = async (data: FriendRelation): Promise<Friend | null> => {
    return await prisma.friend.findUnique({
        where: {
            senderId_receiverId: { ...data },
        }
    }) ?? await prisma.friend.findUnique({
        where: {
            senderId_receiverId: { senderId: data.receiverId, receiverId: data.senderId },
        }
    });
};

export const findAcceptedBidirectional = async (data: FriendRelation): Promise<Friend | null> => {
    return await prisma.friend.findUnique({
        where: {
            senderId_receiverId: { ...data },
            status: 'accepted',
        }
    }) ?? await prisma.friend.findUnique({
        where: {
            senderId_receiverId: { senderId: data.receiverId, receiverId: data.senderId },
            status: 'accepted',
        }
    });
};

export const updateStatus = async (id: string, status: FriendshipStatus): Promise<Friend> => {
    return prisma.friend.update({
        where: {
            id: id,
        },
        data: {
            status
        }
    });
};

export const deletePendingReceivedRequest = async (
    requestId: string,
    receiverId: string
): Promise<boolean> => {
    const result = await prisma.friend.deleteMany({
        where: {
            id: requestId,
            receiverId,
            status: 'pending'
        }
    });

    return result.count > 0;
};

export const acceptPendingReceivedRequest = async (
    requestId: string,
    receiverId: string
): Promise<Friend | null> => {
    const result = await prisma.friend.updateMany({
        where: {
            id: requestId,
            receiverId,
            status: 'pending'
        },
        data: {
            status: 'accepted'
        }
    });

    if (result.count === 0)
        return null;

    return prisma.friend.findUnique({
        where: {
            id: requestId
        }
    });
};

export const deleteFriendById = async (friendshipId: string, userId: string) => {

    try {
        const result = await prisma.friend.delete({
            where: {
                id: friendshipId,
                status: 'accepted',
                OR: [
                    { senderId: userId },
                    { receiverId: userId }
                ]
            }
        });
        
        return result;

    } catch (error) {
        if (error instanceof PrismaClientKnownRequestError && error.code == 'P2025')
            throw new RecordNotFoundError()
        throw error
    }
}
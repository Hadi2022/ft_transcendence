import { Prisma } from '@prisma/client';
import { prisma } from '../db/prisma/prisma.ts';
import type { NewUserData, UpdateUserData, User, UserProfile, OwnProfile, NewUserDataGoogle, UserSearchParams, ListUsersResult } from '../types/user.ts';
import { UniqueConstraintError, RecordNotFoundError } from '../errors/RepositoryErrors.ts';
import { generateBaseUsername } from '../utils/username.ts';

export const ownProfileOmit = {
    googleId: true,
    passwordHash: true,
    updatedAt: true,
} satisfies Prisma.UserOmit;

export const userProfileOmit = {
    ...ownProfileOmit,
    email: true,
} satisfies Prisma.UserOmit;

export async function findMany(userSearchParams: UserSearchParams): Promise<ListUsersResult> {
    const { q, createdFrom, createdTo, order, order_by, limit, offset } = userSearchParams;
    const searchTerm = q?.trim();
    const where: Prisma.UserWhereInput = {};
    if (searchTerm) {
        const escapedSearchTerm = searchTerm.replace(/[\\%_]/g, '\\$&');
        where.username = {
            contains: escapedSearchTerm,
            mode: 'insensitive',
        };
    }
    if (createdFrom || createdTo) {
        where.createdAt = {
            ...(createdFrom && { gte: createdFrom }),
            ...(createdTo && { lt: createdTo }),
        };
    }
    const orderByClause: Prisma.UserOrderByWithRelationInput[] = [
        order_by === 'username'
            ? { username: order ?? 'desc' }
            : { createdAt: order ?? 'desc' },
        { id: order ?? 'desc' },
    ];
    const [data, total] = await Promise.all([
        prisma.user.findMany({
            where,
            orderBy: orderByClause,
            take: limit,
            skip: offset,
            omit: userProfileOmit
        }),
        prisma.user.count({ where })
    ]);
    return { data, pagination: { total } };
}
        

export async function findByEmail(
    _email: string
): Promise<User | null> {
    const user = await prisma.user.findUnique(
        {
            where: { email: _email },
        }
    );
    return user;
}

export async function findById(
    _id: string
): Promise<User | null> {
    const user = await prisma.user.findUnique(
        {
            where: { id: _id },
        }
    );
    return user;
}

export async function findProfileById(
    _id: string
): Promise<UserProfile | null> {
    const user = await prisma.user.findUnique(
        {
            where: { id: _id },
            omit: userProfileOmit
        }
    );
    return user;
}

export async function findProfileByUsername(
    _username: string
): Promise<UserProfile | null> {
    const user = await prisma.user.findUnique(
        {
            where: { username: _username },
            omit: userProfileOmit
        }
    );
    return user;
}

export async function findOwnProfileById(
    _id: string
): Promise<OwnProfile | null> {
    const user = await prisma.user.findUnique(
        {
            where: { id: _id },
            omit: ownProfileOmit
        }
    );
    return user;
}

export async function createUser(
    _data: NewUserData
): Promise<UserProfile> {
    try {
        const user = await prisma.user.create({
            data: {
                username: _data.username,
                email: _data.email,
                passwordHash: _data.passwordHash
            },
            omit: userProfileOmit
        });
        return user;
    } catch (error: unknown) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code == 'P2002') {
            const target = (error.message as string);
            if (target.includes('users_email_key')) {
                throw new UniqueConstraintError('Unique constraint violation: record already exists', 'email');
            }
            if (target.includes('users_username_key')) {
                throw new UniqueConstraintError('Unique constraint violation: record already exists', 'username');
            }
        }
        throw error;
    }
}

export async function updateUser(
    _id: string,
    _data: UpdateUserData
): Promise<OwnProfile> {
    try {
        return await prisma.user.update({
            where: { id: _id },
            // Omit undefined fields to satisfy Prisma's strict optional property types.
            data: {
                ...(_data.name !== undefined && { name: _data.name }),
                ...(_data.biography !== undefined && { biography: _data.biography }),
            },
            omit: ownProfileOmit
        });
    } catch (error: any) {
        if (
            error instanceof Prisma.PrismaClientKnownRequestError &&
            error.code === 'P2025'
        ) {
            throw new RecordNotFoundError('User not found');
        }

        throw error;
    }
}

export async function findUserByGoogleId(
    _googleId: string
): Promise<UserProfile | null> {
    const user = await prisma.user.findUnique(
        {
            where: { googleId: _googleId },
            omit: userProfileOmit
        }
    );
    return user;
}

export async function createGoogleUser(
    _data: NewUserDataGoogle
): Promise<UserProfile | null> {
    const username_base = generateBaseUsername();

    let randomSuffix = 0;
    let attemps = 0;
    let limit = 15;
    let username_atempt = username_base;
    while (attemps < limit) {
        let check = await prisma.user.findUnique({
            where: { username: username_atempt }
        });
        if (check != null) {
            randomSuffix = Math.floor(1000 + Math.random() * 9000); // 4 random digits
            username_atempt = `${username_base}_${randomSuffix}`;
            attemps++;
        } else
            break;
    }
    if (attemps == 15)
        throw new UniqueConstraintError('A unique username could not be generated after several attempts due to high concurrency.', 'username');

    while (attemps < limit) {
        try {
            const user = await prisma.user.create({
                data: {
                    username: username_atempt,
                    email: _data.email,
                    passwordHash: _data.passwordHash,
                    googleId: _data.googleId,
                    isVerified: true,
                    name: _data.name,
                    avatarUrl: null,
                },
                omit: userProfileOmit
            });
            return user;
        } catch (error: unknown) {
            if (error instanceof Prisma.PrismaClientKnownRequestError && error.code == 'P2002') {
                const target = error.message as string;

                if (target.includes('users_email_key'))
                    throw new UniqueConstraintError('Unique constraint violation: record already exists', 'email');

                if (target.includes('googleId') || target.includes('users_google_id_key')) {
                    const existingUser = await findUserByGoogleId(_data.googleId);
                    if (existingUser)
                        return existingUser;
                    throw error;
                }

                if (target.includes('username') || target.includes('users_username_key')) {
                    randomSuffix = Math.floor(1000 + Math.random() * 9000);
                    username_atempt = `${username_base}_${randomSuffix}`;
                    attemps++;
                    continue;
                }
            }
            throw error;
        }
    }

    throw new UniqueConstraintError(
        'A unique username could not be generated after several attempts.', 'username'
    );
}

export async function updateUserAvatarUrl(id: string, oldAvatarUrl: string | null, avatarUrl: string | null) {
    return prisma.user.updateMany({
        where: {
            id,
            avatarUrl: oldAvatarUrl,
        },
        data: {
            avatarUrl
        }
    });
}

import { and, desc, eq, ilike, inArray, isNull, ne, or, sql } from 'drizzle-orm';
import { db } from './index.ts';
import {
  appSettings,
  blocks,
  callLogs,
  comments,
  conversationMembers,
  conversations,
  follows,
  messages,
  notifications,
  postLikes,
  posts,
  reports,
  socialUsers,
} from './schema.ts';

const DB_ERROR_MSG = 'Database query failed. Please try again later.';

export type SocialUserRow = typeof socialUsers.$inferSelect;

export interface PublicSocialUser {
  id: number;
  username: string;
  displayName: string;
  bio: string;
  avatarUrl: string;
  isPrivate: boolean;
  showOnline: boolean;
  lastActiveAt: string;
  followersCount?: number;
  followingCount?: number;
  postsCount?: number;
  isFollowing?: boolean;
  isBlocked?: boolean;
}

function toPublicUser(u: SocialUserRow): PublicSocialUser {
  return {
    id: u.id,
    username: u.username,
    displayName: u.displayName,
    bio: u.bio,
    avatarUrl: u.avatarUrl,
    isPrivate: u.isPrivate,
    showOnline: u.showOnline,
    lastActiveAt: u.lastActiveAt.toISOString(),
  };
}

function sanitizeUsernameSeed(raw: string): string {
  const cleaned = raw
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '')
    .slice(0, 18);
  return cleaned.length >= 3 ? cleaned : 'player3x';
}

export async function getSetting(key: string): Promise<string | null> {
  try {
    const [row] = await db.select().from(appSettings).where(eq(appSettings.key, key)).limit(1);
    return row ? row.value : null;
  } catch (error) {
    console.error('Database getSetting failed:', error);
    throw new Error(DB_ERROR_MSG, { cause: error });
  }
}

export async function setSettingIfAbsent(key: string, value: string): Promise<boolean> {
  try {
    const inserted = await db
      .insert(appSettings)
      .values({ key, value })
      .onConflictDoNothing({ target: appSettings.key })
      .returning();
    return inserted.length > 0;
  } catch (error) {
    console.error('Database setSettingIfAbsent failed:', error);
    throw new Error(DB_ERROR_MSG, { cause: error });
  }
}

export async function getOrCreateSocialUser(
  uid: string,
  email: string,
  displayNameHint?: string,
  avatarHint?: string,
): Promise<SocialUserRow> {
  try {
    const [existing] = await db
      .select()
      .from(socialUsers)
      .where(eq(socialUsers.uid, uid))
      .limit(1);
    if (existing) {
      const [updated] = await db
        .update(socialUsers)
        .set({ email, lastActiveAt: new Date() })
        .where(eq(socialUsers.id, existing.id))
        .returning();
      return updated;
    }

    const emailPrefix = email.split('@')[0] || 'player';
    const base = sanitizeUsernameSeed(displayNameHint || emailPrefix);
    const displayName = (displayNameHint || emailPrefix).trim().slice(0, 50) || base;
    const safeAvatar =
      avatarHint && /^https:\/\//i.test(avatarHint) ? avatarHint.slice(0, 500) : '';

    for (let attempt = 0; attempt < 6; attempt++) {
      const suffix = attempt === 0 ? '' : `${Math.floor(100 + Math.random() * 9000)}`;
      const candidate = `${base.slice(0, 24 - suffix.length)}${suffix}`;
      const inserted = await db
        .insert(socialUsers)
        .values({
          uid,
          email,
          username: candidate,
          displayName,
          avatarUrl: safeAvatar,
          lastActiveAt: new Date(),
        })
        .onConflictDoNothing()
        .returning();
      if (inserted[0]) return inserted[0];

      const [recheck] = await db
        .select()
        .from(socialUsers)
        .where(eq(socialUsers.uid, uid))
        .limit(1);
      if (recheck) return recheck;
    }

    const fallback = `u_${Date.now().toString(36)}_${Math.floor(Math.random() * 999)}`;
    const [created] = await db
      .insert(socialUsers)
      .values({
        uid,
        email,
        username: fallback.slice(0, 24),
        displayName,
        avatarUrl: safeAvatar,
        lastActiveAt: new Date(),
      })
      .returning();
    return created;
  } catch (error) {
    console.error('Database getOrCreateSocialUser failed:', error);
    throw new Error(DB_ERROR_MSG, { cause: error });
  }
}

export async function updateLastActive(userId: number): Promise<void> {
  try {
    await db
      .update(socialUsers)
      .set({ lastActiveAt: new Date() })
      .where(eq(socialUsers.id, userId));
  } catch (error) {
    console.error('Database updateLastActive failed:', error);
  }
}

export async function getSocialUserById(userId: number): Promise<SocialUserRow | null> {
  try {
    const [row] = await db.select().from(socialUsers).where(eq(socialUsers.id, userId)).limit(1);
    return row ?? null;
  } catch (error) {
    console.error('Database getSocialUserById failed:', error);
    throw new Error(DB_ERROR_MSG, { cause: error });
  }
}

export async function updateSocialProfile(
  userId: number,
  patch: {
    username?: string;
    displayName?: string;
    bio?: string;
    avatarUrl?: string;
    isPrivate?: boolean;
    showOnline?: boolean;
  },
): Promise<{ user?: PublicSocialUser; conflict?: boolean }> {
  try {
    if (patch.username) {
      const [taken] = await db
        .select({ id: socialUsers.id })
        .from(socialUsers)
        .where(and(eq(socialUsers.username, patch.username), ne(socialUsers.id, userId)))
        .limit(1);
      if (taken) return { conflict: true };
    }

    const updateSet: Partial<typeof socialUsers.$inferInsert> = {};
    if (patch.username !== undefined) updateSet.username = patch.username;
    if (patch.displayName !== undefined) updateSet.displayName = patch.displayName;
    if (patch.bio !== undefined) updateSet.bio = patch.bio;
    if (patch.avatarUrl !== undefined) updateSet.avatarUrl = patch.avatarUrl;
    if (patch.isPrivate !== undefined) updateSet.isPrivate = patch.isPrivate;
    if (patch.showOnline !== undefined) updateSet.showOnline = patch.showOnline;

    if (Object.keys(updateSet).length === 0) {
      const existing = await getSocialUserById(userId);
      return existing ? { user: toPublicUser(existing) } : {};
    }

    const [updated] = await db
      .update(socialUsers)
      .set(updateSet)
      .where(eq(socialUsers.id, userId))
      .returning();
    return { user: toPublicUser(updated) };
  } catch (error) {
    console.error('Database updateSocialProfile failed:', error);
    throw new Error(DB_ERROR_MSG, { cause: error });
  }
}

export async function getBlockedRelations(userId: number): Promise<Set<number>> {
  try {
    const rows = await db
      .select({ blockerId: blocks.blockerId, blockedId: blocks.blockedId })
      .from(blocks)
      .where(or(eq(blocks.blockerId, userId), eq(blocks.blockedId, userId)));
    const set = new Set<number>();
    for (const r of rows) {
      if (r.blockerId !== userId) set.add(r.blockerId);
      if (r.blockedId !== userId) set.add(r.blockedId);
    }
    return set;
  } catch (error) {
    console.error('Database getBlockedRelations failed:', error);
    throw new Error(DB_ERROR_MSG, { cause: error });
  }
}

export async function getBlockedUsersList(userId: number): Promise<PublicSocialUser[]> {
  try {
    const rows = await db
      .select({ user: socialUsers })
      .from(blocks)
      .innerJoin(socialUsers, eq(blocks.blockedId, socialUsers.id))
      .where(eq(blocks.blockerId, userId));
    return rows.map((r) => toPublicUser(r.user));
  } catch (error) {
    console.error('Database getBlockedUsersList failed:', error);
    throw new Error(DB_ERROR_MSG, { cause: error });
  }
}

export async function setBlock(blockerId: number, blockedId: number, shouldBlock: boolean) {
  try {
    if (shouldBlock) {
      await db.insert(blocks).values({ blockerId, blockedId }).onConflictDoNothing();
      await db
        .delete(follows)
        .where(
          or(
            and(eq(follows.followerId, blockerId), eq(follows.followingId, blockedId)),
            and(eq(follows.followerId, blockedId), eq(follows.followingId, blockerId)),
          ),
        );
    } else {
      await db
        .delete(blocks)
        .where(and(eq(blocks.blockerId, blockerId), eq(blocks.blockedId, blockedId)));
    }
  } catch (error) {
    console.error('Database setBlock failed:', error);
    throw new Error(DB_ERROR_MSG, { cause: error });
  }
}

export async function createReport(
  reporterId: number,
  reason: string,
  targetUserId?: number,
  postId?: number,
) {
  try {
    const [row] = await db
      .insert(reports)
      .values({
        reporterId,
        targetUserId: targetUserId ?? null,
        postId: postId ?? null,
        reason,
      })
      .returning();
    return row;
  } catch (error) {
    console.error('Database createReport failed:', error);
    throw new Error(DB_ERROR_MSG, { cause: error });
  }
}

export async function getUserProfileWithCounts(
  viewerId: number,
  target: SocialUserRow,
): Promise<PublicSocialUser> {
  try {
    const [{ cnt: followersCount }] = await db
      .select({ cnt: sql<number>`count(*)::int` })
      .from(follows)
      .where(eq(follows.followingId, target.id));
    const [{ cnt: followingCount }] = await db
      .select({ cnt: sql<number>`count(*)::int` })
      .from(follows)
      .where(eq(follows.followerId, target.id));
    const [{ cnt: postsCount }] = await db
      .select({ cnt: sql<number>`count(*)::int` })
      .from(posts)
      .where(eq(posts.authorId, target.id));

    const [followRow] = await db
      .select()
      .from(follows)
      .where(and(eq(follows.followerId, viewerId), eq(follows.followingId, target.id)))
      .limit(1);

    const [blockRow] = await db
      .select()
      .from(blocks)
      .where(and(eq(blocks.blockerId, viewerId), eq(blocks.blockedId, target.id)))
      .limit(1);

    return {
      ...toPublicUser(target),
      followersCount,
      followingCount,
      postsCount,
      isFollowing: Boolean(followRow),
      isBlocked: Boolean(blockRow),
    };
  } catch (error) {
    console.error('Database getUserProfileWithCounts failed:', error);
    throw new Error(DB_ERROR_MSG, { cause: error });
  }
}

export async function getUserByUsername(username: string): Promise<SocialUserRow | null> {
  try {
    const [row] = await db
      .select()
      .from(socialUsers)
      .where(eq(socialUsers.username, username.toLowerCase()))
      .limit(1);
    return row ?? null;
  } catch (error) {
    console.error('Database getUserByUsername failed:', error);
    throw new Error(DB_ERROR_MSG, { cause: error });
  }
}

export async function searchUsers(
  viewerId: number,
  query: string,
  limit = 20,
): Promise<PublicSocialUser[]> {
  try {
    const blocked = await getBlockedRelations(viewerId);
    const pattern = `%${query.trim().slice(0, 50)}%`;
    const rows = query.trim()
      ? await db
          .select()
          .from(socialUsers)
          .where(
            or(ilike(socialUsers.username, pattern), ilike(socialUsers.displayName, pattern)),
          )
          .orderBy(desc(socialUsers.lastActiveAt))
          .limit(limit * 2)
      : await db
          .select()
          .from(socialUsers)
          .orderBy(desc(socialUsers.lastActiveAt))
          .limit(limit * 2);

    const filtered = rows.filter((u) => u.id !== viewerId && !blocked.has(u.id)).slice(0, limit);
    if (filtered.length === 0) return [];

    const myFollows = await db
      .select({ followingId: follows.followingId })
      .from(follows)
      .where(eq(follows.followerId, viewerId));
    const followingSet = new Set(myFollows.map((f) => f.followingId));

    return filtered.map((u) => ({
      ...toPublicUser(u),
      isFollowing: followingSet.has(u.id),
    }));
  } catch (error) {
    console.error('Database searchUsers failed:', error);
    throw new Error(DB_ERROR_MSG, { cause: error });
  }
}

export async function setFollow(followerId: number, followingId: number, shouldFollow: boolean) {
  try {
    if (shouldFollow) {
      const blocked = await getBlockedRelations(followerId);
      if (blocked.has(followingId)) return { blocked: true };
      const inserted = await db
        .insert(follows)
        .values({ followerId, followingId })
        .onConflictDoNothing()
        .returning();
      return { created: inserted.length > 0 };
    }
    await db
      .delete(follows)
      .where(and(eq(follows.followerId, followerId), eq(follows.followingId, followingId)));
    return { created: false };
  } catch (error) {
    console.error('Database setFollow failed:', error);
    throw new Error(DB_ERROR_MSG, { cause: error });
  }
}

export async function createNotification(
  userId: number,
  actorId: number,
  type: 'like' | 'comment' | 'follow' | 'message' | 'call' | 'group_add',
  message: string,
  entityId?: number,
) {
  if (userId === actorId) return null;
  try {
    const [row] = await db
      .insert(notifications)
      .values({
        userId,
        actorId,
        type,
        message: message.slice(0, 240),
        entityId: entityId ?? null,
      })
      .returning();
    return row;
  } catch (error) {
    console.error('Database createNotification failed:', error);
    return null;
  }
}

export async function getNotificationsForUser(userId: number) {
  try {
    const rows = await db
      .select({
        id: notifications.id,
        type: notifications.type,
        entityId: notifications.entityId,
        message: notifications.message,
        isRead: notifications.isRead,
        createdAt: notifications.createdAt,
        actor: {
          id: socialUsers.id,
          username: socialUsers.username,
          displayName: socialUsers.displayName,
          avatarUrl: socialUsers.avatarUrl,
        },
      })
      .from(notifications)
      .innerJoin(socialUsers, eq(notifications.actorId, socialUsers.id))
      .where(eq(notifications.userId, userId))
      .orderBy(desc(notifications.createdAt))
      .limit(50);

    return rows.map((r) => ({
      ...r,
      createdAt: r.createdAt.toISOString(),
    }));
  } catch (error) {
    console.error('Database getNotificationsForUser failed:', error);
    throw new Error(DB_ERROR_MSG, { cause: error });
  }
}

export async function markNotificationsRead(userId: number) {
  try {
    await db
      .update(notifications)
      .set({ isRead: true })
      .where(and(eq(notifications.userId, userId), eq(notifications.isRead, false)));
  } catch (error) {
    console.error('Database markNotificationsRead failed:', error);
    throw new Error(DB_ERROR_MSG, { cause: error });
  }
}

export async function createPost(
  authorId: number,
  content: string,
  mediaUrl: string | null,
  mediaType: 'text' | 'image' | 'video',
) {
  try {
    const [row] = await db
      .insert(posts)
      .values({ authorId, content, mediaUrl, mediaType })
      .returning();
    return row;
  } catch (error) {
    console.error('Database createPost failed:', error);
    throw new Error(DB_ERROR_MSG, { cause: error });
  }
}

export async function getPostById(postId: number) {
  try {
    const [row] = await db.select().from(posts).where(eq(posts.id, postId)).limit(1);
    return row ?? null;
  } catch (error) {
    console.error('Database getPostById failed:', error);
    throw new Error(DB_ERROR_MSG, { cause: error });
  }
}

export async function deletePostOwned(postId: number, userId: number): Promise<boolean> {
  try {
    const deleted = await db
      .delete(posts)
      .where(and(eq(posts.id, postId), eq(posts.authorId, userId)))
      .returning();
    return deleted.length > 0;
  } catch (error) {
    console.error('Database deletePostOwned failed:', error);
    throw new Error(DB_ERROR_MSG, { cause: error });
  }
}

export async function getFeedPosts(
  viewerId: number,
  tab: 'home' | 'explore' | 'user',
  options?: { query?: string; authorId?: number },
) {
  try {
    const blocked = await getBlockedRelations(viewerId);
    const myFollows = await db
      .select({ followingId: follows.followingId })
      .from(follows)
      .where(eq(follows.followerId, viewerId));
    const followingSet = new Set(myFollows.map((f) => f.followingId));

    const q = options?.query?.trim();
    const baseQuery = db
      .select({
        id: posts.id,
        content: posts.content,
        mediaUrl: posts.mediaUrl,
        mediaType: posts.mediaType,
        createdAt: posts.createdAt,
        author: {
          id: socialUsers.id,
          username: socialUsers.username,
          displayName: socialUsers.displayName,
          avatarUrl: socialUsers.avatarUrl,
          isPrivate: socialUsers.isPrivate,
          showOnline: socialUsers.showOnline,
        },
      })
      .from(posts)
      .innerJoin(socialUsers, eq(posts.authorId, socialUsers.id));

    let rows;
    if (tab === 'user' && options?.authorId) {
      rows = await baseQuery
        .where(eq(posts.authorId, options.authorId))
        .orderBy(desc(posts.createdAt))
        .limit(60);
    } else if (q) {
      rows = await baseQuery
        .where(
          or(
            ilike(posts.content, `%${q.slice(0, 60)}%`),
            ilike(socialUsers.username, `%${q.slice(0, 60)}%`),
            ilike(socialUsers.displayName, `%${q.slice(0, 60)}%`),
          ),
        )
        .orderBy(desc(posts.createdAt))
        .limit(60);
    } else {
      rows = await baseQuery.orderBy(desc(posts.createdAt)).limit(80);
    }

    // Filter blocked & private accounts cleanly
    const visible = rows.filter((p) => {
      if (blocked.has(p.author.id)) return false;
      if (p.author.isPrivate && p.author.id !== viewerId && !followingSet.has(p.author.id)) {
        return false;
      }
      if (tab === 'home' && !q) {
        // Show posts from me and accounts I follow; if user follows nobody yet, show public community posts
        if (followingSet.size > 0) {
          return p.author.id === viewerId || followingSet.has(p.author.id);
        }
      }
      return true;
    });

    if (visible.length === 0) return [];
    const postIds = visible.map((p) => p.id);

    const likeCounts = await db
      .select({
        postId: postLikes.postId,
        cnt: sql<number>`count(*)::int`,
      })
      .from(postLikes)
      .where(inArray(postLikes.postId, postIds))
      .groupBy(postLikes.postId);

    const myLikes = await db
      .select({ postId: postLikes.postId })
      .from(postLikes)
      .where(and(inArray(postLikes.postId, postIds), eq(postLikes.userId, viewerId)));

    const commentCounts = await db
      .select({
        postId: comments.postId,
        cnt: sql<number>`count(*)::int`,
      })
      .from(comments)
      .where(inArray(comments.postId, postIds))
      .groupBy(comments.postId);

    const likeMap = new Map(likeCounts.map((l) => [l.postId, l.cnt]));
    const myLikeSet = new Set(myLikes.map((l) => l.postId));
    const commentMap = new Map(commentCounts.map((c) => [c.postId, c.cnt]));

    return visible.map((p) => ({
      id: p.id,
      content: p.content,
      mediaUrl: p.mediaUrl,
      mediaType: p.mediaType,
      createdAt: p.createdAt.toISOString(),
      author: {
        id: p.author.id,
        username: p.author.username,
        displayName: p.author.displayName,
        avatarUrl: p.author.avatarUrl,
        isFollowing: followingSet.has(p.author.id),
      },
      likesCount: likeMap.get(p.id) ?? 0,
      commentsCount: commentMap.get(p.id) ?? 0,
      likedByMe: myLikeSet.has(p.id),
    }));
  } catch (error) {
    console.error('Database getFeedPosts failed:', error);
    throw new Error(DB_ERROR_MSG, { cause: error });
  }
}

export async function togglePostLike(postId: number, userId: number): Promise<{ liked: boolean; likesCount: number }> {
  try {
    const [existing] = await db
      .select()
      .from(postLikes)
      .where(and(eq(postLikes.postId, postId), eq(postLikes.userId, userId)))
      .limit(1);

    let liked = false;
    if (existing) {
      await db
        .delete(postLikes)
        .where(and(eq(postLikes.postId, postId), eq(postLikes.userId, userId)));
      liked = false;
    } else {
      await db.insert(postLikes).values({ postId, userId }).onConflictDoNothing();
      liked = true;
    }

    const [{ cnt }] = await db
      .select({ cnt: sql<number>`count(*)::int` })
      .from(postLikes)
      .where(eq(postLikes.postId, postId));
    return { liked, likesCount: cnt };
  } catch (error) {
    console.error('Database togglePostLike failed:', error);
    throw new Error(DB_ERROR_MSG, { cause: error });
  }
}

export async function getCommentsForPost(postId: number, viewerId: number) {
  try {
    const blocked = await getBlockedRelations(viewerId);
    const rows = await db
      .select({
        id: comments.id,
        content: comments.content,
        createdAt: comments.createdAt,
        author: {
          id: socialUsers.id,
          username: socialUsers.username,
          displayName: socialUsers.displayName,
          avatarUrl: socialUsers.avatarUrl,
        },
      })
      .from(comments)
      .innerJoin(socialUsers, eq(comments.authorId, socialUsers.id))
      .where(eq(comments.postId, postId))
      .orderBy(comments.createdAt)
      .limit(100);

    return rows
      .filter((r) => !blocked.has(r.author.id))
      .map((r) => ({ ...r, createdAt: r.createdAt.toISOString() }));
  } catch (error) {
    console.error('Database getCommentsForPost failed:', error);
    throw new Error(DB_ERROR_MSG, { cause: error });
  }
}

export async function createComment(postId: number, authorId: number, content: string) {
  try {
    const [row] = await db.insert(comments).values({ postId, authorId, content }).returning();
    return row;
  } catch (error) {
    console.error('Database createComment failed:', error);
    throw new Error(DB_ERROR_MSG, { cause: error });
  }
}

// === Conversations, Groups & Messaging ===

export async function isConversationMember(conversationId: number, userId: number): Promise<boolean> {
  try {
    const [row] = await db
      .select()
      .from(conversationMembers)
      .where(
        and(
          eq(conversationMembers.conversationId, conversationId),
          eq(conversationMembers.userId, userId),
        ),
      )
      .limit(1);
    return Boolean(row);
  } catch (error) {
    console.error('Database isConversationMember failed:', error);
    throw new Error(DB_ERROR_MSG, { cause: error });
  }
}

export async function getConversationMemberIds(conversationId: number): Promise<number[]> {
  try {
    const rows = await db
      .select({ userId: conversationMembers.userId })
      .from(conversationMembers)
      .where(eq(conversationMembers.conversationId, conversationId));
    return rows.map((r) => r.userId);
  } catch (error) {
    console.error('Database getConversationMemberIds failed:', error);
    throw new Error(DB_ERROR_MSG, { cause: error });
  }
}

export async function getConversationRole(
  conversationId: number,
  userId: number,
): Promise<string | null> {
  try {
    const [row] = await db
      .select({ role: conversationMembers.role })
      .from(conversationMembers)
      .where(
        and(
          eq(conversationMembers.conversationId, conversationId),
          eq(conversationMembers.userId, userId),
        ),
      )
      .limit(1);
    return row ? row.role : null;
  } catch (error) {
    console.error('Database getConversationRole failed:', error);
    throw new Error(DB_ERROR_MSG, { cause: error });
  }
}

export async function getOrCreateDirectConversation(userA: number, userB: number) {
  try {
    const blocked = await getBlockedRelations(userA);
    if (blocked.has(userB)) return { blocked: true as const };

    const myConvs = await db
      .select({ conversationId: conversationMembers.conversationId })
      .from(conversationMembers)
      .innerJoin(conversations, eq(conversationMembers.conversationId, conversations.id))
      .where(and(eq(conversationMembers.userId, userA), eq(conversations.isGroup, false)));

    if (myConvs.length > 0) {
      const ids = myConvs.map((c) => c.conversationId);
      const [match] = await db
        .select({ conversationId: conversationMembers.conversationId })
        .from(conversationMembers)
        .where(
          and(
            inArray(conversationMembers.conversationId, ids),
            eq(conversationMembers.userId, userB),
          ),
        )
        .limit(1);
      if (match) {
        const [existing] = await db
          .select()
          .from(conversations)
          .where(eq(conversations.id, match.conversationId))
          .limit(1);
        return { conversation: existing };
      }
    }

    const [created] = await db
      .insert(conversations)
      .values({ isGroup: false, createdBy: userA })
      .returning();

    await db.insert(conversationMembers).values([
      { conversationId: created.id, userId: userA, role: 'member' },
      { conversationId: created.id, userId: userB, role: 'member' },
    ]);

    return { conversation: created };
  } catch (error) {
    console.error('Database getOrCreateDirectConversation failed:', error);
    throw new Error(DB_ERROR_MSG, { cause: error });
  }
}

export async function createGroupConversation(
  creatorId: number,
  name: string,
  avatarUrl: string | null,
  memberIds: number[],
) {
  try {
    const blocked = await getBlockedRelations(creatorId);
    const uniqueMembers = Array.from(
      new Set([creatorId, ...memberIds.filter((id) => id !== creatorId && !blocked.has(id))]),
    );

    const [created] = await db
      .insert(conversations)
      .values({ isGroup: true, name: name.slice(0, 60), avatarUrl, createdBy: creatorId })
      .returning();

    await db.insert(conversationMembers).values(
      uniqueMembers.map((userId) => ({
        conversationId: created.id,
        userId,
        role: userId === creatorId ? 'admin' : 'member',
      })),
    );

    return { conversation: created, memberIds: uniqueMembers };
  } catch (error) {
    console.error('Database createGroupConversation failed:', error);
    throw new Error(DB_ERROR_MSG, { cause: error });
  }
}

export async function updateGroupConversation(
  conversationId: number,
  patch: { name?: string; avatarUrl?: string | null },
) {
  try {
    const updateSet: Partial<typeof conversations.$inferInsert> = { updatedAt: new Date() };
    if (patch.name !== undefined) updateSet.name = patch.name.slice(0, 60);
    if (patch.avatarUrl !== undefined) updateSet.avatarUrl = patch.avatarUrl;
    const [updated] = await db
      .update(conversations)
      .set(updateSet)
      .where(and(eq(conversations.id, conversationId), eq(conversations.isGroup, true)))
      .returning();
    return updated ?? null;
  } catch (error) {
    console.error('Database updateGroupConversation failed:', error);
    throw new Error(DB_ERROR_MSG, { cause: error });
  }
}

export async function addGroupMember(conversationId: number, userId: number) {
  try {
    await db
      .insert(conversationMembers)
      .values({ conversationId, userId, role: 'member' })
      .onConflictDoNothing();
  } catch (error) {
    console.error('Database addGroupMember failed:', error);
    throw new Error(DB_ERROR_MSG, { cause: error });
  }
}

export async function removeGroupMember(conversationId: number, userId: number) {
  try {
    await db
      .delete(conversationMembers)
      .where(
        and(
          eq(conversationMembers.conversationId, conversationId),
          eq(conversationMembers.userId, userId),
        ),
      );
  } catch (error) {
    console.error('Database removeGroupMember failed:', error);
    throw new Error(DB_ERROR_MSG, { cause: error });
  }
}

export async function getConversationsForUser(userId: number) {
  try {
    const memberships = await db
      .select({
        conversationId: conversationMembers.conversationId,
        lastReadAt: conversationMembers.lastReadAt,
        role: conversationMembers.role,
      })
      .from(conversationMembers)
      .where(eq(conversationMembers.userId, userId));

    if (memberships.length === 0) return [];
    const convIds = memberships.map((m) => m.conversationId);
    const readMap = new Map(memberships.map((m) => [m.conversationId, m.lastReadAt]));
    const roleMap = new Map(memberships.map((m) => [m.conversationId, m.role]));

    const convRows = await db
      .select()
      .from(conversations)
      .where(inArray(conversations.id, convIds))
      .orderBy(desc(conversations.updatedAt));

    const allMembers = await db
      .select({
        conversationId: conversationMembers.conversationId,
        role: conversationMembers.role,
        user: {
          id: socialUsers.id,
          username: socialUsers.username,
          displayName: socialUsers.displayName,
          avatarUrl: socialUsers.avatarUrl,
          showOnline: socialUsers.showOnline,
          lastActiveAt: socialUsers.lastActiveAt,
        },
      })
      .from(conversationMembers)
      .innerJoin(socialUsers, eq(conversationMembers.userId, socialUsers.id))
      .where(inArray(conversationMembers.conversationId, convIds));

    const membersByConv = new Map<
      number,
      Array<{
        id: number;
        username: string;
        displayName: string;
        avatarUrl: string;
        showOnline: boolean;
        lastActiveAt: string;
        role: string;
      }>
    >();
    for (const m of allMembers) {
      const list = membersByConv.get(m.conversationId) ?? [];
      list.push({
        id: m.user.id,
        username: m.user.username,
        displayName: m.user.displayName,
        avatarUrl: m.user.avatarUrl,
        showOnline: m.user.showOnline,
        lastActiveAt: m.user.lastActiveAt.toISOString(),
        role: m.role,
      });
      membersByConv.set(m.conversationId, list);
    }

    const result = [];
    for (const c of convRows) {
      const [lastMsg] = await db
        .select({
          id: messages.id,
          content: messages.content,
          mediaType: messages.mediaType,
          senderId: messages.senderId,
          deletedAt: messages.deletedAt,
          createdAt: messages.createdAt,
        })
        .from(messages)
        .where(eq(messages.conversationId, c.id))
        .orderBy(desc(messages.createdAt))
        .limit(1);

      const lastReadAt = readMap.get(c.id) ?? new Date(0);
      const [{ cnt: unreadCount }] = await db
        .select({ cnt: sql<number>`count(*)::int` })
        .from(messages)
        .where(
          and(
            eq(messages.conversationId, c.id),
            ne(messages.senderId, userId),
            isNull(messages.deletedAt),
            sql`${messages.createdAt} > ${lastReadAt}`,
          ),
        );

      result.push({
        id: c.id,
        isGroup: c.isGroup,
        name: c.name,
        avatarUrl: c.avatarUrl,
        myRole: roleMap.get(c.id) ?? 'member',
        updatedAt: c.updatedAt.toISOString(),
        members: membersByConv.get(c.id) ?? [],
        unreadCount,
        lastMessage: lastMsg
          ? {
              id: lastMsg.id,
              content: lastMsg.deletedAt ? 'Message deleted' : lastMsg.content,
              mediaType: lastMsg.deletedAt ? 'deleted' : lastMsg.mediaType,
              senderId: lastMsg.senderId,
              createdAt: lastMsg.createdAt.toISOString(),
            }
          : null,
      });
    }

    return result;
  } catch (error) {
    console.error('Database getConversationsForUser failed:', error);
    throw new Error(DB_ERROR_MSG, { cause: error });
  }
}

export async function getMessagesForConversation(conversationId: number, limit = 100) {
  try {
    const rows = await db
      .select({
        id: messages.id,
        conversationId: messages.conversationId,
        senderId: messages.senderId,
        content: messages.content,
        mediaUrl: messages.mediaUrl,
        mediaType: messages.mediaType,
        deletedAt: messages.deletedAt,
        createdAt: messages.createdAt,
        sender: {
          id: socialUsers.id,
          username: socialUsers.username,
          displayName: socialUsers.displayName,
          avatarUrl: socialUsers.avatarUrl,
        },
      })
      .from(messages)
      .innerJoin(socialUsers, eq(messages.senderId, socialUsers.id))
      .where(eq(messages.conversationId, conversationId))
      .orderBy(desc(messages.createdAt))
      .limit(limit);

    return rows.reverse().map((m) => ({
      id: m.id,
      conversationId: m.conversationId,
      senderId: m.senderId,
      content: m.deletedAt ? '' : m.content,
      mediaUrl: m.deletedAt ? null : m.mediaUrl,
      mediaType: m.deletedAt ? 'deleted' : m.mediaType,
      deleted: Boolean(m.deletedAt),
      createdAt: m.createdAt.toISOString(),
      sender: m.sender,
    }));
  } catch (error) {
    console.error('Database getMessagesForConversation failed:', error);
    throw new Error(DB_ERROR_MSG, { cause: error });
  }
}

export async function createMessage(
  conversationId: number,
  senderId: number,
  content: string,
  mediaUrl: string | null,
  mediaType: 'text' | 'image' | 'video',
) {
  try {
    const [msg] = await db
      .insert(messages)
      .values({ conversationId, senderId, content, mediaUrl, mediaType })
      .returning();
    await db
      .update(conversations)
      .set({ updatedAt: new Date() })
      .where(eq(conversations.id, conversationId));
    await db
      .update(conversationMembers)
      .set({ lastReadAt: new Date() })
      .where(
        and(
          eq(conversationMembers.conversationId, conversationId),
          eq(conversationMembers.userId, senderId),
        ),
      );
    return msg;
  } catch (error) {
    console.error('Database createMessage failed:', error);
    throw new Error(DB_ERROR_MSG, { cause: error });
  }
}

export async function softDeleteMessageOwned(messageId: number, senderId: number) {
  try {
    const [updated] = await db
      .update(messages)
      .set({ deletedAt: new Date(), content: '', mediaUrl: null, mediaType: 'deleted' })
      .where(and(eq(messages.id, messageId), eq(messages.senderId, senderId)))
      .returning();
    return updated ?? null;
  } catch (error) {
    console.error('Database softDeleteMessageOwned failed:', error);
    throw new Error(DB_ERROR_MSG, { cause: error });
  }
}

export async function markConversationRead(conversationId: number, userId: number) {
  try {
    await db
      .update(conversationMembers)
      .set({ lastReadAt: new Date() })
      .where(
        and(
          eq(conversationMembers.conversationId, conversationId),
          eq(conversationMembers.userId, userId),
        ),
      );
  } catch (error) {
    console.error('Database markConversationRead failed:', error);
    throw new Error(DB_ERROR_MSG, { cause: error });
  }
}

export async function createCallLog(conversationId: number, callerId: number, mode: 'audio' | 'video') {
  try {
    const [row] = await db
      .insert(callLogs)
      .values({ conversationId, callerId, mode, status: 'missed' })
      .returning();
    return row;
  } catch (error) {
    console.error('Database createCallLog failed:', error);
    return null;
  }
}

export async function finishCallLog(conversationId: number, status: 'ended' | 'rejected' | 'missed') {
  try {
    const [latest] = await db
      .select()
      .from(callLogs)
      .where(and(eq(callLogs.conversationId, conversationId), isNull(callLogs.endedAt)))
      .orderBy(desc(callLogs.startedAt))
      .limit(1);
    if (!latest) return;
    await db
      .update(callLogs)
      .set({ status, endedAt: new Date() })
      .where(eq(callLogs.id, latest.id));
  } catch (error) {
    console.error('Database finishCallLog failed:', error);
  }
}

export async function getCallLogsForUser(userId: number) {
  try {
    const memberships = await db
      .select({ conversationId: conversationMembers.conversationId })
      .from(conversationMembers)
      .where(eq(conversationMembers.userId, userId));
    if (memberships.length === 0) return [];
    const convIds = memberships.map((m) => m.conversationId);

    const rows = await db
      .select({
        id: callLogs.id,
        conversationId: callLogs.conversationId,
        mode: callLogs.mode,
        status: callLogs.status,
        startedAt: callLogs.startedAt,
        endedAt: callLogs.endedAt,
        caller: {
          id: socialUsers.id,
          username: socialUsers.username,
          displayName: socialUsers.displayName,
          avatarUrl: socialUsers.avatarUrl,
        },
        convName: conversations.name,
        isGroup: conversations.isGroup,
      })
      .from(callLogs)
      .innerJoin(socialUsers, eq(callLogs.callerId, socialUsers.id))
      .innerJoin(conversations, eq(callLogs.conversationId, conversations.id))
      .where(inArray(callLogs.conversationId, convIds))
      .orderBy(desc(callLogs.startedAt))
      .limit(40);

    return rows.map((r) => ({
      ...r,
      startedAt: r.startedAt.toISOString(),
      endedAt: r.endedAt ? r.endedAt.toISOString() : null,
    }));
  } catch (error) {
    console.error('Database getCallLogsForUser failed:', error);
    throw new Error(DB_ERROR_MSG, { cause: error });
  }
}

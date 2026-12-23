import { relations } from 'drizzle-orm';
import {
  boolean,
  index,
  integer,
  pgTable,
  primaryKey,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export const appSettings = pgTable('app_settings', {
  key: text('key').primaryKey(),
  value: text('value').notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const socialUsers = pgTable('social_users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  username: text('username').notNull().unique(),
  displayName: text('display_name').notNull(),
  bio: text('bio').default('').notNull(),
  avatarUrl: text('avatar_url').default('').notNull(),
  isPrivate: boolean('is_private').default(false).notNull(),
  showOnline: boolean('show_online').default(true).notNull(),
  lastActiveAt: timestamp('last_active_at').defaultNow().notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const follows = pgTable(
  'follows',
  {
    followerId: integer('follower_id')
      .references(() => socialUsers.id, { onDelete: 'cascade' })
      .notNull(),
    followingId: integer('following_id')
      .references(() => socialUsers.id, { onDelete: 'cascade' })
      .notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.followerId, t.followingId] }),
    index('follows_following_idx').on(t.followingId),
  ],
);

export const posts = pgTable(
  'posts',
  {
    id: serial('id').primaryKey(),
    authorId: integer('author_id')
      .references(() => socialUsers.id, { onDelete: 'cascade' })
      .notNull(),
    content: text('content').notNull(),
    mediaUrl: text('media_url'),
    mediaType: text('media_type').default('text').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (t) => [index('posts_author_idx').on(t.authorId), index('posts_created_idx').on(t.createdAt)],
);

export const postLikes = pgTable(
  'post_likes',
  {
    postId: integer('post_id')
      .references(() => posts.id, { onDelete: 'cascade' })
      .notNull(),
    userId: integer('user_id')
      .references(() => socialUsers.id, { onDelete: 'cascade' })
      .notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (t) => [primaryKey({ columns: [t.postId, t.userId] })],
);

export const comments = pgTable(
  'comments',
  {
    id: serial('id').primaryKey(),
    postId: integer('post_id')
      .references(() => posts.id, { onDelete: 'cascade' })
      .notNull(),
    authorId: integer('author_id')
      .references(() => socialUsers.id, { onDelete: 'cascade' })
      .notNull(),
    content: text('content').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (t) => [index('comments_post_idx').on(t.postId)],
);

export const conversations = pgTable('conversations', {
  id: serial('id').primaryKey(),
  isGroup: boolean('is_group').default(false).notNull(),
  name: text('name'),
  avatarUrl: text('avatar_url'),
  createdBy: integer('created_by').references(() => socialUsers.id, { onDelete: 'set null' }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const conversationMembers = pgTable(
  'conversation_members',
  {
    conversationId: integer('conversation_id')
      .references(() => conversations.id, { onDelete: 'cascade' })
      .notNull(),
    userId: integer('user_id')
      .references(() => socialUsers.id, { onDelete: 'cascade' })
      .notNull(),
    role: text('role').default('member').notNull(),
    lastReadAt: timestamp('last_read_at').defaultNow().notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.conversationId, t.userId] }),
    index('conv_members_user_idx').on(t.userId),
  ],
);

export const messages = pgTable(
  'messages',
  {
    id: serial('id').primaryKey(),
    conversationId: integer('conversation_id')
      .references(() => conversations.id, { onDelete: 'cascade' })
      .notNull(),
    senderId: integer('sender_id')
      .references(() => socialUsers.id, { onDelete: 'cascade' })
      .notNull(),
    content: text('content').default('').notNull(),
    mediaUrl: text('media_url'),
    mediaType: text('media_type').default('text').notNull(),
    deletedAt: timestamp('deleted_at'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (t) => [
    index('messages_conv_created_idx').on(t.conversationId, t.createdAt),
    index('messages_sender_idx').on(t.senderId),
  ],
);

export const notifications = pgTable(
  'notifications',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => socialUsers.id, { onDelete: 'cascade' })
      .notNull(),
    actorId: integer('actor_id')
      .references(() => socialUsers.id, { onDelete: 'cascade' })
      .notNull(),
    type: text('type').notNull(),
    entityId: integer('entity_id'),
    message: text('message').notNull(),
    isRead: boolean('is_read').default(false).notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (t) => [index('notifications_user_idx').on(t.userId, t.createdAt)],
);

export const blocks = pgTable(
  'blocks',
  {
    blockerId: integer('blocker_id')
      .references(() => socialUsers.id, { onDelete: 'cascade' })
      .notNull(),
    blockedId: integer('blocked_id')
      .references(() => socialUsers.id, { onDelete: 'cascade' })
      .notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (t) => [primaryKey({ columns: [t.blockerId, t.blockedId] })],
);

export const reports = pgTable('reports', {
  id: serial('id').primaryKey(),
  reporterId: integer('reporter_id')
    .references(() => socialUsers.id, { onDelete: 'cascade' })
    .notNull(),
  targetUserId: integer('target_user_id').references(() => socialUsers.id, {
    onDelete: 'set null',
  }),
  postId: integer('post_id').references(() => posts.id, { onDelete: 'set null' }),
  reason: text('reason').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const callLogs = pgTable(
  'call_logs',
  {
    id: serial('id').primaryKey(),
    conversationId: integer('conversation_id')
      .references(() => conversations.id, { onDelete: 'cascade' })
      .notNull(),
    callerId: integer('caller_id')
      .references(() => socialUsers.id, { onDelete: 'cascade' })
      .notNull(),
    mode: text('mode').notNull(),
    status: text('status').notNull(),
    startedAt: timestamp('started_at').defaultNow().notNull(),
    endedAt: timestamp('ended_at'),
  },
  (t) => [index('call_logs_conv_idx').on(t.conversationId)],
);

export const socialUsersRelations = relations(socialUsers, ({ many }) => ({
  posts: many(posts),
  comments: many(comments),
  messages: many(messages),
  memberships: many(conversationMembers),
  notifications: many(notifications),
}));

export const postsRelations = relations(posts, ({ one, many }) => ({
  author: one(socialUsers, { fields: [posts.authorId], references: [socialUsers.id] }),
  likes: many(postLikes),
  comments: many(comments),
}));

export const conversationsRelations = relations(conversations, ({ many }) => ({
  members: many(conversationMembers),
  messages: many(messages),
  callLogs: many(callLogs),
}));

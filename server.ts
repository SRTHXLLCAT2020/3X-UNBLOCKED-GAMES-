import 'dotenv/config';
import crypto from 'crypto';
import fs from 'fs';
import http from 'http';
import path from 'path';
import express from 'express';
import multer from 'multer';
import { WebSocket, WebSocketServer } from 'ws';
import { createServer as createViteServer } from 'vite';
import { adminAuth } from './src/lib/firebase-admin.ts';
import { requireAuth, type AuthRequest } from './src/middleware/auth.ts';
import {
  addGroupMember,
  createCallLog,
  createComment,
  createGroupConversation,
  createMessage,
  createNotification,
  createPost,
  createReport,
  deletePostOwned,
  finishCallLog,
  getBlockedRelations,
  getBlockedUsersList,
  getCallLogsForUser,
  getCommentsForPost,
  getConversationMemberIds,
  getConversationRole,
  getConversationsForUser,
  getFeedPosts,
  getMessagesForConversation,
  getNotificationsForUser,
  getOrCreateDirectConversation,
  getOrCreateSocialUser,
  getPostById,
  getSetting,
  getSocialUserById,
  getUserByUsername,
  getUserProfileWithCounts,
  isConversationMember,
  markConversationRead,
  markNotificationsRead,
  removeGroupMember,
  searchUsers,
  setBlock,
  setFollow,
  setSettingIfAbsent,
  softDeleteMessageOwned,
  togglePostLike,
  updateGroupConversation,
  updateLastActive,
  updateSocialProfile,
} from './src/db/social.ts';

const PORT = 3000;
const HOST = '0.0.0.0';
const GATE_SETTING_KEY = 'apps_gate_passcode_hash';
const SESSION_SECRET = process.env['SESSION_SECRET'] || crypto.randomBytes(32).toString('hex');
const GATE_TOKEN_TTL_MS = 12 * 60 * 60 * 1000;

const UPLOAD_DIR = path.resolve(process.cwd(), 'uploads');
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

const MIME_EXT: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'video/mp4': '.mp4',
  'video/webm': '.webm',
};

const SAFE_UPLOAD_NAME_RE = /^[a-f0-9-]+\.(jpg|png|webp|gif|mp4|webm)$/i;

const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
    filename: (_req, file, cb) => {
      const ext = MIME_EXT[file.mimetype];
      if (!ext) {
        cb(new Error('Unsupported file type'), '');
        return;
      }
      cb(null, `${crypto.randomUUID()}${ext}`);
    },
  }),
  limits: { fileSize: 15 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!MIME_EXT[file.mimetype]) {
      cb(new Error('Only JPG, PNG, WebP, GIF, MP4, or WebM files are allowed.'));
      return;
    }
    cb(null, true);
  },
});

// === Passcode Hashing & Gate Token Signing ===

function hashPasscode(code: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(code, salt, 32).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

function verifyScryptHash(code: string, stored: string): boolean {
  const parts = stored.split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const [, salt, hashHex] = parts;
  const derived = crypto.scryptSync(code, salt, 32);
  const expected = Buffer.from(hashHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function safeCompareStrings(a: string, b: string): boolean {
  const ha = crypto.createHash('sha256').update(a).digest();
  const hb = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(ha, hb);
}

function signGateToken(): string {
  const exp = Date.now() + GATE_TOKEN_TTL_MS;
  const payload = `${exp}.${crypto.randomBytes(12).toString('hex')}`;
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('hex');
  return `${payload}.${sig}`;
}

function verifyGateToken(token: unknown): boolean {
  if (typeof token !== 'string') return false;
  const parts = token.split('.');
  if (parts.length !== 3) return false;
  const [expStr, nonce, sig] = parts;
  const exp = Number(expStr);
  if (!Number.isFinite(exp) || exp < Date.now()) return false;
  const payload = `${expStr}.${nonce}`;
  const expected = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('hex');
  return safeCompareStrings(sig, expected);
}

// Simple in-memory rate limit for passcode verification (per IP)
const gateAttempts = new Map<string, { count: number; resetAt: number }>();
function checkGateRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = gateAttempts.get(ip);
  if (!entry || entry.resetAt < now) {
    gateAttempts.set(ip, { count: 1, resetAt: now + 60_000 });
    return true;
  }
  if (entry.count >= 10) return false;
  entry.count += 1;
  return true;
}

function isSafeMediaUrl(url: unknown): string | null {
  if (typeof url !== 'string' || !url.trim()) return null;
  const trimmed = url.trim();
  if (trimmed.startsWith('/api/uploads/')) {
    const fname = trimmed.slice('/api/uploads/'.length);
    return SAFE_UPLOAD_NAME_RE.test(fname) ? trimmed : null;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:') return trimmed.slice(0, 500);
  } catch {
    return null;
  }
  return null;
}

function parsePositiveInt(val: unknown): number | null {
  const num = Number(val);
  if (!Number.isInteger(num) || num <= 0) return null;
  return num;
}

async function resolveMe(req: AuthRequest) {
  const u = req.user!;
  return getOrCreateSocialUser(
    u.uid,
    u.email ?? '',
    typeof u.name === 'string' ? u.name : undefined,
    typeof u.picture === 'string' ? u.picture : undefined,
  );
}

// === Real-Time WebSocket Presence, Messaging & WebRTC Signaling ===

const onlineSockets = new Map<number, Set<WebSocket>>();
const userShowOnline = new Map<number, boolean>();
const callRooms = new Map<number, Set<number>>(); // conversationId -> userIds currently in call

function sendJson(ws: WebSocket, payload: unknown) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

function emitToUsers(userIds: number[], payload: unknown) {
  for (const uid of userIds) {
    const set = onlineSockets.get(uid);
    if (!set) continue;
    for (const sock of set) {
      sendJson(sock, payload);
    }
  }
}

function getVisibleOnlineUserIds(): number[] {
  const out: number[] = [];
  for (const [uid, set] of onlineSockets.entries()) {
    if (set.size > 0 && userShowOnline.get(uid) !== false) {
      out.push(uid);
    }
  }
  return out;
}

function broadcastPresence(userId: number, online: boolean) {
  const visible = userShowOnline.get(userId) !== false;
  if (!visible && online) return;
  const payload = { type: 'presence:update', userId, online: visible ? online : false };
  for (const set of onlineSockets.values()) {
    for (const sock of set) sendJson(sock, payload);
  }
}

function leaveAllCalls(userId: number) {
  for (const [convId, room] of callRooms.entries()) {
    if (!room.has(userId)) continue;
    room.delete(userId);
    const remaining = Array.from(room);
    emitToUsers(remaining, { type: 'call:peer-left', conversationId: convId, userId });
    if (remaining.length === 0) {
      callRooms.delete(convId);
      void finishCallLog(convId, 'ended');
    }
  }
}

async function startServer() {
  const app = express();
  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  app.set('trust proxy', 1);
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });
  app.use(express.json({ limit: '1mb' }));

  // === Protected Media Download Route ===
  app.get('/api/uploads/:filename', (req, res) => {
    const filename = String(req.params.filename || '');
    if (!SAFE_UPLOAD_NAME_RE.test(filename)) {
      res.status(400).json({ error: 'Invalid file name.' });
      return;
    }
    const target = path.resolve(UPLOAD_DIR, filename);
    if (!target.startsWith(UPLOAD_DIR + path.sep)) {
      res.status(403).json({ error: 'Forbidden.' });
      return;
    }
    if (!fs.existsSync(target)) {
      res.status(404).json({ error: 'File not found.' });
      return;
    }
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.sendFile(target);
  });

  // === Apps / Social Media Category Passcode Gate ===
  app.get('/api/apps-gate/status', async (_req, res) => {
    try {
      const envCode = process.env['SOCIAL_GATE_PASSCODE']?.trim();
      if (envCode) {
        res.json({ configured: true, envManaged: true });
        return;
      }
      const storedHash = await getSetting(GATE_SETTING_KEY);
      res.json({ configured: Boolean(storedHash), envManaged: false });
    } catch (error) {
      console.error('Gate status failed:', error);
      res.status(500).json({ error: 'Unable to check lock status.' });
    }
  });

  app.post('/api/apps-gate/setup', async (req, res) => {
    try {
      const envCode = process.env['SOCIAL_GATE_PASSCODE']?.trim();
      if (envCode) {
        res.status(409).json({ error: 'Passcode is already managed by server configuration.' });
        return;
      }
      const passcode = String(req.body?.passcode ?? '').trim();
      if (!/^\d{4,12}$/.test(passcode)) {
        res.status(400).json({ error: 'Enter a numeric passcode between 4 and 12 digits.' });
        return;
      }
      const stored = await setSettingIfAbsent(GATE_SETTING_KEY, hashPasscode(passcode));
      if (!stored) {
        res.status(409).json({ error: 'Passcode is already configured.' });
        return;
      }
      res.json({ unlocked: true, token: signGateToken() });
    } catch (error) {
      console.error('Gate setup failed:', error);
      res.status(500).json({ error: 'Failed to save passcode.' });
    }
  });

  app.post('/api/apps-gate/verify', async (req, res) => {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    if (!checkGateRateLimit(ip)) {
      res.status(429).json({ error: 'Too many attempts. Please wait a minute and try again.' });
      return;
    }
    try {
      const passcode = String(req.body?.passcode ?? '').trim();
      if (!passcode) {
        res.status(401).json({ error: 'Incorrect password. Try again.' });
        return;
      }
      const envCode = process.env['SOCIAL_GATE_PASSCODE']?.trim();
      let valid = false;
      if (envCode) {
        valid = safeCompareStrings(passcode, envCode);
      } else {
        const storedHash = await getSetting(GATE_SETTING_KEY);
        if (!storedHash) {
          res.status(412).json({ error: 'Passcode not configured yet.', needsSetup: true });
          return;
        }
        valid = verifyScryptHash(passcode, storedHash);
      }
      if (!valid) {
        res.status(401).json({ error: 'Incorrect password. Try again.' });
        return;
      }
      res.json({ unlocked: true, token: signGateToken() });
    } catch (error) {
      console.error('Gate verify failed:', error);
      res.status(500).json({ error: 'Verification failed. Try again.' });
    }
  });

  app.post('/api/apps-gate/check', (req, res) => {
    const valid = verifyGateToken(req.body?.token);
    res.json({ unlocked: valid });
  });

  // === Media Upload (Auth Required) ===
  app.post('/api/social/upload', requireAuth, (req: AuthRequest, res) => {
    upload.single('file')(req, res, (err: unknown) => {
      if (err) {
        const msg = err instanceof Error ? err.message : 'Upload failed.';
        res.status(400).json({ error: msg });
        return;
      }
      if (!req.file) {
        res.status(400).json({ error: 'No file uploaded.' });
        return;
      }
      const isVideo = req.file.mimetype.startsWith('video/');
      res.json({
        url: `/api/uploads/${req.file.filename}`,
        mediaType: isVideo ? 'video' : 'image',
      });
    });
  });

  // === Profile & Users ===
  app.get('/api/social/me', requireAuth, async (req: AuthRequest, res) => {
    try {
      const me = await resolveMe(req);
      userShowOnline.set(me.id, me.showOnline);
      const profile = await getUserProfileWithCounts(me.id, me);
      res.json({ user: profile, onlineUserIds: getVisibleOnlineUserIds() });
    } catch (error) {
      console.error('GET /api/social/me failed:', error);
      res.status(500).json({ error: 'Failed to load profile.' });
    }
  });

  app.patch('/api/social/me', requireAuth, async (req: AuthRequest, res) => {
    try {
      const me = await resolveMe(req);
      const patch: Parameters<typeof updateSocialProfile>[1] = {};

      if (typeof req.body?.username === 'string') {
        const uname = req.body.username.trim().toLowerCase();
        if (!/^[a-z0-9_]{3,24}$/.test(uname)) {
          res.status(400).json({
            error: 'Username must be 3–24 characters using lowercase letters, numbers, or underscores.',
          });
          return;
        }
        patch.username = uname;
      }
      if (typeof req.body?.displayName === 'string') {
        const dn = req.body.displayName.trim();
        if (!dn || dn.length > 50) {
          res.status(400).json({ error: 'Display name must be 1–50 characters.' });
          return;
        }
        patch.displayName = dn;
      }
      if (typeof req.body?.bio === 'string') {
        patch.bio = req.body.bio.trim().slice(0, 240);
      }
      if (req.body?.avatarUrl !== undefined) {
        patch.avatarUrl = req.body.avatarUrl === '' ? '' : isSafeMediaUrl(req.body.avatarUrl) ?? '';
      }
      if (typeof req.body?.isPrivate === 'boolean') patch.isPrivate = req.body.isPrivate;
      if (typeof req.body?.showOnline === 'boolean') {
        patch.showOnline = req.body.showOnline;
        userShowOnline.set(me.id, req.body.showOnline);
        broadcastPresence(me.id, req.body.showOnline);
      }

      const result = await updateSocialProfile(me.id, patch);
      if (result.conflict) {
        res.status(409).json({ error: 'That username is already taken.' });
        return;
      }
      const updatedRow = await getSocialUserById(me.id);
      const profile = updatedRow ? await getUserProfileWithCounts(me.id, updatedRow) : result.user;
      res.json({ user: profile });
    } catch (error) {
      console.error('PATCH /api/social/me failed:', error);
      res.status(500).json({ error: 'Failed to update profile.' });
    }
  });

  app.get('/api/social/users', requireAuth, async (req: AuthRequest, res) => {
    try {
      const me = await resolveMe(req);
      const q = typeof req.query.q === 'string' ? req.query.q : '';
      const users = await searchUsers(me.id, q);
      const onlineSet = new Set(getVisibleOnlineUserIds());
      res.json({
        users: users.map((u) => ({ ...u, isOnline: u.showOnline && onlineSet.has(u.id) })),
      });
    } catch (error) {
      console.error('GET /api/social/users failed:', error);
      res.status(500).json({ error: 'Failed to search users.' });
    }
  });

  app.get('/api/social/users/:username', requireAuth, async (req: AuthRequest, res) => {
    try {
      const me = await resolveMe(req);
      const target = await getUserByUsername(String(req.params.username || ''));
      if (!target) {
        res.status(404).json({ error: 'User not found.' });
        return;
      }
      const blocked = await getBlockedRelations(me.id);
      if (blocked.has(target.id)) {
        res.status(404).json({ error: 'User not found.' });
        return;
      }
      const profile = await getUserProfileWithCounts(me.id, target);
      const canSeePosts = !target.isPrivate || target.id === me.id || Boolean(profile.isFollowing);
      const userPosts = canSeePosts
        ? await getFeedPosts(me.id, 'user', { authorId: target.id })
        : [];
      const onlineSet = new Set(getVisibleOnlineUserIds());
      res.json({
        user: { ...profile, isOnline: profile.showOnline && onlineSet.has(profile.id) },
        posts: userPosts,
      });
    } catch (error) {
      console.error('GET /api/social/users/:username failed:', error);
      res.status(500).json({ error: 'Failed to load user profile.' });
    }
  });

  app.post('/api/social/follow/:userId', requireAuth, async (req: AuthRequest, res) => {
    try {
      const me = await resolveMe(req);
      const targetId = parsePositiveInt(req.params.userId);
      if (!targetId || targetId === me.id) {
        res.status(400).json({ error: 'Invalid user.' });
        return;
      }
      const result = await setFollow(me.id, targetId, true);
      if (result.blocked) {
        res.status(403).json({ error: 'Action unavailable.' });
        return;
      }
      if (result.created) {
        const notif = await createNotification(
          targetId,
          me.id,
          'follow',
          `${me.displayName} started following you`,
          me.id,
        );
        if (notif) emitToUsers([targetId], { type: 'notification:new', notification: notif });
      }
      res.json({ following: true });
    } catch (error) {
      console.error('POST /api/social/follow failed:', error);
      res.status(500).json({ error: 'Failed to follow user.' });
    }
  });

  app.delete('/api/social/follow/:userId', requireAuth, async (req: AuthRequest, res) => {
    try {
      const me = await resolveMe(req);
      const targetId = parsePositiveInt(req.params.userId);
      if (!targetId) {
        res.status(400).json({ error: 'Invalid user.' });
        return;
      }
      await setFollow(me.id, targetId, false);
      res.json({ following: false });
    } catch (error) {
      console.error('DELETE /api/social/follow failed:', error);
      res.status(500).json({ error: 'Failed to unfollow user.' });
    }
  });

  // === Blocking & Reporting ===
  app.get('/api/social/blocks', requireAuth, async (req: AuthRequest, res) => {
    try {
      const me = await resolveMe(req);
      const list = await getBlockedUsersList(me.id);
      res.json({ users: list });
    } catch (error) {
      console.error('GET /api/social/blocks failed:', error);
      res.status(500).json({ error: 'Failed to load blocked users.' });
    }
  });

  app.post('/api/social/block/:userId', requireAuth, async (req: AuthRequest, res) => {
    try {
      const me = await resolveMe(req);
      const targetId = parsePositiveInt(req.params.userId);
      if (!targetId || targetId === me.id) {
        res.status(400).json({ error: 'Invalid user.' });
        return;
      }
      await setBlock(me.id, targetId, true);
      res.json({ blocked: true });
    } catch (error) {
      console.error('POST /api/social/block failed:', error);
      res.status(500).json({ error: 'Failed to block user.' });
    }
  });

  app.delete('/api/social/block/:userId', requireAuth, async (req: AuthRequest, res) => {
    try {
      const me = await resolveMe(req);
      const targetId = parsePositiveInt(req.params.userId);
      if (!targetId) {
        res.status(400).json({ error: 'Invalid user.' });
        return;
      }
      await setBlock(me.id, targetId, false);
      res.json({ blocked: false });
    } catch (error) {
      console.error('DELETE /api/social/block failed:', error);
      res.status(500).json({ error: 'Failed to unblock user.' });
    }
  });

  app.post('/api/social/report', requireAuth, async (req: AuthRequest, res) => {
    try {
      const me = await resolveMe(req);
      const reason = String(req.body?.reason ?? '').trim().slice(0, 400);
      if (!reason) {
        res.status(400).json({ error: 'Please include a reason for the report.' });
        return;
      }
      const targetUserId = parsePositiveInt(req.body?.targetUserId) ?? undefined;
      const postId = parsePositiveInt(req.body?.postId) ?? undefined;
      await createReport(me.id, reason, targetUserId, postId);
      res.json({ reported: true });
    } catch (error) {
      console.error('POST /api/social/report failed:', error);
      res.status(500).json({ error: 'Failed to submit report.' });
    }
  });

  // === Feed, Posts, Likes, Comments, Notifications ===
  app.get('/api/social/feed', requireAuth, async (req: AuthRequest, res) => {
    try {
      const me = await resolveMe(req);
      const tab = req.query.tab === 'explore' ? 'explore' : 'home';
      const query = typeof req.query.q === 'string' ? req.query.q : undefined;
      const rows = await getFeedPosts(me.id, tab, { query });
      res.json({ posts: rows });
    } catch (error) {
      console.error('GET /api/social/feed failed:', error);
      res.status(500).json({ error: 'Failed to load feed.' });
    }
  });

  app.post('/api/social/posts', requireAuth, async (req: AuthRequest, res) => {
    try {
      const me = await resolveMe(req);
      const content = String(req.body?.content ?? '').trim().slice(0, 1500);
      const mediaUrl = isSafeMediaUrl(req.body?.mediaUrl);
      const rawType = req.body?.mediaType;
      const mediaType: 'text' | 'image' | 'video' =
        mediaUrl && rawType === 'video' ? 'video' : mediaUrl && rawType === 'image' ? 'image' : 'text';

      if (!content && !mediaUrl) {
        res.status(400).json({ error: 'Write something or attach a photo/video.' });
        return;
      }

      const post = await createPost(me.id, content, mediaUrl, mediaType);
      res.status(201).json({
        post: {
          id: post.id,
          content: post.content,
          mediaUrl: post.mediaUrl,
          mediaType: post.mediaType,
          createdAt: post.createdAt.toISOString(),
          author: {
            id: me.id,
            username: me.username,
            displayName: me.displayName,
            avatarUrl: me.avatarUrl,
            isFollowing: false,
          },
          likesCount: 0,
          commentsCount: 0,
          likedByMe: false,
        },
      });
    } catch (error) {
      console.error('POST /api/social/posts failed:', error);
      res.status(500).json({ error: 'Failed to create post.' });
    }
  });

  app.delete('/api/social/posts/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const me = await resolveMe(req);
      const postId = parsePositiveInt(req.params.id);
      if (!postId) {
        res.status(400).json({ error: 'Invalid post ID.' });
        return;
      }
      const deleted = await deletePostOwned(postId, me.id);
      if (!deleted) {
        res.status(403).json({ error: 'You can only delete your own posts.' });
        return;
      }
      res.json({ deleted: true });
    } catch (error) {
      console.error('DELETE /api/social/posts failed:', error);
      res.status(500).json({ error: 'Failed to delete post.' });
    }
  });

  app.post('/api/social/posts/:id/like', requireAuth, async (req: AuthRequest, res) => {
    try {
      const me = await resolveMe(req);
      const postId = parsePositiveInt(req.params.id);
      if (!postId) {
        res.status(400).json({ error: 'Invalid post ID.' });
        return;
      }
      const post = await getPostById(postId);
      if (!post) {
        res.status(404).json({ error: 'Post not found.' });
        return;
      }
      const blocked = await getBlockedRelations(me.id);
      if (blocked.has(post.authorId)) {
        res.status(404).json({ error: 'Post not found.' });
        return;
      }
      const result = await togglePostLike(postId, me.id);
      if (result.liked && post.authorId !== me.id) {
        const notif = await createNotification(
          post.authorId,
          me.id,
          'like',
          `${me.displayName} liked your post`,
          postId,
        );
        if (notif) emitToUsers([post.authorId], { type: 'notification:new', notification: notif });
      }
      res.json(result);
    } catch (error) {
      console.error('POST /api/social/posts/:id/like failed:', error);
      res.status(500).json({ error: 'Failed to update like.' });
    }
  });

  app.get('/api/social/posts/:id/comments', requireAuth, async (req: AuthRequest, res) => {
    try {
      const me = await resolveMe(req);
      const postId = parsePositiveInt(req.params.id);
      if (!postId) {
        res.status(400).json({ error: 'Invalid post ID.' });
        return;
      }
      const list = await getCommentsForPost(postId, me.id);
      res.json({ comments: list });
    } catch (error) {
      console.error('GET /api/social/posts/:id/comments failed:', error);
      res.status(500).json({ error: 'Failed to load comments.' });
    }
  });

  app.post('/api/social/posts/:id/comments', requireAuth, async (req: AuthRequest, res) => {
    try {
      const me = await resolveMe(req);
      const postId = parsePositiveInt(req.params.id);
      if (!postId) {
        res.status(400).json({ error: 'Invalid post ID.' });
        return;
      }
      const content = String(req.body?.content ?? '').trim().slice(0, 500);
      if (!content) {
        res.status(400).json({ error: 'Comment cannot be empty.' });
        return;
      }
      const post = await getPostById(postId);
      if (!post) {
        res.status(404).json({ error: 'Post not found.' });
        return;
      }
      const blocked = await getBlockedRelations(me.id);
      if (blocked.has(post.authorId)) {
        res.status(403).json({ error: 'Cannot comment on this post.' });
        return;
      }
      const comment = await createComment(postId, me.id, content);
      if (post.authorId !== me.id) {
        const notif = await createNotification(
          post.authorId,
          me.id,
          'comment',
          `${me.displayName} commented on your post`,
          postId,
        );
        if (notif) emitToUsers([post.authorId], { type: 'notification:new', notification: notif });
      }
      res.status(201).json({
        comment: {
          id: comment.id,
          content: comment.content,
          createdAt: comment.createdAt.toISOString(),
          author: {
            id: me.id,
            username: me.username,
            displayName: me.displayName,
            avatarUrl: me.avatarUrl,
          },
        },
      });
    } catch (error) {
      console.error('POST /api/social/posts/:id/comments failed:', error);
      res.status(500).json({ error: 'Failed to add comment.' });
    }
  });

  app.get('/api/social/notifications', requireAuth, async (req: AuthRequest, res) => {
    try {
      const me = await resolveMe(req);
      const list = await getNotificationsForUser(me.id);
      res.json({ notifications: list });
    } catch (error) {
      console.error('GET /api/social/notifications failed:', error);
      res.status(500).json({ error: 'Failed to load notifications.' });
    }
  });

  app.post('/api/social/notifications/read', requireAuth, async (req: AuthRequest, res) => {
    try {
      const me = await resolveMe(req);
      await markNotificationsRead(me.id);
      res.json({ ok: true });
    } catch (error) {
      console.error('POST /api/social/notifications/read failed:', error);
      res.status(500).json({ error: 'Failed to update notifications.' });
    }
  });

  // === Direct Conversations, Groups & Messages ===
  app.get('/api/social/conversations', requireAuth, async (req: AuthRequest, res) => {
    try {
      const me = await resolveMe(req);
      const list = await getConversationsForUser(me.id);
      const onlineSet = new Set(getVisibleOnlineUserIds());
      res.json({
        conversations: list.map((c) => ({
          ...c,
          members: c.members.map((m) => ({
            ...m,
            isOnline: m.showOnline && onlineSet.has(m.id),
          })),
        })),
        onlineUserIds: getVisibleOnlineUserIds(),
      });
    } catch (error) {
      console.error('GET /api/social/conversations failed:', error);
      res.status(500).json({ error: 'Failed to load conversations.' });
    }
  });

  app.post('/api/social/conversations', requireAuth, async (req: AuthRequest, res) => {
    try {
      const me = await resolveMe(req);
      const targetUserId = parsePositiveInt(req.body?.userId);
      if (!targetUserId || targetUserId === me.id) {
        res.status(400).json({ error: 'Select a valid user to message.' });
        return;
      }
      const target = await getSocialUserById(targetUserId);
      if (!target) {
        res.status(404).json({ error: 'User not found.' });
        return;
      }
      const result = await getOrCreateDirectConversation(me.id, targetUserId);
      if ('blocked' in result) {
        res.status(403).json({ error: 'Cannot message this user.' });
        return;
      }
      res.status(201).json({ conversationId: result.conversation?.id });
    } catch (error) {
      console.error('POST /api/social/conversations failed:', error);
      res.status(500).json({ error: 'Failed to open conversation.' });
    }
  });

  app.post('/api/social/groups', requireAuth, async (req: AuthRequest, res) => {
    try {
      const me = await resolveMe(req);
      const name = String(req.body?.name ?? '').trim().slice(0, 60);
      if (!name) {
        res.status(400).json({ error: 'Group name is required.' });
        return;
      }
      const avatarUrl = isSafeMediaUrl(req.body?.avatarUrl);
      const rawMembers = Array.isArray(req.body?.memberIds) ? req.body.memberIds : [];
      const memberIds = rawMembers
        .map((id: unknown) => parsePositiveInt(id))
        .filter((id: number | null): id is number => id !== null)
        .slice(0, 50);

      const created = await createGroupConversation(me.id, name, avatarUrl, memberIds);
      for (const uid of created.memberIds) {
        if (uid !== me.id) {
          await createNotification(
            uid,
            me.id,
            'group_add',
            `${me.displayName} added you to ${name}`,
            created.conversation.id,
          );
        }
      }
      emitToUsers(created.memberIds, { type: 'group:updated', conversationId: created.conversation.id });
      res.status(201).json({ conversationId: created.conversation.id });
    } catch (error) {
      console.error('POST /api/social/groups failed:', error);
      res.status(500).json({ error: 'Failed to create group.' });
    }
  });

  app.patch('/api/social/groups/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const me = await resolveMe(req);
      const convId = parsePositiveInt(req.params.id);
      if (!convId) {
        res.status(400).json({ error: 'Invalid group ID.' });
        return;
      }
      const role = await getConversationRole(convId, me.id);
      if (role !== 'admin') {
        res.status(403).json({ error: 'Only group admins can update group settings.' });
        return;
      }
      const patch: { name?: string; avatarUrl?: string | null } = {};
      if (typeof req.body?.name === 'string' && req.body.name.trim()) {
        patch.name = req.body.name.trim().slice(0, 60);
      }
      if (req.body?.avatarUrl !== undefined) {
        patch.avatarUrl = isSafeMediaUrl(req.body.avatarUrl);
      }
      const updated = await updateGroupConversation(convId, patch);
      if (!updated) {
        res.status(404).json({ error: 'Group not found.' });
        return;
      }
      const memberIds = await getConversationMemberIds(convId);
      emitToUsers(memberIds, { type: 'group:updated', conversationId: convId });
      res.json({ group: updated });
    } catch (error) {
      console.error('PATCH /api/social/groups failed:', error);
      res.status(500).json({ error: 'Failed to update group.' });
    }
  });

  app.post('/api/social/groups/:id/members', requireAuth, async (req: AuthRequest, res) => {
    try {
      const me = await resolveMe(req);
      const convId = parsePositiveInt(req.params.id);
      const targetUserId = parsePositiveInt(req.body?.userId);
      if (!convId || !targetUserId) {
        res.status(400).json({ error: 'Invalid request.' });
        return;
      }
      const role = await getConversationRole(convId, me.id);
      if (role !== 'admin') {
        res.status(403).json({ error: 'Only group admins can add members.' });
        return;
      }
      const blocked = await getBlockedRelations(me.id);
      if (blocked.has(targetUserId)) {
        res.status(403).json({ error: 'Cannot add this user.' });
        return;
      }
      await addGroupMember(convId, targetUserId);
      await createNotification(
        targetUserId,
        me.id,
        'group_add',
        `${me.displayName} added you to a group chat`,
        convId,
      );
      const memberIds = await getConversationMemberIds(convId);
      emitToUsers(memberIds, { type: 'group:updated', conversationId: convId });
      res.json({ ok: true });
    } catch (error) {
      console.error('POST /api/social/groups/:id/members failed:', error);
      res.status(500).json({ error: 'Failed to add member.' });
    }
  });

  app.delete('/api/social/groups/:id/members/:userId', requireAuth, async (req: AuthRequest, res) => {
    try {
      const me = await resolveMe(req);
      const convId = parsePositiveInt(req.params.id);
      const targetUserId = parsePositiveInt(req.params.userId);
      if (!convId || !targetUserId) {
        res.status(400).json({ error: 'Invalid request.' });
        return;
      }
      const role = await getConversationRole(convId, me.id);
      if (role !== 'admin' && targetUserId !== me.id) {
        res.status(403).json({ error: 'Only group admins can remove other members.' });
        return;
      }
      const beforeMembers = await getConversationMemberIds(convId);
      await removeGroupMember(convId, targetUserId);
      emitToUsers(beforeMembers, { type: 'group:updated', conversationId: convId });
      res.json({ ok: true });
    } catch (error) {
      console.error('DELETE /api/social/groups/:id/members failed:', error);
      res.status(500).json({ error: 'Failed to remove member.' });
    }
  });

  app.get('/api/social/conversations/:id/messages', requireAuth, async (req: AuthRequest, res) => {
    try {
      const me = await resolveMe(req);
      const convId = parsePositiveInt(req.params.id);
      if (!convId) {
        res.status(400).json({ error: 'Invalid conversation ID.' });
        return;
      }
      const member = await isConversationMember(convId, me.id);
      if (!member) {
        res.status(403).json({ error: 'Forbidden: Not a member of this conversation.' });
        return;
      }
      const list = await getMessagesForConversation(convId);
      await markConversationRead(convId, me.id);
      res.json({ messages: list });
    } catch (error) {
      console.error('GET messages failed:', error);
      res.status(500).json({ error: 'Failed to load messages.' });
    }
  });

  app.post('/api/social/conversations/:id/messages', requireAuth, async (req: AuthRequest, res) => {
    try {
      const me = await resolveMe(req);
      const convId = parsePositiveInt(req.params.id);
      if (!convId) {
        res.status(400).json({ error: 'Invalid conversation ID.' });
        return;
      }
      const member = await isConversationMember(convId, me.id);
      if (!member) {
        res.status(403).json({ error: 'Forbidden: Not a member of this conversation.' });
        return;
      }
      const content = String(req.body?.content ?? '').trim().slice(0, 2000);
      const mediaUrl = isSafeMediaUrl(req.body?.mediaUrl);
      const rawType = req.body?.mediaType;
      const mediaType: 'text' | 'image' | 'video' =
        mediaUrl && rawType === 'video' ? 'video' : mediaUrl && rawType === 'image' ? 'image' : 'text';

      if (!content && !mediaUrl) {
        res.status(400).json({ error: 'Message cannot be empty.' });
        return;
      }

      const msg = await createMessage(convId, me.id, content, mediaUrl, mediaType);
      const payload = {
        id: msg.id,
        conversationId: convId,
        senderId: me.id,
        content: msg.content,
        mediaUrl: msg.mediaUrl,
        mediaType: msg.mediaType,
        deleted: false,
        createdAt: msg.createdAt.toISOString(),
        sender: {
          id: me.id,
          username: me.username,
          displayName: me.displayName,
          avatarUrl: me.avatarUrl,
        },
      };

      const memberIds = await getConversationMemberIds(convId);
      emitToUsers(memberIds, { type: 'message:new', message: payload });

      for (const uid of memberIds) {
        if (uid !== me.id && !onlineSockets.get(uid)?.size) {
          await createNotification(
            uid,
            me.id,
            'message',
            `${me.displayName} sent you a message`,
            convId,
          );
        }
      }

      res.status(201).json({ message: payload });
    } catch (error) {
      console.error('POST message failed:', error);
      res.status(500).json({ error: 'Failed to send message.' });
    }
  });

  app.post('/api/social/conversations/:id/read', requireAuth, async (req: AuthRequest, res) => {
    try {
      const me = await resolveMe(req);
      const convId = parsePositiveInt(req.params.id);
      if (!convId || !(await isConversationMember(convId, me.id))) {
        res.status(403).json({ error: 'Forbidden.' });
        return;
      }
      await markConversationRead(convId, me.id);
      res.json({ ok: true });
    } catch (error) {
      console.error('POST read failed:', error);
      res.status(500).json({ error: 'Failed to mark read.' });
    }
  });

  app.delete('/api/social/messages/:id', requireAuth, async (req: AuthRequest, res) => {
    try {
      const me = await resolveMe(req);
      const msgId = parsePositiveInt(req.params.id);
      if (!msgId) {
        res.status(400).json({ error: 'Invalid message ID.' });
        return;
      }
      const deleted = await softDeleteMessageOwned(msgId, me.id);
      if (!deleted) {
        res.status(403).json({ error: 'You can only delete your own messages.' });
        return;
      }
      const memberIds = await getConversationMemberIds(deleted.conversationId);
      emitToUsers(memberIds, {
        type: 'message:delete',
        conversationId: deleted.conversationId,
        messageId: deleted.id,
      });
      res.json({ deleted: true });
    } catch (error) {
      console.error('DELETE message failed:', error);
      res.status(500).json({ error: 'Failed to delete message.' });
    }
  });

  app.get('/api/social/calls', requireAuth, async (req: AuthRequest, res) => {
    try {
      const me = await resolveMe(req);
      const calls = await getCallLogsForUser(me.id);
      res.json({ calls });
    } catch (error) {
      console.error('GET /api/social/calls failed:', error);
      res.status(500).json({ error: 'Failed to load call history.' });
    }
  });

  // === Authenticated WebSocket Hub ===
  wss.on('connection', (ws) => {
    let authedUserId: number | null = null;
    let authedDisplayName = '';
    let authedAvatar = '';

    const authTimeout = setTimeout(() => {
      if (authedUserId === null) {
        ws.close(4001, 'Auth timeout');
      }
    }, 8000);

    ws.on('message', async (raw) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(String(raw)) as Record<string, unknown>;
      } catch {
        return;
      }

      const type = String(msg.type || '');

      if (authedUserId === null) {
        if (type !== 'auth' || typeof msg.token !== 'string') {
          ws.close(4001, 'Unauthorized');
          return;
        }
        try {
          const decoded = await adminAuth.verifyIdToken(msg.token);
          const profile = await getOrCreateSocialUser(
            decoded.uid,
            decoded.email ?? '',
            typeof decoded.name === 'string' ? decoded.name : undefined,
            typeof decoded.picture === 'string' ? decoded.picture : undefined,
          );
          clearTimeout(authTimeout);
          authedUserId = profile.id;
          authedDisplayName = profile.displayName;
          authedAvatar = profile.avatarUrl;
          userShowOnline.set(profile.id, profile.showOnline);

          const set = onlineSockets.get(profile.id) ?? new Set<WebSocket>();
          set.add(ws);
          onlineSockets.set(profile.id, set);

          sendJson(ws, {
            type: 'auth:ok',
            userId: profile.id,
            onlineUserIds: getVisibleOnlineUserIds(),
          });
          broadcastPresence(profile.id, true);
        } catch (err) {
          console.error('WS auth error:', err);
          ws.close(4003, 'Invalid token');
        }
        return;
      }

      const userId = authedUserId;

      if (type === 'typing') {
        const convId = parsePositiveInt(msg.conversationId);
        if (!convId || !(await isConversationMember(convId, userId))) return;
        const memberIds = await getConversationMemberIds(convId);
        emitToUsers(
          memberIds.filter((id) => id !== userId),
          { type: 'typing', conversationId: convId, userId, isTyping: Boolean(msg.isTyping) },
        );
        return;
      }

      if (type === 'call:invite') {
        const convId = parsePositiveInt(msg.conversationId);
        const mode = msg.mode === 'video' ? 'video' : 'audio';
        if (!convId || !(await isConversationMember(convId, userId))) return;
        const memberIds = await getConversationMemberIds(convId);
        const blocked = await getBlockedRelations(userId);
        const recipients = memberIds.filter((id) => id !== userId && !blocked.has(id));

        const room = callRooms.get(convId) ?? new Set<number>();
        room.add(userId);
        callRooms.set(convId, room);
        await createCallLog(convId, userId, mode);

        emitToUsers(recipients, {
          type: 'call:incoming',
          conversationId: convId,
          mode,
          fromUser: {
            id: userId,
            displayName: authedDisplayName,
            avatarUrl: authedAvatar,
          },
          isGroup: memberIds.length > 2 || Boolean(msg.isGroup),
          roomName: typeof msg.roomName === 'string' ? msg.roomName.slice(0, 60) : authedDisplayName,
        });
        for (const rId of recipients) {
          if (!onlineSockets.get(rId)?.size) {
            await createNotification(
              rId,
              userId,
              'call',
              `Missed ${mode} call from ${authedDisplayName}`,
              convId,
            );
          }
        }
        return;
      }

      if (type === 'call:accept') {
        const convId = parsePositiveInt(msg.conversationId);
        if (!convId || !(await isConversationMember(convId, userId))) return;
        const room = callRooms.get(convId) ?? new Set<number>();
        const existingPeers = Array.from(room).filter((id) => id !== userId);
        room.add(userId);
        callRooms.set(convId, room);

        sendJson(ws, { type: 'call:peers', conversationId: convId, peerIds: existingPeers });
        emitToUsers(existingPeers, {
          type: 'call:peer-joined',
          conversationId: convId,
          userId,
          displayName: authedDisplayName,
          avatarUrl: authedAvatar,
        });
        return;
      }

      if (type === 'call:reject') {
        const convId = parsePositiveInt(msg.conversationId);
        if (!convId || !(await isConversationMember(convId, userId))) return;
        const memberIds = await getConversationMemberIds(convId);
        emitToUsers(
          memberIds.filter((id) => id !== userId),
          { type: 'call:rejected', conversationId: convId, userId },
        );
        const room = callRooms.get(convId);
        if (room && room.size <= 1 && memberIds.length === 2) {
          callRooms.delete(convId);
          await finishCallLog(convId, 'rejected');
        }
        return;
      }

      if (type === 'call:leave') {
        const convId = parsePositiveInt(msg.conversationId);
        if (!convId) return;
        const room = callRooms.get(convId);
        if (room) {
          room.delete(userId);
          const remaining = Array.from(room);
          emitToUsers(remaining, { type: 'call:peer-left', conversationId: convId, userId });
          if (remaining.length === 0) {
            callRooms.delete(convId);
            await finishCallLog(convId, 'ended');
          }
        }
        return;
      }

      if (type === 'webrtc:offer' || type === 'webrtc:answer' || type === 'webrtc:ice') {
        const convId = parsePositiveInt(msg.conversationId);
        const targetUserId = parsePositiveInt(msg.targetUserId);
        if (!convId || !targetUserId) return;
        const member = await isConversationMember(convId, userId);
        const targetMember = await isConversationMember(convId, targetUserId);
        if (!member || !targetMember) return;
        emitToUsers([targetUserId], {
          type,
          conversationId: convId,
          fromUserId: userId,
          fromDisplayName: authedDisplayName,
          data: msg.data,
        });
      }
    });

    ws.on('close', () => {
      clearTimeout(authTimeout);
      if (authedUserId === null) return;
      const set = onlineSockets.get(authedUserId);
      if (set) {
        set.delete(ws);
        if (set.size === 0) {
          onlineSockets.delete(authedUserId);
          leaveAllCalls(authedUserId);
          broadcastPresence(authedUserId, false);
          void updateLastActive(authedUserId);
        }
      }
    });
  });

  // === Vite Middleware (Dev) or Static Assets (Prod) ===
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get(/^(?!\/api(?:\/|$)|\/ws(?:\/|$)).*/, (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  server.listen(PORT, HOST, () => {
    console.log(`3X Unblocked Games + 3X SOCIAL running on http://${HOST}:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

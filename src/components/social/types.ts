export interface SocialProfile {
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
  isOnline?: boolean;
}

export interface SocialPost {
  id: number;
  content: string;
  mediaUrl: string | null;
  mediaType: 'text' | 'image' | 'video' | string;
  createdAt: string;
  author: {
    id: number;
    username: string;
    displayName: string;
    avatarUrl: string;
    isFollowing?: boolean;
  };
  likesCount: number;
  commentsCount: number;
  likedByMe: boolean;
}

export interface SocialComment {
  id: number;
  content: string;
  createdAt: string;
  author: {
    id: number;
    username: string;
    displayName: string;
    avatarUrl: string;
  };
}

export interface SocialConversationMember {
  id: number;
  username: string;
  displayName: string;
  avatarUrl: string;
  showOnline: boolean;
  lastActiveAt: string;
  role: string;
  isOnline?: boolean;
}

export interface SocialConversation {
  id: number;
  isGroup: boolean;
  name: string | null;
  avatarUrl: string | null;
  myRole: string;
  updatedAt: string;
  members: SocialConversationMember[];
  unreadCount: number;
  lastMessage: {
    id: number;
    content: string;
    mediaType: string;
    senderId: number;
    createdAt: string;
  } | null;
}

export interface SocialMessage {
  id: number;
  conversationId: number;
  senderId: number;
  content: string;
  mediaUrl: string | null;
  mediaType: string;
  deleted: boolean;
  createdAt: string;
  sender: {
    id: number;
    username: string;
    displayName: string;
    avatarUrl: string;
  };
}

export interface SocialNotification {
  id: number;
  type: string;
  entityId: number | null;
  message: string;
  isRead: boolean;
  createdAt: string;
  actor: {
    id: number;
    username: string;
    displayName: string;
    avatarUrl: string;
  };
}

export interface SocialCallLog {
  id: number;
  conversationId: number;
  mode: string;
  status: string;
  startedAt: string;
  endedAt: string | null;
  caller: {
    id: number;
    username: string;
    displayName: string;
    avatarUrl: string;
  };
  convName: string | null;
  isGroup: boolean;
}

export interface IncomingCall {
  conversationId: number;
  mode: 'audio' | 'video';
  fromUser: {
    id: number;
    displayName: string;
    avatarUrl: string;
  };
  isGroup: boolean;
  roomName: string;
}

export interface ActiveCallState {
  conversationId: number;
  roomName: string;
  mode: 'audio' | 'video';
  isGroup: boolean;
  status: 'calling' | 'connected';
  localStream: MediaStream | null;
  remotePeers: Array<{
    userId: number;
    displayName: string;
    stream: MediaStream | null;
  }>;
  muted: boolean;
  cameraOff: boolean;
  error: string | null;
}

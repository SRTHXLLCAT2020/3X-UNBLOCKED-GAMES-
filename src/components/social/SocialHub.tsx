import { useCallback, useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { onAuthStateChanged, type User as FirebaseUser } from 'firebase/auth';
import {
  Bell,
  Compass,
  Home,
  ImagePlus,
  Lock,
  LogOut,
  MessageCircle,
  PhoneCall,
  PlusSquare,
  Search,
  Settings,
  ShieldCheck,
  User as UserIcon,
  Users,
  Video,
} from 'lucide-react';
import { auth, authFetch, logOutSocial, requestPasswordReset } from '../../lib/firebase';
import { AppsGateView } from './AppsGateView';
import { PopularSocialApps } from './PopularSocialApps';
import { SocialAuthPanel } from './SocialAuthPanel';
import { SocialAvatar } from './SocialAvatar';
import { SocialCallOverlay } from './SocialCallOverlay';
import { SocialLogo3X } from './SocialLogo3X';
import { SocialMessagesView } from './SocialMessagesView';
import { SocialPostCard } from './SocialPostCard';
import { useSocialSocket } from './useSocialSocket';
import type {
  SocialCallLog,
  SocialConversation,
  SocialMessage,
  SocialNotification,
  SocialPost,
  SocialProfile,
} from './types';

type SocialTab =
  | 'home'
  | 'explore'
  | 'create'
  | 'notifications'
  | 'messages'
  | 'groups'
  | 'calls'
  | 'profile'
  | 'settings';

export function SocialHub({
  gateToken,
  onUnlocked,
  onLock,
  onBackToGames,
}: {
  gateToken: string | null;
  onUnlocked: (token: string) => void;
  onLock: () => void;
  onBackToGames: () => void;
}) {
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [me, setMe] = useState<SocialProfile | null>(null);
  const [tab, setTab] = useState<SocialTab>('home');
  const [errorBanner, setErrorBanner] = useState('');

  const [posts, setPosts] = useState<SocialPost[]>([]);
  const [exploreQuery, setExploreQuery] = useState('');
  const [foundUsers, setFoundUsers] = useState<SocialProfile[]>([]);
  const [notifications, setNotifications] = useState<SocialNotification[]>([]);
  const [conversations, setConversations] = useState<SocialConversation[]>([]);
  const [selectedConvId, setSelectedConvId] = useState<number | null>(null);
  const [messages, setMessages] = useState<SocialMessage[]>([]);
  const [callLogs, setCallLogs] = useState<SocialCallLog[]>([]);
  const [blockedUsers, setBlockedUsers] = useState<SocialProfile[]>([]);
  const [viewedProfile, setViewedProfile] = useState<{ user: SocialProfile; posts: SocialPost[] } | null>(null);

  // Composer state
  const [postText, setPostText] = useState('');
  const [postMedia, setPostMedia] = useState<{ url: string; mediaType: 'image' | 'video' } | null>(null);
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [posting, setPosting] = useState(false);
  const postFileRef = useRef<HTMLInputElement | null>(null);

  // Settings / Profile Edit state
  const [editUsername, setEditUsername] = useState('');
  const [editDisplayName, setEditDisplayName] = useState('');
  const [editBio, setEditBio] = useState('');
  const [editAvatar, setEditAvatar] = useState('');
  const [editPrivate, setEditPrivate] = useState(false);
  const [editShowOnline, setEditShowOnline] = useState(true);
  const [settingsNotice, setSettingsNotice] = useState('');
  const avatarFileRef = useRef<HTMLInputElement | null>(null);

  const selectedConvRef = useRef<number | null>(null);
  selectedConvRef.current = selectedConvId;

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setFirebaseUser(u);
      setAuthReady(true);
      if (!u) {
        setMe(null);
        setPosts([]);
        setConversations([]);
        setMessages([]);
        setNotifications([]);
      }
    });
    return () => unsub();
  }, []);

  const refreshConversations = useCallback(async () => {
    try {
      const res = await authFetch('/api/social/conversations');
      const data = await res.json();
      if (res.ok && Array.isArray(data.conversations)) {
        setConversations(data.conversations);
      }
    } catch {
      // handled gracefully
    }
  }, []);

  const refreshNotifications = useCallback(async () => {
    try {
      const res = await authFetch('/api/social/notifications');
      const data = await res.json();
      if (res.ok && Array.isArray(data.notifications)) {
        setNotifications(data.notifications);
      }
    } catch {
      // ignore
    }
  }, []);

  const handleIncomingMessage = useCallback(
    (msg: SocialMessage) => {
      if (selectedConvRef.current === msg.conversationId) {
        setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
      }
      void refreshConversations();
    },
    [refreshConversations],
  );

  const handleIncomingDelete = useCallback((convId: number, msgId: number) => {
    if (selectedConvRef.current === convId) {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === msgId ? { ...m, deleted: true, content: '', mediaUrl: null, mediaType: 'deleted' } : m,
        ),
      );
    }
  }, []);

  const handleIncomingNotification = useCallback(() => {
    void refreshNotifications();
  }, [refreshNotifications]);

  const {
    onlineUserIds,
    typingByConv,
    incomingCall,
    activeCall,
    startCall,
    acceptIncomingCall,
    rejectIncomingCall,
    endCall,
    toggleMute,
    toggleCamera,
    sendTyping,
  } = useSocialSocket({
    enabled: Boolean(gateToken && firebaseUser && me),
    onMessage: handleIncomingMessage,
    onMessageDeleted: handleIncomingDelete,
    onNotification: handleIncomingNotification,
    onGroupUpdated: () => void refreshConversations(),
  });

  // Load initial social profile when signed in & unlocked
  useEffect(() => {
    if (!gateToken || !firebaseUser) return;
    let active = true;
    setErrorBanner('');
    authFetch('/api/social/me')
      .then((r) => r.json().then((d) => ({ ok: r.ok, d })))
      .then(({ ok, d }) => {
        if (!active) return;
        if (ok && d.user) {
          setMe(d.user);
          setEditUsername(d.user.username);
          setEditDisplayName(d.user.displayName);
          setEditBio(d.user.bio);
          setEditAvatar(d.user.avatarUrl);
          setEditPrivate(d.user.isPrivate);
          setEditShowOnline(d.user.showOnline);
        } else {
          setErrorBanner(d.error || 'Could not load your 3X SOCIAL profile.');
        }
      })
      .catch(() => {
        if (active) setErrorBanner('Network error while connecting to 3X SOCIAL.');
      });
    void refreshConversations();
    void refreshNotifications();
    return () => {
      active = false;
    };
  }, [gateToken, firebaseUser, refreshConversations, refreshNotifications]);

  const loadFeed = useCallback(
    async (feedTab: 'home' | 'explore', q = '') => {
      if (!firebaseUser) return;
      try {
        const res = await authFetch(
          `/api/social/feed?tab=${feedTab}&q=${encodeURIComponent(q)}`,
        );
        const data = await res.json();
        if (res.ok && Array.isArray(data.posts)) {
          setPosts(data.posts);
        }
      } catch {
        // ignore
      }
    },
    [firebaseUser],
  );

  useEffect(() => {
    if (!me) return;
    if (tab === 'home') {
      void loadFeed('home');
    } else if (tab === 'explore') {
      void loadFeed('explore', exploreQuery);
      authFetch(`/api/social/users?q=${encodeURIComponent(exploreQuery)}`)
        .then((r) => r.json())
        .then((d) => {
          if (Array.isArray(d.users)) setFoundUsers(d.users);
        })
        .catch(() => {});
    } else if (tab === 'notifications') {
      void refreshNotifications();
      void authFetch('/api/social/notifications/read', { method: 'POST' });
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    } else if (tab === 'calls') {
      authFetch('/api/social/calls')
        .then((r) => r.json())
        .then((d) => {
          if (Array.isArray(d.calls)) setCallLogs(d.calls);
        })
        .catch(() => {});
    } else if (tab === 'settings') {
      authFetch('/api/social/blocks')
        .then((r) => r.json())
        .then((d) => {
          if (Array.isArray(d.users)) setBlockedUsers(d.users);
        })
        .catch(() => {});
    } else if (tab === 'profile') {
      void openProfile(me.username);
    }
  }, [tab, me?.id, exploreQuery, loadFeed, refreshNotifications]);

  // Load messages when selecting a conversation
  useEffect(() => {
    if (!selectedConvId || !me) return;
    let active = true;
    authFetch(`/api/social/conversations/${selectedConvId}/messages`)
      .then((r) => r.json())
      .then((d) => {
        if (active && Array.isArray(d.messages)) {
          setMessages(d.messages);
          void refreshConversations();
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [selectedConvId, me?.id, refreshConversations]);

  const openProfile = async (username: string) => {
    const res = await authFetch(`/api/social/users/${encodeURIComponent(username)}`);
    const data = await res.json();
    if (res.ok && data.user) {
      setViewedProfile({ user: data.user, posts: data.posts ?? [] });
      setTab('profile');
    }
  };

  const uploadFile = async (file: File) => {
    const form = new FormData();
    form.append('file', file);
    const res = await authFetch('/api/social/upload', { method: 'POST', body: form });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Upload failed.');
    return data as { url: string; mediaType: 'image' | 'video' };
  };

  const handlePostMediaPick = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingMedia(true);
    setErrorBanner('');
    try {
      setPostMedia(await uploadFile(file));
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploadingMedia(false);
      e.target.value = '';
    }
  };

  const handleAvatarPick = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const uploaded = await uploadFile(file);
      if (uploaded.mediaType === 'image') {
        setEditAvatar(uploaded.url);
      }
    } catch (err) {
      setSettingsNotice(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      e.target.value = '';
    }
  };

  const handleCreatePost = async (e: FormEvent) => {
    e.preventDefault();
    if ((!postText.trim() && !postMedia) || posting) return;
    setPosting(true);
    setErrorBanner('');
    try {
      const res = await authFetch('/api/social/posts', {
        method: 'POST',
        body: JSON.stringify({
          content: postText.trim(),
          mediaUrl: postMedia?.url ?? null,
          mediaType: postMedia?.mediaType ?? 'text',
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorBanner(data.error || 'Could not publish post.');
        return;
      }
      setPostText('');
      setPostMedia(null);
      if (data.post) setPosts((prev) => [data.post, ...prev]);
      setTab('home');
    } finally {
      setPosting(false);
    }
  };

  const handleLikeToggle = async (postId: number) => {
    const res = await authFetch(`/api/social/posts/${postId}/like`, { method: 'POST' });
    const data = await res.json();
    if (res.ok) {
      setPosts((prev) =>
        prev.map((p) =>
          p.id === postId ? { ...p, likedByMe: data.liked, likesCount: data.likesCount } : p,
        ),
      );
      setViewedProfile((prev) =>
        prev
          ? {
              ...prev,
              posts: prev.posts.map((p) =>
                p.id === postId ? { ...p, likedByMe: data.liked, likesCount: data.likesCount } : p,
              ),
            }
          : null,
      );
    }
  };

  const handleDeletePost = async (postId: number) => {
    const res = await authFetch(`/api/social/posts/${postId}`, { method: 'DELETE' });
    if (res.ok) {
      setPosts((prev) => prev.filter((p) => p.id !== postId));
      setViewedProfile((prev) =>
        prev ? { ...prev, posts: prev.posts.filter((p) => p.id !== postId) } : null,
      );
    }
  };

  const handleFollowToggle = async (userId: number, currentlyFollowing: boolean) => {
    const res = await authFetch(`/api/social/follow/${userId}`, {
      method: currentlyFollowing ? 'DELETE' : 'POST',
    });
    if (res.ok) {
      const nextFollow = !currentlyFollowing;
      setPosts((prev) =>
        prev.map((p) =>
          p.author.id === userId ? { ...p, author: { ...p.author, isFollowing: nextFollow } } : p,
        ),
      );
      setFoundUsers((prev) =>
        prev.map((u) => (u.id === userId ? { ...u, isFollowing: nextFollow } : u)),
      );
      setViewedProfile((prev) =>
        prev && prev.user.id === userId
          ? {
              ...prev,
              user: {
                ...prev.user,
                isFollowing: nextFollow,
                followersCount: (prev.user.followersCount ?? 0) + (nextFollow ? 1 : -1),
              },
            }
          : prev,
      );
    }
  };

  const handleBlockUser = async (userId: number) => {
    const res = await authFetch(`/api/social/block/${userId}`, { method: 'POST' });
    if (res.ok) {
      setPosts((prev) => prev.filter((p) => p.author.id !== userId));
      setFoundUsers((prev) => prev.filter((u) => u.id !== userId));
      if (viewedProfile?.user.id === userId) {
        setViewedProfile(null);
        setTab('home');
      }
    }
  };

  const handleUnblockUser = async (userId: number) => {
    const res = await authFetch(`/api/social/block/${userId}`, { method: 'DELETE' });
    if (res.ok) {
      setBlockedUsers((prev) => prev.filter((u) => u.id !== userId));
    }
  };

  const handleStartDm = async (userId: number) => {
    const res = await authFetch('/api/social/conversations', {
      method: 'POST',
      body: JSON.stringify({ userId }),
    });
    const data = await res.json();
    if (res.ok && data.conversationId) {
      await refreshConversations();
      setSelectedConvId(data.conversationId);
      setTab('messages');
    }
  };

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    setSettingsNotice('');
    const res = await authFetch('/api/social/me', {
      method: 'PATCH',
      body: JSON.stringify({
        username: editUsername.trim().toLowerCase(),
        displayName: editDisplayName.trim(),
        bio: editBio.trim(),
        avatarUrl: editAvatar,
        isPrivate: editPrivate,
        showOnline: editShowOnline,
      }),
    });
    const data = await res.json();
    if (res.ok && data.user) {
      setMe(data.user);
      setSettingsNotice('Profile and privacy settings saved.');
    } else {
      setSettingsNotice(data.error || 'Could not save changes.');
    }
  };

  // === Locked Gate ===
  if (!gateToken) {
    return <AppsGateView onUnlocked={onUnlocked} onCancel={onBackToGames} />;
  }

  const unreadNotifs = notifications.filter((n) => !n.isRead).length;
  const unreadMsgs = conversations.reduce((sum, c) => sum + c.unreadCount, 0);

  const navItems: Array<{ id: SocialTab; label: string; icon: typeof Home; badge?: number }> = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'explore', label: 'Explore', icon: Compass },
    { id: 'create', label: 'Create Post', icon: PlusSquare },
    { id: 'notifications', label: 'Notifications', icon: Bell, badge: unreadNotifs },
    { id: 'messages', label: 'Messages', icon: MessageCircle, badge: unreadMsgs },
    { id: 'groups', label: 'Groups', icon: Users },
    { id: 'calls', label: 'Calls', icon: PhoneCall },
    { id: 'profile', label: 'Profile', icon: UserIcon },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <div className="space-y-10">
      {/* Header banner inside Apps category */}
      <div className="rounded-3xl bg-gradient-to-r from-[#0C142B] via-[#171232] to-[#0D1326] border border-[#6366F1]/35 p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-[11px] font-display font-bold tracking-[0.2em] uppercase text-[#38BDF8] inline-flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5" />
            Apps &amp; Social Media Unlocked
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-black text-white tracking-tight">
            Popular Social Apps &amp; 3X SOCIAL
          </h1>
        </div>
        <button
          type="button"
          onClick={onLock}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/8 hover:bg-[#EF4444]/20 hover:text-[#FCA5A5] border border-white/12 text-xs font-semibold text-white cursor-pointer"
        >
          <Lock className="w-3.5 h-3.5" />
          Lock Category
        </button>
      </div>

      {/* Section 1: 15 Popular Social Apps */}
      <PopularSocialApps />

      {/* Section 2: 3X SOCIAL Platform */}
      <section className="space-y-5 pt-4 border-t border-white/10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <SocialLogo3X size={36} />
            <span className="text-xs text-[#94A3B8] hidden sm:inline">
              Original platform built by 3X
            </span>
          </div>
          {me && (
            <button
              type="button"
              onClick={() => void logOutSocial()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/8 hover:bg-white/14 text-xs font-semibold text-[#CBD5E1] cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Log Out
            </button>
          )}
        </div>

        {!authReady ? (
          <div className="rounded-2xl bg-[#0B0F1E] border border-white/10 p-10 text-center text-sm text-[#94A3B8]">
            Loading 3X SOCIAL...
          </div>
        ) : !firebaseUser || !me ? (
          <div className="space-y-3">
            {errorBanner && (
              <p className="max-w-lg mx-auto text-xs text-[#F87171] bg-[#EF4444]/10 border border-[#EF4444]/30 rounded-xl px-4 py-2.5 text-center">
                {errorBanner}
              </p>
            )}
            <SocialAuthPanel />
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 pb-16 lg:pb-0">
            {/* Desktop Left Sidebar */}
            <aside className="hidden lg:flex lg:col-span-3 flex-col gap-1.5 bg-[#0B0F1E] border border-white/10 rounded-2xl p-3 h-fit sticky top-20">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTab(item.id)}
                    className={`w-full px-3.5 py-2.5 rounded-xl flex items-center justify-between text-sm font-semibold transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8] ${
                      active
                        ? 'bg-gradient-to-r from-[#3B82F6]/25 to-[#9333EA]/25 text-white border border-[#6366F1]/50'
                        : 'text-[#94A3B8] hover:text-white hover:bg-white/5 border border-transparent'
                    }`}
                  >
                    <span className="inline-flex items-center gap-3">
                      <Icon className={`w-4 h-4 ${active ? 'text-[#38BDF8]' : ''}`} />
                      {item.label}
                    </span>
                    {Boolean(item.badge && item.badge > 0) && (
                      <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-[#38BDF8] text-[#07090F] text-[10px] font-bold flex items-center justify-center">
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </aside>

            {/* Main Content */}
            <div
              className={`space-y-4 ${
                tab === 'messages' || tab === 'groups' ? 'lg:col-span-9' : 'lg:col-span-6'
              }`}
            >
              {errorBanner && (
                <p className="text-xs text-[#F87171] bg-[#EF4444]/10 border border-[#EF4444]/30 rounded-xl px-4 py-2.5">
                  {errorBanner}
                </p>
              )}

              {/* HOME / CREATE POST */}
              {(tab === 'home' || tab === 'create') && (
                <div className="space-y-4">
                  <form
                    onSubmit={handleCreatePost}
                    className="rounded-2xl bg-[#0B0F1E] border border-white/10 p-4 space-y-3"
                  >
                    <div className="flex items-start gap-3">
                      <SocialAvatar src={me.avatarUrl} name={me.displayName} size={40} online />
                      <textarea
                        value={postText}
                        onChange={(e) => setPostText(e.target.value)}
                        rows={tab === 'create' ? 4 : 2}
                        maxLength={1500}
                        placeholder={`What's happening, ${me.displayName}?`}
                        className="flex-1 bg-transparent text-sm text-white placeholder:text-[#64748B] outline-none resize-none"
                      />
                    </div>

                    {postMedia && (
                      <div className="relative rounded-xl overflow-hidden border border-white/10 bg-[#07090F]">
                        {postMedia.mediaType === 'image' ? (
                          <img src={postMedia.url} alt="Upload preview" className="w-full max-h-64 object-cover" />
                        ) : (
                          <video src={postMedia.url} controls className="w-full max-h-64" />
                        )}
                        <button
                          type="button"
                          onClick={() => setPostMedia(null)}
                          className="absolute top-2 right-2 px-2.5 py-1 rounded-lg bg-black/70 text-white text-xs font-semibold cursor-pointer"
                        >
                          Remove
                        </button>
                      </div>
                    )}

                    <div className="flex items-center justify-between pt-2 border-t border-white/8">
                      <input
                        ref={postFileRef}
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm"
                        onChange={handlePostMediaPick}
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={() => postFileRef.current?.click()}
                        disabled={uploadingMedia}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/6 hover:bg-white/12 text-xs font-semibold text-[#38BDF8] cursor-pointer"
                      >
                        <ImagePlus className="w-4 h-4" />
                        {uploadingMedia ? 'Uploading...' : 'Photo / Video'}
                      </button>

                      <button
                        type="submit"
                        disabled={posting || uploadingMedia || (!postText.trim() && !postMedia)}
                        className="px-5 py-2 rounded-xl bg-gradient-to-r from-[#3B82F6] to-[#9333EA] hover:opacity-95 disabled:opacity-40 text-xs font-display font-bold text-white cursor-pointer"
                      >
                        {posting ? 'Posting...' : 'Post'}
                      </button>
                    </div>
                  </form>

                  {tab === 'home' &&
                    (posts.length === 0 ? (
                      <div className="rounded-2xl bg-[#0B0F1E] border border-white/10 p-10 text-center space-y-2">
                        <p className="font-display font-bold text-white">Your feed is ready</p>
                        <p className="text-xs text-[#94A3B8]">
                          Publish the first post above or explore accounts to follow.
                        </p>
                      </div>
                    ) : (
                      posts.map((post) => (
                        <SocialPostCard
                          key={post.id}
                          post={post}
                          myUserId={me.id}
                          isOnline={onlineUserIds.has(post.author.id)}
                          onLikeToggle={handleLikeToggle}
                          onDelete={handleDeletePost}
                          onFollowToggle={handleFollowToggle}
                          onBlockUser={handleBlockUser}
                          onViewProfile={openProfile}
                        />
                      ))
                    ))}
                </div>
              )}

              {/* EXPLORE */}
              {tab === 'explore' && (
                <div className="space-y-4">
                  <div className="relative">
                    <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="search"
                      value={exploreQuery}
                      onChange={(e) => setExploreQuery(e.target.value)}
                      placeholder="Search people and posts..."
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#0B0F1E] border border-white/10 focus:border-[#38BDF8] text-sm text-white outline-none"
                    />
                  </div>

                  {foundUsers.length > 0 && (
                    <div className="rounded-2xl bg-[#0B0F1E] border border-white/10 p-4 space-y-3">
                      <h3 className="font-display font-bold text-xs text-[#94A3B8] uppercase tracking-wider">
                        People
                      </h3>
                      <div className="space-y-2.5">
                        {foundUsers.map((u) => (
                          <div key={u.id} className="flex items-center justify-between gap-3">
                            <button
                              type="button"
                              onClick={() => openProfile(u.username)}
                              className="flex items-center gap-3 min-w-0 text-left cursor-pointer"
                            >
                              <SocialAvatar src={u.avatarUrl} name={u.displayName} size={38} online={u.isOnline} />
                              <div className="min-w-0">
                                <p className="font-display font-bold text-xs text-white truncate">{u.displayName}</p>
                                <p className="text-[11px] text-[#94A3B8] truncate">@{u.username}</p>
                              </div>
                            </button>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => handleStartDm(u.id)}
                                className="px-2.5 py-1.5 rounded-lg bg-white/8 hover:bg-white/15 text-[11px] font-semibold text-white cursor-pointer"
                              >
                                Message
                              </button>
                              <button
                                type="button"
                                onClick={() => handleFollowToggle(u.id, Boolean(u.isFollowing))}
                                className={`px-3 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer ${
                                  u.isFollowing ? 'bg-white/10 text-[#CBD5E1]' : 'bg-[#3B82F6] text-white'
                                }`}
                              >
                                {u.isFollowing ? 'Following' : 'Follow'}
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {posts.length === 0 ? (
                    <div className="rounded-2xl bg-[#0B0F1E] border border-white/10 p-10 text-center text-xs text-[#94A3B8]">
                      No posts matched your search yet.
                    </div>
                  ) : (
                    posts.map((post) => (
                      <SocialPostCard
                        key={post.id}
                        post={post}
                        myUserId={me.id}
                        isOnline={onlineUserIds.has(post.author.id)}
                        onLikeToggle={handleLikeToggle}
                        onDelete={handleDeletePost}
                        onFollowToggle={handleFollowToggle}
                        onBlockUser={handleBlockUser}
                        onViewProfile={openProfile}
                      />
                    ))
                  )}
                </div>
              )}

              {/* NOTIFICATIONS */}
              {tab === 'notifications' && (
                <div className="rounded-2xl bg-[#0B0F1E] border border-white/10 divide-y divide-white/8">
                  <div className="p-4">
                    <h3 className="font-display font-bold text-base text-white">Notifications</h3>
                  </div>
                  {notifications.length === 0 ? (
                    <p className="p-8 text-center text-xs text-[#94A3B8]">
                      No notifications yet. Likes, comments, follows, messages, and calls appear here.
                    </p>
                  ) : (
                    notifications.map((n) => (
                      <div key={n.id} className="p-4 flex items-center gap-3">
                        <SocialAvatar src={n.actor.avatarUrl} name={n.actor.displayName} size={36} />
                        <div className="min-w-0 flex-1">
                          <p className="text-xs sm:text-sm text-[#E2E8F0]">{n.message}</p>
                          <p className="text-[11px] text-[#64748B]">
                            {new Date(n.createdAt).toLocaleString()}
                          </p>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {/* MESSAGES & GROUPS */}
              {(tab === 'messages' || tab === 'groups') && (
                <SocialMessagesView
                  me={me}
                  conversations={conversations}
                  mode={tab}
                  selectedConvId={selectedConvId}
                  messages={messages}
                  onlineUserIds={onlineUserIds}
                  typingUserIds={
                    selectedConvId ? typingByConv.get(selectedConvId) ?? new Set<number>() : new Set<number>()
                  }
                  onSelectConversation={setSelectedConvId}
                  onRefreshConversations={refreshConversations}
                  onSendMessageLocal={(msg) => {
                    setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
                    void refreshConversations();
                  }}
                  onDeleteMessageLocal={(convId, msgId) => handleIncomingDelete(convId, msgId)}
                  onTyping={sendTyping}
                  onStartCall={startCall}
                />
              )}

              {/* CALLS */}
              {tab === 'calls' && (
                <div className="space-y-4">
                  <div className="rounded-2xl bg-[#0B0F1E] border border-white/10 p-4 space-y-3">
                    <h3 className="font-display font-bold text-base text-white">Start a Call</h3>
                    {conversations.length === 0 ? (
                      <p className="text-xs text-[#94A3B8]">
                        Start a direct message or create a group chat first to place real voice or video calls.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {conversations.map((c) => {
                          const label = c.isGroup
                            ? c.name || 'Group Chat'
                            : c.members.find((m) => m.id !== me.id)?.displayName || 'Call';
                          return (
                            <div
                              key={c.id}
                              className="flex items-center justify-between gap-2 rounded-xl bg-white/5 p-3"
                            >
                              <span className="font-semibold text-xs text-white truncate">{label}</span>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => startCall(c.id, label, 'audio', c.isGroup)}
                                  className="px-3 py-1.5 rounded-lg bg-[#22C55E]/20 hover:bg-[#22C55E] text-[#4ADE80] hover:text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                                >
                                  <PhoneCall className="w-3.5 h-3.5" /> Voice
                                </button>
                                <button
                                  type="button"
                                  onClick={() => startCall(c.id, label, 'video', c.isGroup)}
                                  className="px-3 py-1.5 rounded-lg bg-[#3B82F6]/20 hover:bg-[#3B82F6] text-[#60A5FA] hover:text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                                >
                                  <Video className="w-3.5 h-3.5" /> Video
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  <div className="rounded-2xl bg-[#0B0F1E] border border-white/10 divide-y divide-white/8">
                    <div className="p-4">
                      <h3 className="font-display font-bold text-sm text-white">Recent Call History</h3>
                    </div>
                    {callLogs.length === 0 ? (
                      <p className="p-6 text-center text-xs text-[#94A3B8]">No call history yet.</p>
                    ) : (
                      callLogs.map((cl) => (
                        <div key={cl.id} className="p-3.5 flex items-center justify-between gap-2 text-xs">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <SocialAvatar src={cl.caller.avatarUrl} name={cl.caller.displayName} size={32} />
                            <div className="min-w-0">
                              <p className="text-white font-semibold truncate">
                                {cl.isGroup ? cl.convName || 'Group Call' : cl.caller.displayName}
                              </p>
                              <p className="text-[#94A3B8]">
                                {cl.mode} · {cl.status} · {new Date(cl.startedAt).toLocaleString()}
                              </p>
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {/* PROFILE */}
              {tab === 'profile' && viewedProfile && (
                <div className="space-y-4">
                  <div className="rounded-2xl bg-[#0B0F1E] border border-white/10 p-6 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div className="flex items-center gap-4">
                        <SocialAvatar
                          src={viewedProfile.user.avatarUrl}
                          name={viewedProfile.user.displayName}
                          size={72}
                          online={onlineUserIds.has(viewedProfile.user.id)}
                        />
                        <div>
                          <h2 className="font-display text-xl font-extrabold text-white">
                            {viewedProfile.user.displayName}
                          </h2>
                          <p className="text-xs text-[#94A3B8]">@{viewedProfile.user.username}</p>
                          {viewedProfile.user.isPrivate && (
                            <span className="inline-flex items-center gap-1 mt-1 text-[11px] text-[#A855F7]">
                              <Lock className="w-3 h-3" /> Private account
                            </span>
                          )}
                        </div>
                      </div>

                      {viewedProfile.user.id === me.id ? (
                        <button
                          type="button"
                          onClick={() => setTab('settings')}
                          className="px-4 py-2 rounded-xl bg-white/8 hover:bg-white/15 text-xs font-semibold text-white cursor-pointer"
                        >
                          Edit Profile
                        </button>
                      ) : (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleStartDm(viewedProfile.user.id)}
                            className="px-4 py-2 rounded-xl bg-white/8 hover:bg-white/15 text-xs font-semibold text-white cursor-pointer"
                          >
                            Message
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handleFollowToggle(
                                viewedProfile.user.id,
                                Boolean(viewedProfile.user.isFollowing),
                              )
                            }
                            className="px-4 py-2 rounded-xl bg-[#3B82F6] text-white text-xs font-bold cursor-pointer"
                          >
                            {viewedProfile.user.isFollowing ? 'Following' : 'Follow'}
                          </button>
                        </div>
                      )}
                    </div>

                    {viewedProfile.user.bio && (
                      <p className="text-sm text-[#CBD5E1]">{viewedProfile.user.bio}</p>
                    )}

                    <div className="flex items-center gap-6 pt-2 border-t border-white/8 text-xs text-[#94A3B8]">
                      <span>
                        <strong className="text-white font-mono">{viewedProfile.user.postsCount ?? 0}</strong> Posts
                      </span>
                      <span>
                        <strong className="text-white font-mono">{viewedProfile.user.followersCount ?? 0}</strong> Followers
                      </span>
                      <span>
                        <strong className="text-white font-mono">{viewedProfile.user.followingCount ?? 0}</strong> Following
                      </span>
                    </div>
                  </div>

                  {viewedProfile.posts.length === 0 ? (
                    <div className="rounded-2xl bg-[#0B0F1E] border border-white/10 p-8 text-center text-xs text-[#94A3B8]">
                      No visible posts yet.
                    </div>
                  ) : (
                    viewedProfile.posts.map((post) => (
                      <SocialPostCard
                        key={post.id}
                        post={post}
                        myUserId={me.id}
                        isOnline={onlineUserIds.has(post.author.id)}
                        onLikeToggle={handleLikeToggle}
                        onDelete={handleDeletePost}
                        onFollowToggle={handleFollowToggle}
                        onBlockUser={handleBlockUser}
                        onViewProfile={openProfile}
                      />
                    ))
                  )}
                </div>
              )}

              {/* SETTINGS */}
              {tab === 'settings' && (
                <div className="space-y-4">
                  <form
                    onSubmit={handleSaveSettings}
                    className="rounded-2xl bg-[#0B0F1E] border border-white/10 p-5 space-y-4"
                  >
                    <h3 className="font-display font-bold text-base text-white">Account &amp; Privacy Settings</h3>

                    <div className="flex items-center gap-4">
                      <SocialAvatar src={editAvatar} name={editDisplayName || me.displayName} size={56} />
                      <input
                        ref={avatarFileRef}
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/gif"
                        onChange={handleAvatarPick}
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={() => avatarFileRef.current?.click()}
                        className="px-3.5 py-2 rounded-xl bg-white/8 hover:bg-white/15 text-xs font-semibold text-[#38BDF8] cursor-pointer"
                      >
                        Upload Profile Picture
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-[#CBD5E1] mb-1">Display Name</label>
                        <input
                          type="text"
                          required
                          maxLength={50}
                          value={editDisplayName}
                          onChange={(e) => setEditDisplayName(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl bg-[#07090F] border border-white/10 text-xs text-white outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#CBD5E1] mb-1">Username</label>
                        <input
                          type="text"
                          required
                          maxLength={24}
                          value={editUsername}
                          onChange={(e) => setEditUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))}
                          className="w-full px-3 py-2 rounded-xl bg-[#07090F] border border-white/10 text-xs text-white outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-[#CBD5E1] mb-1">Bio</label>
                      <textarea
                        rows={3}
                        maxLength={240}
                        value={editBio}
                        onChange={(e) => setEditBio(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-[#07090F] border border-white/10 text-xs text-white outline-none resize-none"
                      />
                    </div>

                    <div className="space-y-2.5 pt-2 border-t border-white/8">
                      <label className="flex items-center justify-between text-xs text-[#E2E8F0] cursor-pointer">
                        <span>Private account (only followers see your posts)</span>
                        <input
                          type="checkbox"
                          checked={editPrivate}
                          onChange={(e) => setEditPrivate(e.target.checked)}
                          className="accent-[#38BDF8] w-4 h-4"
                        />
                      </label>
                      <label className="flex items-center justify-between text-xs text-[#E2E8F0] cursor-pointer">
                        <span>Show online activity status</span>
                        <input
                          type="checkbox"
                          checked={editShowOnline}
                          onChange={(e) => setEditShowOnline(e.target.checked)}
                          className="accent-[#38BDF8] w-4 h-4"
                        />
                      </label>
                    </div>

                    {settingsNotice && (
                      <p className="text-xs text-[#38BDF8]">{settingsNotice}</p>
                    )}

                    <div className="flex flex-wrap items-center gap-3">
                      <button
                        type="submit"
                        className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#3B82F6] to-[#9333EA] text-white font-display font-bold text-xs cursor-pointer"
                      >
                        Save Changes
                      </button>
                      {firebaseUser.email && (
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await requestPasswordReset(firebaseUser.email!);
                              setSettingsNotice('Password reset email sent.');
                            } catch {
                              setSettingsNotice('Password reset is available for email/password accounts.');
                            }
                          }}
                          className="px-4 py-2.5 rounded-xl bg-white/8 hover:bg-white/14 text-xs font-semibold text-[#CBD5E1] cursor-pointer"
                        >
                          Send Password Reset
                        </button>
                      )}
                    </div>
                  </form>

                  <div className="rounded-2xl bg-[#0B0F1E] border border-white/10 p-5 space-y-3">
                    <h4 className="font-display font-bold text-sm text-white">Blocked Users</h4>
                    {blockedUsers.length === 0 ? (
                      <p className="text-xs text-[#94A3B8]">You have not blocked any users.</p>
                    ) : (
                      blockedUsers.map((u) => (
                        <div key={u.id} className="flex items-center justify-between gap-2 text-xs">
                          <span className="text-white">@{u.username}</span>
                          <button
                            type="button"
                            onClick={() => handleUnblockUser(u.id)}
                            className="text-[#38BDF8] hover:text-white font-semibold cursor-pointer"
                          >
                            Unblock
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Desktop Right Activity Panel */}
            {tab !== 'messages' && tab !== 'groups' && (
              <aside className="hidden lg:block lg:col-span-3 space-y-4 h-fit sticky top-20">
                <div className="rounded-2xl bg-[#0B0F1E] border border-white/10 p-4 space-y-3">
                  <div className="flex items-center gap-3">
                    <SocialAvatar src={me.avatarUrl} name={me.displayName} size={42} online />
                    <div className="min-w-0">
                      <p className="font-display font-bold text-sm text-white truncate">{me.displayName}</p>
                      <p className="text-[11px] text-[#94A3B8] truncate">@{me.username}</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-center pt-2 border-t border-white/8 text-[11px] text-[#94A3B8]">
                    <div>
                      <p className="font-mono font-bold text-sm text-white">{me.followersCount ?? 0}</p>
                      Followers
                    </div>
                    <div>
                      <p className="font-mono font-bold text-sm text-white">{me.followingCount ?? 0}</p>
                      Following
                    </div>
                  </div>
                </div>

                <div className="rounded-2xl bg-[#0B0F1E] border border-white/10 p-4 space-y-2.5">
                  <h4 className="font-display font-bold text-xs text-[#94A3B8] uppercase tracking-wider">
                    Recent Activity
                  </h4>
                  {notifications.length === 0 ? (
                    <p className="text-xs text-[#64748B]">No recent notifications yet.</p>
                  ) : (
                    notifications.slice(0, 4).map((n) => (
                      <p key={n.id} className="text-xs text-[#CBD5E1] line-clamp-2">
                        {n.message}
                      </p>
                    ))
                  )}
                </div>
              </aside>
            )}
          </div>
        )}
      </section>

      {/* Mobile & Tablet Bottom Navigation for 3X SOCIAL */}
      {me && (
        <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-[#07090F]/95 backdrop-blur-md border-t border-white/10 flex items-center justify-around gap-0.5 overflow-x-auto no-scrollbar px-1.5 py-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
          {([
            ['home', Home, 'Home'],
            ['explore', Compass, 'Explore'],
            ['create', PlusSquare, 'Post'],
            ['messages', MessageCircle, 'Chat'],
            ['groups', Users, 'Groups'],
            ['calls', PhoneCall, 'Calls'],
            ['notifications', Bell, 'Alerts'],
            ['profile', UserIcon, 'Me'],
            ['settings', Settings, 'More'],
          ] as const).map(([id, Icon, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold min-w-[38px] min-h-[44px] px-1 py-1 rounded-lg cursor-pointer touch-manipulation ${
                tab === id ? 'text-[#38BDF8] bg-white/5' : 'text-[#94A3B8]'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">{label}</span>
              <span className="sm:hidden">{label.slice(0, 4)}</span>
            </button>
          ))}
        </nav>
      )}

      {/* Real WebRTC Incoming / Active Call UI */}
      <SocialCallOverlay
        incomingCall={incomingCall}
        activeCall={activeCall}
        onAccept={acceptIncomingCall}
        onReject={rejectIncomingCall}
        onEnd={endCall}
        onToggleMute={toggleMute}
        onToggleCamera={toggleCamera}
      />
    </div>
  );
}

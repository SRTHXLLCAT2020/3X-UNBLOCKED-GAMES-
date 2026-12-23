import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  ImagePlus,
  MessageSquarePlus,
  Phone,
  Search,
  Send,
  Trash2,
  UserMinus,
  UserPlus,
  Users,
  Video,
  X,
} from 'lucide-react';
import { authFetch } from '../../lib/firebase';
import { SocialAvatar } from './SocialAvatar';
import type {
  SocialConversation,
  SocialMessage,
  SocialProfile,
} from './types';

function formatTime(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function formatLastActive(iso: string): string {
  const min = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (min < 2) return 'Active just now';
  if (min < 60) return `Active ${min}m ago`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `Active ${hr}h ago`;
  return `Active ${new Date(iso).toLocaleDateString()}`;
}

export function SocialMessagesView({
  me,
  conversations,
  mode,
  selectedConvId,
  messages,
  onlineUserIds,
  typingUserIds,
  onSelectConversation,
  onRefreshConversations,
  onSendMessageLocal,
  onDeleteMessageLocal,
  onTyping,
  onStartCall,
}: {
  me: SocialProfile;
  conversations: SocialConversation[];
  mode: 'messages' | 'groups';
  selectedConvId: number | null;
  messages: SocialMessage[];
  onlineUserIds: Set<number>;
  typingUserIds: Set<number>;
  onSelectConversation: (convId: number | null) => void;
  onRefreshConversations: () => Promise<void>;
  onSendMessageLocal: (msg: SocialMessage) => void;
  onDeleteMessageLocal: (convId: number, msgId: number) => void;
  onTyping: (convId: number, isTyping: boolean) => void;
  onStartCall: (conversationId: number, roomName: string, callMode: 'audio' | 'video', isGroup: boolean) => void;
}) {
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [attachment, setAttachment] = useState<{ url: string; mediaType: 'image' | 'video' } | null>(null);
  const [error, setError] = useState('');

  const [showNewDm, setShowNewDm] = useState(false);
  const [showNewGroup, setShowNewGroup] = useState(false);
  const [showMembers, setShowMembers] = useState(false);
  const [userSearch, setUserSearch] = useState('');
  const [foundUsers, setFoundUsers] = useState<SocialProfile[]>([]);

  const [groupName, setGroupName] = useState('');
  const [groupAvatar, setGroupAvatar] = useState('');
  const [groupMemberIds, setGroupMemberIds] = useState<number[]>([]);
  const [editGroupName, setEditGroupName] = useState('');

  const endRef = useRef<HTMLDivElement | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const groupFileRef = useRef<HTMLInputElement | null>(null);
  const typingTimerRef = useRef<number | undefined>(undefined);

  const visibleConversations = conversations.filter((c) =>
    mode === 'groups' ? c.isGroup : true,
  );
  const activeConv = conversations.find((c) => c.id === selectedConvId) ?? null;

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, selectedConvId]);

  useEffect(() => {
    if (activeConv?.isGroup) {
      setEditGroupName(activeConv.name || '');
    }
  }, [activeConv?.id, activeConv?.name, activeConv?.isGroup]);

  useEffect(() => {
    if (!showNewDm && !showNewGroup && !showMembers) return;
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      try {
        const res = await authFetch(`/api/social/users?q=${encodeURIComponent(userSearch)}`);
        const data = await res.json();
        if (!cancelled && res.ok && Array.isArray(data.users)) {
          setFoundUsers(data.users);
        }
      } catch {
        // ignore search error
      }
    }, 200);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [userSearch, showNewDm, showNewGroup, showMembers]);

  const getConvTitle = (conv: SocialConversation) => {
    if (conv.isGroup) return conv.name || 'Group Chat';
    const other = conv.members.find((m) => m.id !== me.id);
    return other ? other.displayName : 'Direct Message';
  };

  const getConvAvatar = (conv: SocialConversation) => {
    if (conv.isGroup) return conv.avatarUrl;
    const other = conv.members.find((m) => m.id !== me.id);
    return other?.avatarUrl ?? null;
  };

  const isConvOnline = (conv: SocialConversation) => {
    if (conv.isGroup) {
      return conv.members.some((m) => m.id !== me.id && m.showOnline && onlineUserIds.has(m.id));
    }
    const other = conv.members.find((m) => m.id !== me.id);
    return Boolean(other && other.showOnline && onlineUserIds.has(other.id));
  };

  const uploadMediaFile = async (file: File) => {
    const form = new FormData();
    form.append('file', file);
    const res = await authFetch('/api/social/upload', { method: 'POST', body: form });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Upload failed.');
    return data as { url: string; mediaType: 'image' | 'video' };
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setUploading(true);
    try {
      const uploaded = await uploadMediaFile(file);
      setAttachment(uploaded);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleGroupAvatarChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const uploaded = await uploadMediaFile(file);
      if (uploaded.mediaType === 'image') {
        setGroupAvatar(uploaded.url);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Avatar upload failed.');
    } finally {
      e.target.value = '';
    }
  };

  const handleSend = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeConv || (!text.trim() && !attachment) || sending) return;
    setSending(true);
    setError('');
    try {
      const res = await authFetch(`/api/social/conversations/${activeConv.id}/messages`, {
        method: 'POST',
        body: JSON.stringify({
          content: text.trim(),
          mediaUrl: attachment?.url ?? null,
          mediaType: attachment?.mediaType ?? 'text',
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to send message.');
        return;
      }
      if (data.message) {
        onSendMessageLocal(data.message);
      }
      setText('');
      setAttachment(null);
      onTyping(activeConv.id, false);
    } finally {
      setSending(false);
    }
  };

  const handleDeleteMsg = async (msgId: number) => {
    if (!activeConv) return;
    const res = await authFetch(`/api/social/messages/${msgId}`, { method: 'DELETE' });
    if (res.ok) {
      onDeleteMessageLocal(activeConv.id, msgId);
    }
  };

  const startDirectMessage = async (userId: number) => {
    const res = await authFetch('/api/social/conversations', {
      method: 'POST',
      body: JSON.stringify({ userId }),
    });
    const data = await res.json();
    if (res.ok && data.conversationId) {
      setShowNewDm(false);
      await onRefreshConversations();
      onSelectConversation(data.conversationId);
    } else {
      setError(data.error || 'Unable to start conversation.');
    }
  };

  const handleCreateGroup = async (e: FormEvent) => {
    e.preventDefault();
    if (!groupName.trim()) return;
    const res = await authFetch('/api/social/groups', {
      method: 'POST',
      body: JSON.stringify({
        name: groupName.trim(),
        avatarUrl: groupAvatar || null,
        memberIds: groupMemberIds,
      }),
    });
    const data = await res.json();
    if (res.ok && data.conversationId) {
      setShowNewGroup(false);
      setGroupName('');
      setGroupAvatar('');
      setGroupMemberIds([]);
      await onRefreshConversations();
      onSelectConversation(data.conversationId);
    } else {
      setError(data.error || 'Failed to create group.');
    }
  };

  const handleUpdateGroup = async () => {
    if (!activeConv || !editGroupName.trim()) return;
    const res = await authFetch(`/api/social/groups/${activeConv.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ name: editGroupName.trim() }),
    });
    if (res.ok) await onRefreshConversations();
  };

  const handleAddMember = async (userId: number) => {
    if (!activeConv) return;
    const res = await authFetch(`/api/social/groups/${activeConv.id}/members`, {
      method: 'POST',
      body: JSON.stringify({ userId }),
    });
    if (res.ok) await onRefreshConversations();
  };

  const handleRemoveMember = async (userId: number) => {
    if (!activeConv) return;
    const res = await authFetch(`/api/social/groups/${activeConv.id}/members/${userId}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      await onRefreshConversations();
      if (userId === me.id) {
        onSelectConversation(null);
        setShowMembers(false);
      }
    }
  };

  const otherDirectMember =
    activeConv && !activeConv.isGroup
      ? activeConv.members.find((m) => m.id !== me.id)
      : null;

  const typingNames = activeConv
    ? activeConv.members
        .filter((m) => m.id !== me.id && typingUserIds.has(m.id))
        .map((m) => m.displayName)
    : [];

  return (
    <div className="rounded-2xl bg-[#0B0F1E] border border-white/10 overflow-hidden grid grid-cols-1 md:grid-cols-12 min-h-[540px]">
      {/* Left: Conversations List */}
      <div
        className={`md:col-span-4 border-b md:border-b-0 md:border-r border-white/10 flex flex-col ${
          activeConv ? 'hidden md:flex' : 'flex'
        }`}
      >
        <div className="p-3.5 border-b border-white/10 flex items-center justify-between gap-2">
          <h3 className="font-display font-bold text-sm text-white">
            {mode === 'groups' ? 'Group Chats' : 'Messages'}
          </h3>
          <div className="flex items-center gap-1.5">
            {mode === 'messages' && (
              <button
                type="button"
                onClick={() => { setShowNewDm(true); setShowNewGroup(false); setUserSearch(''); }}
                className="p-2 rounded-lg bg-white/8 hover:bg-[#3B82F6] text-white cursor-pointer"
                title="New direct message"
                aria-label="New direct message"
              >
                <MessageSquarePlus className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={() => { setShowNewGroup(true); setShowNewDm(false); setUserSearch(''); }}
              className="p-2 rounded-lg bg-white/8 hover:bg-[#A855F7] text-white cursor-pointer"
              title="Create group chat"
              aria-label="Create group chat"
            >
              <Users className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-white/5">
          {visibleConversations.length === 0 ? (
            <div className="p-6 text-center space-y-2 text-xs text-[#94A3B8]">
              <p>
                {mode === 'groups'
                  ? 'No group chats yet. Create one to message and call together.'
                  : 'No conversations yet. Start a direct message or group chat.'}
              </p>
            </div>
          ) : (
            visibleConversations.map((conv) => {
              const active = conv.id === selectedConvId;
              const online = isConvOnline(conv);
              return (
                <button
                  key={conv.id}
                  type="button"
                  onClick={() => onSelectConversation(conv.id)}
                  className={`w-full p-3.5 flex items-center gap-3 text-left transition-colors cursor-pointer ${
                    active ? 'bg-[#3B82F6]/15 border-l-2 border-[#38BDF8]' : 'hover:bg-white/5'
                  }`}
                >
                  <SocialAvatar
                    src={getConvAvatar(conv)}
                    name={getConvTitle(conv)}
                    size={40}
                    online={online}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-display font-bold text-xs text-white truncate">
                        {getConvTitle(conv)}
                      </p>
                      {conv.unreadCount > 0 && (
                        <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-[#38BDF8] text-[#07090F] text-[10px] font-bold flex items-center justify-center">
                          {conv.unreadCount}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-[#94A3B8] truncate">
                      {conv.lastMessage
                        ? conv.lastMessage.mediaType === 'deleted'
                          ? 'Message deleted'
                          : conv.lastMessage.mediaType === 'image'
                          ? 'Photo'
                          : conv.lastMessage.mediaType === 'video'
                          ? 'Video'
                          : conv.lastMessage.content
                        : conv.isGroup
                        ? `${conv.members.length} members`
                        : 'Say hello'}
                    </p>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Right: Active Chat Thread */}
      <div className={`md:col-span-8 flex flex-col ${activeConv ? 'flex' : 'hidden md:flex'}`}>
        {!activeConv ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-2 text-[#94A3B8]">
            <Users className="w-8 h-8 text-[#6366F1]" />
            <p className="font-display font-bold text-sm text-white">Select a conversation</p>
            <p className="text-xs max-w-xs">
              Pick a chat on the left, or start a new DM or group to text, share media, and launch voice or video calls.
            </p>
          </div>
        ) : (
          <>
            <div className="p-3.5 border-b border-white/10 flex items-center justify-between gap-2 bg-[#0F1320]">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => onSelectConversation(null)}
                  className="md:hidden text-xs text-[#38BDF8] font-semibold cursor-pointer"
                >
                  Back
                </button>
                <SocialAvatar
                  src={getConvAvatar(activeConv)}
                  name={getConvTitle(activeConv)}
                  size={38}
                  online={isConvOnline(activeConv)}
                />
                <div className="min-w-0">
                  <p className="font-display font-bold text-sm text-white truncate">
                    {getConvTitle(activeConv)}
                  </p>
                  <p className="text-[11px] text-[#94A3B8] truncate">
                    {activeConv.isGroup
                      ? `${activeConv.members.filter((m) => m.showOnline && onlineUserIds.has(m.id)).length} online · ${activeConv.members.length} members`
                      : otherDirectMember && otherDirectMember.showOnline && onlineUserIds.has(otherDirectMember.id)
                      ? 'Online'
                      : otherDirectMember
                      ? formatLastActive(otherDirectMember.lastActiveAt)
                      : ''}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    onStartCall(activeConv.id, getConvTitle(activeConv), 'audio', activeConv.isGroup)
                  }
                  className="p-2 rounded-xl bg-white/8 hover:bg-[#22C55E] text-white cursor-pointer"
                  title="Voice call"
                  aria-label="Start voice call"
                >
                  <Phone className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onStartCall(activeConv.id, getConvTitle(activeConv), 'video', activeConv.isGroup)
                  }
                  className="p-2 rounded-xl bg-white/8 hover:bg-[#3B82F6] text-white cursor-pointer"
                  title="Video call"
                  aria-label="Start video call"
                >
                  <Video className="w-4 h-4" />
                </button>
                {activeConv.isGroup && (
                  <button
                    type="button"
                    onClick={() => { setShowMembers((s) => !s); setUserSearch(''); }}
                    className="p-2 rounded-xl bg-white/8 hover:bg-[#A855F7] text-white cursor-pointer"
                    title="Manage members"
                    aria-label="Manage group members"
                  >
                    <Users className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

            {showMembers && activeConv.isGroup && (
              <div className="p-4 border-b border-white/10 bg-[#07090F] space-y-3 max-h-60 overflow-y-auto">
                <div className="flex items-center justify-between">
                  <h4 className="font-display font-bold text-xs text-white uppercase tracking-wider">
                    Group Members ({activeConv.members.length})
                  </h4>
                  <button type="button" onClick={() => setShowMembers(false)} className="text-[#64748B] hover:text-white cursor-pointer">
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {activeConv.myRole === 'admin' && (
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={editGroupName}
                      onChange={(e) => setEditGroupName(e.target.value)}
                      maxLength={60}
                      placeholder="Group name"
                      className="flex-1 px-3 py-1.5 rounded-lg bg-[#0F1320] border border-white/10 text-xs text-white outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleUpdateGroup}
                      className="px-3 py-1.5 rounded-lg bg-[#3B82F6] text-white text-xs font-semibold cursor-pointer"
                    >
                      Rename
                    </button>
                  </div>
                )}

                <div className="space-y-1.5">
                  {activeConv.members.map((m) => (
                    <div key={m.id} className="flex items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2 min-w-0">
                        <SocialAvatar
                          src={m.avatarUrl}
                          name={m.displayName}
                          size={26}
                          online={m.showOnline && onlineUserIds.has(m.id)}
                        />
                        <span className="text-white truncate">{m.displayName}</span>
                        {m.role === 'admin' && (
                          <span className="text-[10px] text-[#38BDF8] font-semibold">Admin</span>
                        )}
                      </div>
                      {(activeConv.myRole === 'admin' || m.id === me.id) && (
                        <button
                          type="button"
                          onClick={() => handleRemoveMember(m.id)}
                          className="text-[#F87171] hover:text-[#EF4444] p-1 cursor-pointer"
                          title={m.id === me.id ? 'Leave group' : 'Remove member'}
                        >
                          <UserMinus className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>

                {activeConv.myRole === 'admin' && (
                  <div className="pt-2 border-t border-white/10 space-y-2">
                    <input
                      type="text"
                      value={userSearch}
                      onChange={(e) => setUserSearch(e.target.value)}
                      placeholder="Search users to add..."
                      className="w-full px-3 py-1.5 rounded-lg bg-[#0F1320] border border-white/10 text-xs text-white outline-none"
                    />
                    <div className="flex flex-wrap gap-1.5">
                      {foundUsers
                        .filter((u) => !activeConv.members.some((m) => m.id === u.id))
                        .slice(0, 6)
                        .map((u) => (
                          <button
                            key={u.id}
                            type="button"
                            onClick={() => handleAddMember(u.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/8 hover:bg-[#3B82F6] text-[11px] text-white cursor-pointer"
                          >
                            <UserPlus className="w-3 h-3" />
                            {u.username}
                          </button>
                        ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="flex-1 overflow-y-auto p-4 space-y-3 max-h-[420px]">
              {messages.length === 0 ? (
                <p className="text-center text-xs text-[#64748B] py-10">
                  No messages yet. Say hi!
                </p>
              ) : (
                messages.map((m) => {
                  const mine = m.senderId === me.id;
                  return (
                    <div
                      key={m.id}
                      className={`flex items-end gap-2 ${mine ? 'justify-end' : 'justify-start'}`}
                    >
                      {!mine && (
                        <SocialAvatar src={m.sender.avatarUrl} name={m.sender.displayName} size={28} />
                      )}
                      <div
                        className={`group max-w-[76%] rounded-2xl px-3.5 py-2 space-y-1.5 ${
                          m.deleted
                            ? 'bg-white/5 text-[#64748B] italic text-xs'
                            : mine
                            ? 'bg-gradient-to-br from-[#3B82F6] to-[#6366F1] text-white'
                            : 'bg-[#151B2E] text-[#E2E8F0] border border-white/8'
                        }`}
                      >
                        {!mine && activeConv.isGroup && !m.deleted && (
                          <p className="text-[10px] font-bold text-[#38BDF8]">{m.sender.displayName}</p>
                        )}
                        {m.deleted ? (
                          <p>Message deleted</p>
                        ) : (
                          <>
                            {m.mediaUrl && m.mediaType === 'image' && (
                              <img
                                src={m.mediaUrl}
                                alt="Shared media"
                                className="rounded-xl max-h-60 object-cover"
                              />
                            )}
                            {m.mediaUrl && m.mediaType === 'video' && (
                              <video src={m.mediaUrl} controls className="rounded-xl max-h-60" />
                            )}
                            {m.content && (
                              <p className="text-xs sm:text-sm whitespace-pre-wrap break-words">
                                {m.content}
                              </p>
                            )}
                          </>
                        )}
                        <div className="flex items-center justify-end gap-2 text-[10px] opacity-75">
                          <span>{formatTime(m.createdAt)}</span>
                          {mine && !m.deleted && (
                            <button
                              type="button"
                              onClick={() => handleDeleteMsg(m.id)}
                              className="hover:text-[#FCA5A5] cursor-pointer"
                              aria-label="Delete message"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
              {typingNames.length > 0 && (
                <p className="text-[11px] text-[#38BDF8] italic">
                  {typingNames.join(', ')} typing...
                </p>
              )}
              <div ref={endRef} />
            </div>

            {attachment && (
              <div className="px-4 py-2 bg-[#07090F] border-t border-white/8 flex items-center justify-between gap-2 text-xs text-[#38BDF8]">
                <span>Attached {attachment.mediaType}</span>
                <button
                  type="button"
                  onClick={() => setAttachment(null)}
                  className="text-[#94A3B8] hover:text-white cursor-pointer"
                >
                  Remove
                </button>
              </div>
            )}

            {error && (
              <p className="px-4 py-1.5 text-[11px] text-[#F87171] bg-[#EF4444]/10">{error}</p>
            )}

            <form onSubmit={handleSend} className="p-3 border-t border-white/10 bg-[#0F1320] flex items-center gap-2">
              <input
                ref={fileRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm"
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                disabled={uploading}
                className="p-2.5 rounded-xl bg-white/8 hover:bg-white/15 text-[#CBD5E1] cursor-pointer"
                title="Attach photo or video"
                aria-label="Attach photo or video"
              >
                <ImagePlus className="w-4 h-4" />
              </button>
              <input
                type="text"
                value={text}
                onChange={(e) => {
                  setText(e.target.value);
                  onTyping(activeConv.id, e.target.value.length > 0);
                  if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
                  typingTimerRef.current = window.setTimeout(() => onTyping(activeConv.id, false), 1500);
                }}
                placeholder={uploading ? 'Uploading media...' : 'Type a message...'}
                maxLength={2000}
                className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#07090F] border border-white/10 focus:border-[#38BDF8] text-xs sm:text-sm text-white outline-none"
              />
              <button
                type="submit"
                disabled={sending || uploading || (!text.trim() && !attachment)}
                className="p-2.5 rounded-xl bg-gradient-to-r from-[#3B82F6] to-[#8B5CF6] disabled:opacity-40 text-white cursor-pointer"
                aria-label="Send message"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </>
        )}
      </div>

      {/* New DM Modal */}
      {showNewDm && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-[#0F1320] border border-white/15 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-base text-white">New Direct Message</h3>
              <button type="button" onClick={() => setShowNewDm(false)} className="text-[#94A3B8] hover:text-white cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="relative">
              <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Search users by name or @username"
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#07090F] border border-white/10 text-xs text-white outline-none"
              />
            </div>
            <div className="max-h-64 overflow-y-auto space-y-1.5">
              {foundUsers.length === 0 ? (
                <p className="text-xs text-[#64748B] text-center py-4">No other users found yet.</p>
              ) : (
                foundUsers.map((u) => (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => startDirectMessage(u.id)}
                    className="w-full p-2.5 rounded-xl hover:bg-white/8 flex items-center gap-3 text-left cursor-pointer"
                  >
                    <SocialAvatar src={u.avatarUrl} name={u.displayName} size={34} online={u.isOnline} />
                    <div className="min-w-0">
                      <p className="font-semibold text-xs text-white truncate">{u.displayName}</p>
                      <p className="text-[11px] text-[#94A3B8] truncate">@{u.username}</p>
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* New Group Modal */}
      {showNewGroup && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateGroup}
            className="w-full max-w-md rounded-2xl bg-[#0F1320] border border-white/15 p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-base text-white">Create Group Chat</h3>
              <button type="button" onClick={() => setShowNewGroup(false)} className="text-[#94A3B8] hover:text-white cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-3">
              <SocialAvatar src={groupAvatar} name={groupName || 'Group'} size={48} />
              <div className="flex-1 space-y-1">
                <input
                  type="text"
                  required
                  maxLength={60}
                  value={groupName}
                  onChange={(e) => setGroupName(e.target.value)}
                  placeholder="Group name"
                  className="w-full px-3 py-2 rounded-xl bg-[#07090F] border border-white/10 text-xs text-white outline-none"
                />
                <input
                  ref={groupFileRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  onChange={handleGroupAvatarChange}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => groupFileRef.current?.click()}
                  className="text-[11px] font-semibold text-[#38BDF8] hover:text-white cursor-pointer"
                >
                  Upload group picture
                </button>
              </div>
            </div>

            <input
              type="text"
              value={userSearch}
              onChange={(e) => setUserSearch(e.target.value)}
              placeholder="Search members to invite..."
              className="w-full px-3 py-2 rounded-xl bg-[#07090F] border border-white/10 text-xs text-white outline-none"
            />

            <div className="max-h-48 overflow-y-auto space-y-1">
              {foundUsers.length === 0 ? (
                <p className="text-xs text-[#64748B] text-center py-3">
                  No other users registered yet — you can still create the group and add members later.
                </p>
              ) : (
                foundUsers.map((u) => {
                  const picked = groupMemberIds.includes(u.id);
                  return (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() =>
                        setGroupMemberIds((prev) =>
                          picked ? prev.filter((id) => id !== u.id) : [...prev, u.id],
                        )
                      }
                      className={`w-full p-2 rounded-xl flex items-center justify-between text-left cursor-pointer ${
                        picked ? 'bg-[#3B82F6]/20 border border-[#38BDF8]/50' : 'hover:bg-white/5'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <SocialAvatar src={u.avatarUrl} name={u.displayName} size={30} />
                        <span className="text-xs text-white truncate">@{u.username}</span>
                      </span>
                      <span className="text-[11px] text-[#38BDF8]">{picked ? 'Added' : 'Add'}</span>
                    </button>
                  );
                })
              )}
            </div>

            <button
              type="submit"
              disabled={!groupName.trim()}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#3B82F6] to-[#9333EA] disabled:opacity-40 text-white font-display font-bold text-xs cursor-pointer"
            >
              Create Group
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

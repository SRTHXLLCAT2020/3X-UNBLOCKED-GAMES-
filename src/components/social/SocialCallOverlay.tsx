import { useEffect, useRef } from 'react';
import { Mic, MicOff, Phone, PhoneOff, Video, VideoOff } from 'lucide-react';
import type { ActiveCallState, IncomingCall } from './types';
import { SocialAvatar } from './SocialAvatar';

function StreamMedia({
  stream,
  muted,
  videoMode,
  label,
}: {
  stream: MediaStream | null;
  muted?: boolean;
  videoMode: boolean;
  label: string;
}) {
  const ref = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    if (ref.current && stream) {
      ref.current.srcObject = stream;
    }
  }, [stream]);

  return (
    <div className="relative rounded-2xl overflow-hidden bg-[#07090F] border border-white/12 aspect-video flex items-center justify-center">
      {stream ? (
        <video
          ref={ref}
          autoPlay
          playsInline
          muted={muted}
          className={`w-full h-full object-cover ${videoMode ? '' : 'opacity-0 absolute inset-0'}`}
        />
      ) : null}
      {(!stream || !videoMode) && (
        <div className="flex flex-col items-center gap-2 p-4">
          <SocialAvatar name={label} size={64} />
          <span className="text-xs text-[#94A3B8]">{label}</span>
        </div>
      )}
      <span className="absolute bottom-2 left-2.5 text-[11px] font-semibold text-white bg-black/60 px-2.5 py-0.5 rounded-lg">
        {label}
      </span>
    </div>
  );
}

export function SocialCallOverlay({
  incomingCall,
  activeCall,
  onAccept,
  onReject,
  onEnd,
  onToggleMute,
  onToggleCamera,
}: {
  incomingCall: IncomingCall | null;
  activeCall: ActiveCallState | null;
  onAccept: () => void;
  onReject: () => void;
  onEnd: () => void;
  onToggleMute: () => void;
  onToggleCamera: () => void;
}) {
  if (incomingCall && !activeCall) {
    return (
      <div className="fixed bottom-6 right-6 z-50 w-80 rounded-2xl bg-[#0F172A] border border-[#38BDF8]/60 shadow-2xl shadow-blue-950/70 p-4 space-y-4">
        <div className="flex items-center gap-3">
          <SocialAvatar src={incomingCall.fromUser.avatarUrl} name={incomingCall.fromUser.displayName} size={44} online />
          <div className="min-w-0">
            <p className="font-display font-bold text-sm text-white truncate">
              {incomingCall.isGroup ? incomingCall.roomName : incomingCall.fromUser.displayName}
            </p>
            <p className="text-xs text-[#38BDF8]">
              Incoming {incomingCall.mode === 'video' ? 'video' : 'voice'} call
            </p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onReject}
            className="py-2.5 rounded-xl bg-[#EF4444]/20 hover:bg-[#EF4444] text-[#FCA5A5] hover:text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <PhoneOff className="w-4 h-4" />
            Reject
          </button>
          <button
            type="button"
            onClick={onAccept}
            className="py-2.5 rounded-xl bg-[#22C55E] hover:bg-[#16A34A] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Phone className="w-4 h-4" />
            Accept
          </button>
        </div>
      </div>
    );
  }

  if (!activeCall) return null;

  return (
    <div className="fixed inset-0 z-50 bg-[#05070D]/92 backdrop-blur-md flex flex-col p-4 sm:p-6">
      <div className="max-w-5xl w-full mx-auto flex items-center justify-between pb-4 border-b border-white/10">
        <div>
          <h2 className="font-display font-bold text-lg text-white">{activeCall.roomName}</h2>
          <p className="text-xs text-[#38BDF8]">
            {activeCall.error
              ? activeCall.error
              : activeCall.status === 'calling'
              ? 'Ringing — waiting for answer...'
              : `${activeCall.remotePeers.length + 1} in ${activeCall.mode} call`}
          </p>
        </div>
        <button
          type="button"
          onClick={onEnd}
          className="px-4 py-2 rounded-xl bg-[#EF4444] hover:bg-[#DC2626] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <PhoneOff className="w-4 h-4" />
          End Call
        </button>
      </div>

      <div className="flex-1 max-w-5xl w-full mx-auto py-6 grid grid-cols-1 sm:grid-cols-2 gap-4 items-center content-center overflow-y-auto">
        <StreamMedia
          stream={activeCall.localStream}
          muted
          videoMode={activeCall.mode === 'video' && !activeCall.cameraOff}
          label="You"
        />
        {activeCall.remotePeers.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/15 aspect-video flex flex-col items-center justify-center p-6 text-center text-sm text-[#94A3B8]">
            {activeCall.error
              ? 'Fix microphone or camera permissions and start the call again.'
              : 'Waiting for other participants to accept the call.'}
          </div>
        ) : (
          activeCall.remotePeers.map((peer) => (
            <StreamMedia
              key={peer.userId}
              stream={peer.stream}
              videoMode={activeCall.mode === 'video'}
              label={peer.displayName}
            />
          ))
        )}
      </div>

      <div className="flex items-center justify-center gap-4 pt-3">
        <button
          type="button"
          onClick={onToggleMute}
          className={`w-12 h-12 rounded-full flex items-center justify-center cursor-pointer transition-colors ${
            activeCall.muted ? 'bg-[#EF4444] text-white' : 'bg-white/10 hover:bg-white/20 text-white'
          }`}
          aria-label={activeCall.muted ? 'Unmute microphone' : 'Mute microphone'}
        >
          {activeCall.muted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
        </button>

        {activeCall.mode === 'video' && (
          <button
            type="button"
            onClick={onToggleCamera}
            className={`w-12 h-12 rounded-full flex items-center justify-center cursor-pointer transition-colors ${
              activeCall.cameraOff ? 'bg-[#EF4444] text-white' : 'bg-white/10 hover:bg-white/20 text-white'
            }`}
            aria-label={activeCall.cameraOff ? 'Turn camera on' : 'Turn camera off'}
          >
            {activeCall.cameraOff ? <VideoOff className="w-5 h-5" /> : <Video className="w-5 h-5" />}
          </button>
        )}

        <button
          type="button"
          onClick={onEnd}
          className="w-14 h-12 rounded-full bg-[#EF4444] hover:bg-[#DC2626] text-white flex items-center justify-center cursor-pointer"
          aria-label="End call"
        >
          <PhoneOff className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
}

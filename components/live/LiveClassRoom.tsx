'use client';

import { useState } from 'react';
import {
  LiveKitRoom,
  VideoConference,
  RoomAudioRenderer,
  ControlBar,
  GridLayout,
  ParticipantTile,
  useTracks,
} from '@livekit/components-react';
import { Track } from 'livekit-client';
import '@livekit/components-styles';
import { Loader2 } from 'lucide-react';

interface LiveClassRoomProps {
  token: string;
  serverUrl: string;
  isTeacher?: boolean;
  onDisconnected?: () => void;
}

export default function LiveClassRoom({ token, serverUrl, isTeacher = false, onDisconnected }: LiveClassRoomProps) {
  const [error, setError] = useState<string | null>(null);

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-full min-h-[400px] bg-slate-900 rounded-xl text-white">
        <div className="text-red-500 mb-2">Failed to connect to Live Class</div>
        <p className="text-slate-400 text-sm">{error}</p>
      </div>
    );
  }

  return (
    <LiveKitRoom
      video={isTeacher} // Auto-enable camera if teacher
      audio={isTeacher} // Auto-enable mic if teacher
      token={token}
      serverUrl={serverUrl}
      data-lk-theme="default"
      style={{ height: '100%', minHeight: '600px', width: '100%', borderRadius: '0.75rem', overflow: 'hidden' }}
      onDisconnected={() => {
        if (onDisconnected) onDisconnected();
      }}
      onError={(err) => setError(err.message)}
    >
      {/* The VideoConference component automatically renders all participants and standard controls */}
      <VideoConference />
      
      {/* Required to hear audio */}
      <RoomAudioRenderer />
    </LiveKitRoom>
  );
}

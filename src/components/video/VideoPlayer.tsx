import { formatSegmentNumber } from '../../utils/formatSegmentNumber';
import React, { useState, useRef, useEffect } from 'react';
import { Play, Pause, RotateCcw, VolumeX, Volume2, Maximize, Target, Video } from 'lucide-react';
import { TicPoint } from '../../types/cdss';

declare global {
  interface Window {
    YT: any;
    onYouTubeIframeAPIReady: any;
  }
}

interface VideoPlayerProps {
  controlsRef?: React.MutableRefObject<(seconds: number) => void>;
  onPosition?: (seconds: number) => void;
  placeholder?: (seconds: number) => React.ReactNode;
  ticPoints: TicPoint[];
  duration: number;
  reviewMarkers?: Record<string, string>;
  clipReview?: boolean;
  reviewAccuracy?: (id: string) => boolean | undefined;
  isMemoSaved?: (id: string) => boolean;
  pointActions?: React.ReactNode;
  showAI?: boolean;
  youtubeId?: string;
  initialFocusSeconds?: number;
  onActivePointChange?: (point: TicPoint | null) => void;
}

export const VideoPlayer: React.FC<VideoPlayerProps> = ({
  controlsRef, onPosition, placeholder,
  ticPoints,
  duration: initialDuration,
  clipReview = false,
  reviewAccuracy,
  isMemoSaved,
  pointActions,
  reviewMarkers,
  showAI = false,
  youtubeId,
  initialFocusSeconds,
  onActivePointChange,
}) => {
  const [checkedPoints, setCheckedPoints] = useState<Record<string, boolean>>({});
  const [muted, setMuted] = useState(clipReview && !!youtubeId);
  const [isPlaying, setIsPlaying] = useState(clipReview && !youtubeId && initialFocusSeconds !== undefined);
  const startOf = (time: number) => Math.max(0, time - 2);
  const initialTime = clipReview ? startOf(initialFocusSeconds ?? 0) : initialFocusSeconds ?? 0;
  const [currentTime, setCurrentTime] = useState(initialTime);
  const [fullVideo, setFullVideo] = useState(false);
  const pendingSeek = useRef<number | null>(null);
  const [duration, setDuration] = useState(initialDuration);
  const [activePoint, setActivePoint] = useState<TicPoint | null>(null);
  // 퀵 네비게이션 버튼/마커의 "선택" 표시는 실시간 재생 위치(currentTime) 폴링과는 별도로
  // 둔다. YouTube IFrame이 탐색(seek) 후 버퍼링 상태에 오래 머무르면 getCurrentTime()이
  // 과거 값을 계속 반환해, currentTime 기반 판정은 클릭 직후에도 되돌아가 버릴 수 있다.
  // 그래서 선택 상태는 오직 명시적 클릭(jumpToPoint)에서만 갱신해 버퍼링 지연과 무관하게
  // 즉시 반영되도록 한다.
  const [selectedPointId, setSelectedPointId] = useState<string | undefined>(
    () => (typeof initialFocusSeconds === 'number' ? ticPoints.find((p) => p.seconds === initialFocusSeconds)?.id : undefined)
  );

  const playerRef = useRef<any>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const elementIdRef = useRef<string>(`yt-player-${Math.random().toString(36).substr(2, 9)}`);

  useEffect(() => {
    setDuration(initialDuration);
  }, [initialDuration]);

  // YouTube IFrame Player API initialization
  useEffect(() => {
    if (!youtubeId) return;

    let isMounted = true;
    let timer: number | undefined = undefined;

    const initPlayer = () => {
      if (!isMounted || !window.YT || !window.YT.Player) return;

      if (playerRef.current) {
        try {
          playerRef.current.destroy();
        } catch (e) {
          // ignore
        }
      }

      playerRef.current = new window.YT.Player(elementIdRef.current, {
        videoId: youtubeId,
        playerVars: {
          controls: 0,
          modestbranding: 1,
          rel: 0,
          showinfo: 0,
          iv_load_policy: 3,
          disablekb: 1,
          playsinline: 1,
        },
        events: {
          onReady: (event: any) => {
            if (!isMounted) return;
            const dur = event.target.getDuration();
            if (dur && dur > 0) {
              setDuration(Math.round(dur));
            }
            if (typeof initialFocusSeconds === 'number') {
              if (clipReview) event.target.mute();
              event.target.seekTo(pendingSeek.current ?? initialTime, true);
              if (clipReview || pendingSeek.current !== null) event.target.playVideo();
            }
          },
          onStateChange: (event: any) => {
            if (!isMounted) return;
            // YT.PlayerState.PLAYING = 1, PAUSED = 2, ENDED = 0
            if (event.data === 1) {
              setIsPlaying(true);
            } else if (event.data === 2 || event.data === 0) {
              setIsPlaying(false);
            }
          },
        },
      });
    };

    if (window.YT && window.YT.Player) {
      initPlayer();
    } else {
      if (!window.onYouTubeIframeAPIReady) {
        const tag = document.createElement('script');
        tag.src = 'https://www.youtube.com/iframe_api';
        const firstScriptTag = document.getElementsByTagName('script')[0];
        firstScriptTag.parentNode?.insertBefore(tag, firstScriptTag);
      }

      const existingCallback = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        if (existingCallback) existingCallback();
        initPlayer();
      };
    }

    return () => {
      isMounted = false;
      if (timer) clearInterval(timer);
      if (playerRef.current) {
        try {
          playerRef.current.destroy();
        } catch (e) {
          // ignore
        }
        playerRef.current = null;
      }
    };
  }, [youtubeId]);

  const sheet = useRef<HTMLDialogElement>(null);
  const [filter, setFilter] = useState<'전체' | '미검토' | '완료'>('전체');
  const selectedIndex = ticPoints.findIndex(p => p.id === selectedPointId);
  const clip = clipReview && !fullVideo ? ticPoints[selectedIndex] : undefined;
  const start = clip ? startOf(clip.seconds) : 0;
  const end = clip ? Math.min(duration, clip.seconds + 3) : duration;

  useEffect(() => {
    if (clip && isPlaying && currentTime >= end) {
      playerRef.current?.pauseVideo?.();
      setIsPlaying(false);
      setCurrentTime(end);
    }
  }, [clip, currentTime, end, isPlaying]);

  // Sync YouTube current time or simulation interval
  useEffect(() => {
    let interval: number;

    if (youtubeId) {
      interval = window.setInterval(() => {
        if (playerRef.current && typeof playerRef.current.getCurrentTime === 'function') {
          const time = playerRef.current.getCurrentTime();
          if (pendingSeek.current !== null) {
            if (Math.abs(time - pendingSeek.current) > 1 && playerRef.current.getPlayerState?.() !== 1) return;
            pendingSeek.current = null;
          }
          setCurrentTime(Math.floor(time || 0));
        }
      }, 250);
    } else {
      if (isPlaying) {
        interval = window.setInterval(() => {
          setCurrentTime((prev) => {
            if (prev >= duration) {
              setIsPlaying(false);
              return duration;
            }
            return prev + 1;
          });
        }, 1000);
      }
    }

    return () => clearInterval(interval);
  }, [youtubeId, isPlaying, duration]);

  // Track active TIC point bounding box (자연 재생 흐름에 따른 오버레이 표시 — 기존 동작 유지)
  useEffect(() => {
    const point = ticPoints.find(
      (p) => currentTime >= p.seconds && currentTime < p.seconds + 3
    );
    setActivePoint(point || null);
  }, [currentTime, ticPoints]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const togglePlayPause = () => {
    if (clip && !isPlaying && (currentTime >= end || currentTime < start)) {
      jumpToPoint(clip.seconds);
      return;
    }
    if (youtubeId && playerRef.current) {
      if (isPlaying) {
        playerRef.current.pauseVideo();
      } else {
        playerRef.current.playVideo();
      }
    } else {
      setIsPlaying(!isPlaying);
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const targetTime = parseInt(e.target.value, 10);
    if (clipReview) {
      pendingSeek.current = null;
      if (targetTime < start || targetTime >= end) setFullVideo(true);
    }
    setCurrentTime(targetTime);
    if (youtubeId && playerRef.current && typeof playerRef.current.seekTo === 'function') {
      playerRef.current.seekTo(targetTime, true);
    }
  };

  const jumpToPoint = (pointTime: number, full = false) => {
    const seconds = clipReview && !full ? startOf(pointTime) : pointTime;
    if (clipReview) {
      setFullVideo(full);
      if (youtubeId) pendingSeek.current = seconds;
    }
    setCurrentTime(seconds);
    // 클릭으로 선택한 후보는 실제 재생 버퍼링 상태와 무관하게 즉시, 결정적으로 반영한다.
    // (네트워크 지연으로 YouTube 플레이어가 버퍼링에 오래 머물러 currentTime 폴링이
    // 과거 값을 계속 반환하더라도, 선택 상태/증거 전환이 되돌아가지 않도록 함)
    const target = ticPoints.find((p) => p.seconds === pointTime) || null;
    if (!full) {
      setSelectedPointId(target?.id);
      onActivePointChange?.(target);
    }
    if (youtubeId && playerRef.current) {
      if (typeof playerRef.current.seekTo === 'function') {
        playerRef.current.seekTo(seconds, true);
      }
      if (typeof playerRef.current.playVideo === 'function') {
        playerRef.current.playVideo();
      }
    } else {
      setIsPlaying(true);
    }
  };

  useEffect(() => {
    if (controlsRef) controlsRef.current = jumpToPoint;
    onPosition?.(currentTime);
  }, [controlsRef, jumpToPoint, currentTime, onPosition]);

  const reviewed = new Set(clipReview ? ticPoints.filter(p => isMemoSaved?.(p.id)).map(p => p.id) : []);
  const range = (p: TicPoint) => `${formatTime(startOf(p.seconds))} ~ ${formatTime(Math.min(duration, p.seconds + 3))}`;
  const current = ticPoints[selectedIndex];
  const reviewDisplay = (id: string) => {
    const accurate = reviewed.has(id) ? reviewAccuracy?.(id) : undefined;
    if (accurate === true) return { style: 'bg-blue-50 text-blue-800', icon: '✓', label: 'AI 분석 정확' };
    if (accurate === false) return { style: 'bg-red-50 text-red-800', icon: '✕', label: 'AI 분석 부정확' };
    return { style: 'bg-gray-100 text-gray-700', icon: '', label: reviewed.has(id) ? '검토 완료' : '미검토' };
  };
  const currentReview = reviewDisplay(current?.id);

  return (
    <div className="flex flex-col space-y-4">
      {/* 메인 영상 컨테이너 */}
      <div
        ref={containerRef}
        className="relative aspect-video bg-gray-900 rounded-xl overflow-hidden flex items-center justify-center group"
      >
        {/* YouTube Player or Placeholder */}
        {youtubeId ? (
          <div className="absolute inset-0 w-full h-full pointer-events-none">
            <div id={elementIdRef.current} className="w-full h-full" />
          </div>
        ) : placeholder ? placeholder(currentTime) : (
          <div className="absolute inset-0 bg-gray-800 flex flex-col items-center justify-center text-white/20">
            <Video size={80} strokeWidth={1} />
            <span className="mt-4 text-sm font-medium tracking-widest uppercase">
              Patient Clinical Video
            </span>
          </div>
        )}

        {/* AI 탐지 바운딩 박스 오버레이 */}
        {showAI && activePoint && activePoint.detectionBox && (
          <div
            className="absolute border-2 border-gray-900 rounded pointer-events-none z-10"
            style={{
              left: `${activePoint.detectionBox.x}%`,
              top: `${activePoint.detectionBox.y}%`,
              width: `${activePoint.detectionBox.width}%`,
              height: `${activePoint.detectionBox.height}%`,
            }}
          >
            <div className="absolute -top-6 left-0 bg-gray-900 text-white text-[10px] px-1.5 py-0.5 rounded-sm flex items-center space-x-1 whitespace-nowrap">
              <Target size={10} />
              <span className="font-bold">{activePoint.detectionBox.label}</span>
              <span>틱 ▾</span>
            </div>
          </div>
        )}

        {clipReview && <span className="absolute left-3 top-3 z-20 rounded-full bg-black/75 px-3 py-1 text-xs text-white">
          {clip ? `구간 ${formatSegmentNumber(selectedIndex, ticPoints.length)} · ${isPlaying ? '재생 중' : currentTime >= end ? '재생 완료' : '구간 보기'} · ${formatTime(start)}~${formatTime(end)}` : '전체 영상'}
        </span>}
        {/* 재생/일시정지 중앙 오버레이 버튼 */}
        {!isPlaying && (
          <button
            onClick={togglePlayPause}
            className="z-20 bg-white/10 hover:bg-white/20 backdrop-blur-sm p-5 rounded-full scale-110 group-hover:scale-125"
          >
            <Play fill="white" className="text-white ml-1" size={32} />
          </button>
        )}

        {/* 하단 컨트롤 바 */}
        <div className="absolute bottom-0 inset-x-0 bg-black/80 p-4 group-hover:opacity-100 opacity-90 z-20">
          {/* 타임라인 바 */}
          <div className="relative mb-3 flex items-center">
            <input
              type="range"
              min="0"
              max={duration}
              value={currentTime}
              onChange={handleSeek}
              className="w-full h-1 bg-white/30 rounded-full appearance-none cursor-pointer accent-gray-900"
            />
            {clip && duration > 0 && <div className="pointer-events-none absolute h-2 rounded bg-sky-400/80"
              style={{ left: `${100 * start / duration}%`, width: `${100 * (end - start) / duration}%` }} />}
            {/* 틱 포인트 마커 표시 */}
            {ticPoints.map((p, index) => (
              <div
                key={p.id}
                className={`absolute w-2 h-2 rounded-full cursor-pointer border border-white transform -translate-y-1/2 top-1/2 ${
                  reviewMarkers ? reviewMarkers[p.id] : controlsRef && p.id.startsWith('doctor-') ? 'bg-green-500 scale-150' : selectedPointId === p.id ? 'bg-white scale-150' : 'bg-gray-900'
                }`}
                style={{ left: `${(p.seconds / duration) * 100}%` }}
                title={clipReview ? `구간 ${formatSegmentNumber(index, ticPoints.length)}` : p.label}
                onClick={() => jumpToPoint(p.seconds)}
              />
            ))}
          </div>

          <div className="flex items-center justify-between text-white">
            <div className="flex items-center space-x-4">
              <button onClick={togglePlayPause} className="hover:text-gray-900">
                {isPlaying ? <Pause size={20} fill="currentColor" /> : <Play size={20} fill="currentColor" />}
              </button>
              <button aria-label={clip ? "구간 다시 보기" : "영상 처음부터 재생"} onClick={() => jumpToPoint(clip?.seconds ?? 0, clipReview && !clip)} className="hover:text-gray-900">
                <RotateCcw size={18} />
              </button>
              <span className="text-xs font-mono">
                {formatTime(currentTime)} / {formatTime(duration)}
              </span>
            </div>
            <div className="flex items-center space-x-4">
              {clipReview && youtubeId ? (
                <button type="button" aria-label={muted ? '소리 켜기' : '소리 끄기'} onClick={() => {
                  const player = playerRef.current;
                  if (!player?.unMute) return;
                  if (muted) player.unMute();
                  else player.mute();
                  setMuted(!muted);
                }}>
                  {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
                </button>
              ) : <Volume2 size={18} className="cursor-pointer hover:text-gray-900" />}
              <Maximize size={18} className="cursor-pointer hover:text-gray-900" />
            </div>
          </div>
        </div>
      </div>

      {clipReview && ticPoints.length > 0 && (
        <div className="space-y-3 text-sm">
          <div className={`flex items-center justify-between rounded-xl p-2 ${currentReview.style}`}>
            <button type="button" disabled={selectedIndex <= 0} onClick={() => jumpToPoint(ticPoints[selectedIndex - 1].seconds)}
              className="h-11 px-2 font-bold disabled:opacity-40">‹ 이전</button>
            <button type="button" aria-live="polite" disabled={!current}
              onClick={() => jumpToPoint(current.seconds)}
              className="min-h-11 flex-1 rounded-lg text-center hover:bg-black/5">
              <strong className="flex items-center justify-center gap-1">
                <Play size={14} aria-hidden="true" />
                구간 {formatSegmentNumber(selectedIndex, ticPoints.length)}
                <span aria-hidden="true">{currentReview.icon}</span>
              </strong>
              {current && <span className="block text-xs tabular-nums">{range(current)}</span>}
              <span className="sr-only">{currentReview.label} 구간 다시 보기</span>
            </button>
            <button type="button" disabled={selectedIndex >= ticPoints.length - 1} onClick={() => jumpToPoint(ticPoints[selectedIndex + 1].seconds)}
              className="h-11 px-2 font-bold disabled:opacity-40">다음 ›</button>
          </div>
          <div className="flex flex-wrap gap-2 text-xs font-bold">
            <button type="button" aria-haspopup="dialog" onClick={() => {
              setFilter('전체');
              sheet.current?.showModal();
              requestAnimationFrame(() => sheet.current?.querySelector('[aria-current="time"]')?.scrollIntoView({block: 'center'}));
            }} className="min-h-11 grow rounded-lg bg-black px-3 text-white">전체 구간</button>
          </div>
          <dialog ref={sheet} aria-label="전체 구간" className="fixed inset-x-0 bottom-0 top-auto mx-auto mb-0 w-full max-w-lg rounded-t-2xl bg-white p-4 backdrop:bg-black/40">
            <div className="flex items-center justify-between">
              <h3 className="font-bold">전체 구간 ({ticPoints.length})</h3>
              <button type="button" aria-label="닫기" className="size-11 text-xl" onClick={() => sheet.current?.close()}>×</button>
            </div>
            <div className="my-2 flex gap-2">
              {(['전체', '미검토', '완료'] as const).map(label => (
                <button key={label} type="button" aria-pressed={filter === label} onClick={() => setFilter(label)}
                  className="min-h-11 grow rounded-lg bg-gray-100 text-xs font-bold aria-pressed:bg-blue-700 aria-pressed:text-white">
                  {label} {label === '완료' ? reviewed.size : label === '미검토' ? ticPoints.length - reviewed.size : ticPoints.length}
                </button>
              ))}
            </div>
            <div key={filter} className="max-h-[55dvh] divide-y overflow-y-auto overscroll-contain">
              {ticPoints.map((p, index) => {
                const done = reviewed.has(p.id);
                if (filter !== '전체' && done !== (filter === '완료')) return null;
                const review = reviewDisplay(p.id);
                return <button key={p.id} type="button" aria-current={selectedPointId === p.id ? 'time' : undefined}
                  className={`flex min-h-14 w-full flex-wrap items-center justify-between gap-1 rounded-lg px-2 text-xs aria-[current=time]:ring-2 aria-[current=time]:ring-inset aria-[current=time]:ring-gray-500 ${review.style}`}
                  onClick={() => {
                    sheet.current?.close();
                    jumpToPoint(p.seconds);
                  }}>
                  <strong>구간 {formatSegmentNumber(index, ticPoints.length)}</strong>
                  <span className="tabular-nums">{range(p)}</span>
                  <span>{review.icon} {review.label}</span>
                </button>;
              })}
              {((filter === '완료' && !reviewed.size) || (filter === '미검토' && reviewed.size === ticPoints.length)) &&
                <p className="py-6 text-center text-gray-500">해당하는 구간이 없습니다.</p>}
            </div>
            <button type="button" className="mt-2 min-h-11 w-full rounded-lg border font-bold"
              onClick={() => {
                sheet.current?.close();
                jumpToPoint(0, true);
              }}>전체 영상 보기</button>
          </dialog>
        </div>
      )}
      {!reviewMarkers && <div className={pointActions ? 'flex flex-wrap items-center gap-3 pb-1' : undefined}>
        {!clipReview && <div className="video-options flex min-w-0 items-center space-x-3 overflow-x-auto pb-1 scrollbar-hide">
          {ticPoints.map((p, index) => (
            <div
              key={p.id}
              className={`flex shrink-0 items-stretch rounded-lg border text-xs font-bold whitespace-nowrap ${
                clip?.id === p.id ? 'bg-blue-50 border-blue-600 text-blue-800' : controlsRef && p.id.startsWith('doctor-') ? 'bg-green-50 border-green-500 text-green-900' : (isMemoSaved ? isMemoSaved(p.id) : checkedPoints[p.id])
                  ? 'bg-blue-50 border-blue-500 text-blue-800'
                  : 'bg-white border-gray-300 text-gray-600 hover:border-gray-500'
              }`}
            >
              {isMemoSaved ? (
                <span className="flex items-center pl-3 pr-2">
                  <input type="checkbox" checked={isMemoSaved(p.id)} disabled
                    aria-label={`구간 ${formatSegmentNumber(index, ticPoints.length)} 검토 완료`}
                    className="h-5 w-5 accent-blue-600" />
                </span>
              ) : <label className="flex cursor-pointer items-center py-2.5 pl-3 pr-2">
                <input
                  type="checkbox"
                  aria-label={`${p.label} 확인`}
                  className="h-5 w-5 cursor-pointer accent-blue-600"
                  checked={!!checkedPoints[p.id]}
                  onChange={() => setCheckedPoints(prev => ({ ...prev, [p.id]: !prev[p.id] }))}
                />
              </label>}
              <button type="button" aria-current={!fullVideo && selectedPointId === p.id ? 'time' : undefined}
                onClick={() => jumpToPoint(p.seconds)}
                className="pr-3 hover:underline aria-[current=time]:underline underline-offset-4">
                {p.label}
              </button>
            </div>
          ))}
        </div>}
        {pointActions}
      </div>}
    </div>
  );
};

export default VideoPlayer;

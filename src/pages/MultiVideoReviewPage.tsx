import React from 'react';
import { useParams } from 'react-router-dom';
import { useCaseContext } from '../context/CaseContext';
import CaseHeader from '../components/layout/CaseHeader';
import { Video, Layers, ListOrdered, Star } from 'lucide-react';
import { MultiVideoItem } from '../types/cdss';

const formatDuration = (seconds: number) => {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
};

const VideoCard: React.FC<{ video: MultiVideoItem }> = ({ video }) => (
  <div className="w-36 flex-shrink-0 border border-gray-300 rounded-xl overflow-hidden bg-white">
    <div className="h-20 bg-gray-200 flex items-center justify-center">
      <Video size={24} className="text-gray-400" />
    </div>
    <div className="p-2.5 space-y-0.5">
      <div className="text-xs font-bold text-gray-900">{video.label}</div>
      <div className="text-[10px] text-gray-500">{video.uploadedAt}</div>
      <div className="text-[10px] text-gray-500">{formatDuration(video.duration)}</div>
    </div>
  </div>
);

const MultiVideoReviewPage: React.FC = () => {
  const [mode, setMode] = React.useState("A");
  const { caseId } = useParams();
  const { getCase } = useCaseContext();
  const caseData = getCase(caseId || '');

  if (!caseData) return <div className="p-10 text-center text-xs text-gray-500">Case를 찾을 수 없습니다.</div>;

  const multiVideo = caseData.multiVideoReview;

  if (!multiVideo) {
    return (
      <div className="max-w-6xl mx-auto space-y-6">
        <CaseHeader phase="videos" />
        <div className="bg-white border border-gray-300 rounded-2xl p-10 text-center text-xs text-gray-500">
          이 케이스에는 Multi-video Review 데이터가 없습니다.
        </div>
      </div>
    );
  }

  const ranked = [...multiVideo.videos]
    .sort((a, b) => b.observationCount - a.observationCount);
  const motorTicVideos = multiVideo.videos.filter((v) => v.ticTypes.includes('운동 틱'));
  const vocalTicVideos = multiVideo.videos.filter((v) => v.ticTypes.includes('음성 틱'));

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <CaseHeader phase="videos" />

      <div>
        <h2 className="text-sm font-bold text-gray-900">영상 검토</h2>
        <p className="text-xs text-gray-500 mt-0.5">{caseData.patientName} 아동에게 업로드된 전체 영상과 AI 최초 분석 결과입니다.</p>
      </div>

      {/* A. 전체 AI 분석 요약 */}
      <div className="bg-white border border-gray-300 rounded-2xl p-6">
        <h3 className="text-sm font-bold text-gray-900 mb-5">전체 AI 분석 요약</h3>
        <div className="grid grid-cols-3 gap-2 md:gap-6">
          <div>
            <div className="text-3xl font-bold text-gray-900">{multiVideo.videos.length}</div>
            <div className="text-xs text-gray-500 mt-1">분석 영상</div>
          </div>
          <div>
            <div className="text-3xl font-bold text-gray-900">{multiVideo.motorTicCandidateCount}</div>
            <div className="text-xs text-gray-500 mt-1">운동 틱 후보</div>
          </div>
          <div>
            <div className="text-3xl font-bold text-gray-900">{multiVideo.vocalTicCandidateCount}</div>
            <div className="text-xs text-gray-500 mt-1">음성 틱 후보</div>
          </div>
        </div>
      </div>

      <section aria-label="영상 검토 방식" className="grid gap-3 sm:grid-cols-3">
        {[
          { id: 'A', title: '유형별 그룹화', hint: '운동 틱과 음성 틱으로 나누어 보기', Icon: Layers },
          { id: 'B', title: '관찰 횟수순', hint: '관찰 횟수가 많은 영상부터 보기', Icon: ListOrdered },
          { id: 'C', title: '핵심 영상 TOP 3', hint: '관찰 횟수 상위 3개만 보기', Icon: Star },
        ].map(({ id, title, hint, Icon }) => (
          <button key={id} type="button" aria-pressed={mode === id} onClick={() => setMode(id)}
            className={`rounded-xl border p-4 text-left transition-colors hover:border-blue-400 ${mode === id ? 'border-blue-600 bg-blue-50 text-blue-800 ring-1 ring-blue-600' : 'border-gray-300 bg-white text-gray-800'}`}>
            <span className="flex items-center gap-2 text-sm font-bold"><Icon size={18} />{id}. {title}</span>
            <span className="mt-2 block text-xs text-gray-600">{hint}</span>
          </button>
        ))}
      </section>

      {mode === 'B' ? (
        <ol className="divide-y rounded-2xl border bg-white px-5">
          {ranked.map((video, index) => (
            <li key={video.id} className="flex items-center gap-4 py-4 text-sm">
              <strong className="w-6 text-blue-700">{index + 1}</strong>
              <span>{video.label} · {formatDuration(video.duration)}</span>
              <span className="text-xs text-gray-500">{video.ticTypes.join(' · ')}</span>
              <strong className="ml-auto">관찰 {video.observationCount}회</strong>
            </li>
          ))}
        </ol>
      ) : mode === 'C' ? (
        <div className="grid gap-4 sm:grid-cols-3">
          {ranked.slice(0, 3).map((video, index) => (
            <article key={video.id} className="overflow-hidden rounded-xl border bg-white">
              <div className="flex aspect-video items-center justify-center bg-gray-200 text-gray-400"><Video size={36} /></div>
              <div className="p-4 text-sm">
                <strong>{index + 1}위 · {video.label}</strong>
                <p className="mt-1 text-xs text-gray-600">{video.ticTypes.join(' · ')} · {formatDuration(video.duration)} · 관찰 {video.observationCount}회</p>
              </div>
            </article>
          ))}
        </div>
      ) : (
      <div className="bg-white border border-gray-300 rounded-2xl p-6 space-y-6">
        <div>
          <h3 className="text-sm font-bold text-gray-900">운동 틱</h3>
          <p className="text-xs text-gray-500 mt-0.5 mb-4">운동 틱 후보가 발견된 영상 {motorTicVideos.length}개</p>
          <div className="flex space-x-3 overflow-x-auto pb-1">
            {motorTicVideos.map((video) => (
              <VideoCard key={video.id} video={video} />
            ))}
          </div>
        </div>
        <div className="border-t border-gray-300 pt-6">
          <h3 className="text-sm font-bold text-gray-900">음성 틱</h3>
          <p className="text-xs text-gray-500 mt-0.5 mb-4">음성 틱 후보가 발견된 영상 {vocalTicVideos.length}개</p>
          <div className="flex space-x-3 overflow-x-auto pb-1">
            {vocalTicVideos.map((video) => (
              <VideoCard key={video.id} video={video} />
            ))}
          </div>
        </div>
      </div>
      )}
    </div>
  );
};

export default MultiVideoReviewPage;

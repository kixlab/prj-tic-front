import React from 'react';
import { useParams } from 'react-router-dom';
import { useCaseContext } from '../context/CaseContext';
import CaseHeader from '../components/layout/CaseHeader';
import { Video, Info } from 'lucide-react';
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

  if (!caseData.initialAssessment) return (
    <div className="mx-auto max-w-6xl space-y-6">
      <CaseHeader phase="videos" />
      <h2 className="font-bold">보호자 제출 영상 {multiVideo.videos.length}개</h2>
      <p className="text-sm text-gray-600">초기 판단을 제출하면 영상별 AI 분석 결과를 확인할 수 있습니다.</p>
      <ul className="grid gap-3 sm:grid-cols-2">
        {multiVideo.videos.map(video => (
          <li key={video.id} className="rounded-xl border bg-white p-4 text-sm">
            {video.label} · {video.uploadedAt} · {video.duration}초
          </li>
        ))}
      </ul>
    </div>
  );

  const top4 = [...multiVideo.videos]
    .sort((a, b) => b.observationCount - a.observationCount)
    .slice(0, 4);
  const motorTicVideos = multiVideo.videos.filter((v) => v.ticTypes.includes('운동 틱'));
  const vocalTicVideos = multiVideo.videos.filter((v) => v.ticTypes.includes('음성 틱'));

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <CaseHeader phase="videos" />

      <div>
        <h2 className="text-sm font-bold text-gray-900">Multi-video Review</h2>
        <p className="text-xs text-gray-500 mt-0.5">{caseData.patientName} 아동에게 업로드된 전체 영상과 AI 최초 분석 결과입니다.</p>
      </div>

      <div className="flex items-start space-x-2 bg-gray-50 border border-gray-300 rounded-xl p-3 text-[11px] text-gray-600 leading-relaxed">
        <Info size={14} className="text-gray-400 flex-shrink-0 mt-0.5" />
        <span>
          아래 영상 카드와 수치는 레이아웃 확인을 위한 예시 데이터입니다. 실제 영상 파일이 업로드되거나 AI 분석이 완료된 상태를 의미하지 않습니다.
        </span>
      </div>

      {/* A. 전체 AI 분석 요약 */}
      <div className="bg-blue-50 border border-blue-300 rounded-2xl p-6">
        <h3 className="text-sm font-bold text-blue-800 mb-5">전체 AI 분석 요약</h3>
        <div className="grid grid-cols-3 gap-6">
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

      {/* B. 틱 행동 주요 영상 TOP 4 */}
      <div className="bg-white border border-gray-300 rounded-2xl p-6">
        <h3 className="text-sm font-bold text-gray-900">틱 행동 주요 영상 TOP 4</h3>
        <p className="text-xs text-gray-500 mt-0.5 mb-4">빈도 및 관찰 횟수를 기준으로 우선 확인할 영상</p>
        <div className="grid grid-cols-4 gap-3">
          {top4.map((video) => (
            <VideoCard key={video.id} video={video} />
          ))}
        </div>
      </div>

      {/* C. 틱 유형별 영상 그룹 */}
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
    </div>
  );
};

export default MultiVideoReviewPage;

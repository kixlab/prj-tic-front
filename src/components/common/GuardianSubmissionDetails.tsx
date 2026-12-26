import { RecordingSummary, ReviewSummary } from '../guardian/GuardianSummary';
import React from 'react';
import { useNavigate } from 'react-router-dom';
import { TicCase } from '../../types/cdss';
import VideoPlayer from '../video/VideoPlayer';
import { Film, ArrowRight } from 'lucide-react';

const SYMPTOM_FIELDS: { key: string; label: string }[] = [
  { key: 'childName', label: '아동의 이름' },
  { key: 'onsetAge', label: '발병 연령' },
  { key: 'durationDescription', label: '증상 지속 기간' },
  { key: 'suspectedTicType', label: '의심되는 틱 종류' },
  { key: 'otherDepartmentOpinion', label: '다른 진료과 소견' },
];

interface GuardianSubmissionDetailsProps {
  caseData: TicCase;
  showAnalysis?: boolean;
}

// 보호자가 제출한 증상 정보 / 원본 영상 / AI 최초 분석 결과 / 보호자 최종 검토 결과를
// 보여주는 공용 표시 컴포넌트. ClinicianInterviewDetailPage와 Phase0GuardianReviewPage가
// 동일한 내용을 각자의 화면 구조(헤더/CTA 버튼)에 맞춰 재사용한다.
const GuardianSubmissionDetails: React.FC<GuardianSubmissionDetailsProps> = ({ caseData, showAnalysis = true }) => {
  const navigate = useNavigate();
  const submission = caseData.guardianSubmission;
  if (!submission) return null;

  const info = submission.symptomInfo as Record<string, any>;
  const multiVideo = caseData.multiVideoReview;

  return (
    <div className="space-y-6">
      {/* 1. 보호자가 최초 입력한 증상 정보 */}
      <div className="bg-white border border-gray-300 rounded-2xl p-6">
        <h3 className="text-sm font-bold text-gray-900 mb-4">1. 보호자 최초 입력 증상 정보</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          {SYMPTOM_FIELDS.map((f) => (
            <div key={f.key} className="p-3 bg-gray-50 rounded-lg border border-gray-300">
              <span className="text-gray-500 font-bold block mb-1">{f.label}</span>
              <span className="text-gray-900 font-semibold">{info[f.key] || '입력 없음'}</span>
            </div>
          ))}
          <div className="p-3 bg-gray-50 rounded-lg border border-gray-300">
            <span className="text-gray-500 font-bold block mb-1">전조 증상 유무</span>
            <span className="text-gray-900 font-semibold">
              {info.hasPreSymptom === true ? '있음' : info.hasPreSymptom === false ? '없음' : '미입력'} {info.preSymptomDetails}
            </span>
          </div>
        </div>
      </div>

      {/* 2 & 3. 원본 증상 영상 + AI 최초 분석 결과/타임라인 */}
      <div className="bg-blue-50 border border-blue-300 rounded-2xl p-6 space-y-4">
        <h3 className="text-sm font-bold text-blue-800">{showAnalysis ? '2-3. 원본 증상 영상 및 AI 최초 분석 결과' : '2. 원본 증상 영상'}</h3>
        <RecordingSummary submission={submission} />
        <VideoPlayer
          clipReview={showAnalysis}
          isMemoSaved={id => {
            const review = submission.guardianReview?.pointReviews?.find(item => item.pointId === id);
            const note = submission.memoDrafts?.[id] ?? review?.note;
            return !!(review?.accurate && review.additional === false) || !!note?.trim()
              || !!review?.status || !!submission.guardianReview?.confirmedTicPoints?.some(point => point.id === id);
          }}
          ticPoints={showAnalysis ? submission.aiPredictionOriginal.ticPoints : []}
          duration={caseData.currentVideo.duration}
          showAI={showAnalysis}
          youtubeId={caseData.currentVideo.youtubeId}
        />
        {showAnalysis && <div className="text-xs text-gray-600">
          AI 예측 분류: <span className="font-bold text-gray-900">{submission.aiPredictionOriginal.classification}</span>
          {' · '}신뢰도 {submission.aiPredictionOriginal.confidencePercent}%
        </div>}

        {multiVideo && (
          <div className="flex items-center justify-between p-3.5 bg-gray-50 border border-gray-300 rounded-xl">
            <div className="flex items-center space-x-2.5">
              <Film size={16} className="text-gray-500 flex-shrink-0" />
              <span className="text-xs text-gray-700">
                이 아동에게 업로드된 영상이 <span className="font-bold text-gray-900">{multiVideo.videos.length}개</span> 있습니다.
              </span>
            </div>
            <button
              onClick={() => navigate(`/cases/${caseData.id}/videos`)}
              className="px-3.5 py-2 bg-gray-900 text-white text-xs font-bold rounded-xl hover:bg-black flex items-center space-x-1.5 flex-shrink-0"
            >
              <span>전체 영상 확인</span>
              <ArrowRight size={13} />
            </button>
          </div>
        )}
      </div>

      {/* 4 & 5. 보호자 최종 검토 결과 + 전체 동의/의견 */}
      {showAnalysis && <div className="bg-white border border-gray-300 rounded-2xl p-6 space-y-4">
        <h3 className="text-sm font-bold text-gray-900">4. 보호자 증상별 검토 결과</h3>
        {submission.guardianReview ? (
          <>
            <div className="flex items-center space-x-3 text-xs">
              <span className="text-gray-500">검토일시: {submission.guardianReview.reviewedAt}</span>
            </div>
            {submission.guardianReview.overallComment && (
              <p className="text-xs text-gray-900 bg-gray-50 border border-gray-300 rounded-lg p-3">
                {submission.guardianReview.overallComment}
              </p>
            )}
            <ReviewSummary submission={submission} />
          </>
        ) : (
          <p className="text-xs text-gray-500">보호자가 아직 AI 분석 결과를 검토하지 않았습니다.</p>
        )}
      </div>}
    </div>
  );
};

export default GuardianSubmissionDetails;

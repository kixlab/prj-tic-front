import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useCaseContext } from '../../context/CaseContext';
import { GuardianReview } from '../../types/cdss';
import GuardianStepHeader from '../../components/guardian/GuardianStepHeader';

const AGREEMENT_OPTIONS: GuardianReview['agreement'][] = ['동의', '일부 동의', '동의하지 않음'];

const GuardianAgreementPage: React.FC = () => {
  const { caseId } = useParams();
  const navigate = useNavigate();
  const { getCase, updateCase } = useCaseContext();
  const caseData = getCase(caseId || '');
  const submission = caseData?.guardianSubmission;

  const [agreement, setAgreement] = useState<GuardianReview['agreement']>(submission?.guardianReview?.agreement || '동의');
  const [overallComment, setOverallComment] = useState(submission?.guardianReview?.overallComment || '');

  if (!caseData || !submission || !submission.guardianReview) {
    return <div className="p-10 text-center text-gray-500">이전 단계(틱 후보 확인)를 먼저 완료해주세요.</div>;
  }

  const prediction = submission.aiPredictionOriginal;
  const pointReviews = submission.guardianReview.pointReviews || [];

  const handleSubmit = () => {
    updateCase(caseId!, {
      guardianSubmission: {
        ...submission,
        guardianReview: {
          ...submission.guardianReview!,
          agreement,
          overallComment,
          reviewedAt: new Date().toLocaleString('ko-KR'),
        },
      },
    });
    navigate(`/guardian-interview/cases/${caseId}/complete`);
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <GuardianStepHeader
        step={4}
        total={5}
        title="전체 분석 결과 확인 및 제출"
        description="앞서 검토한 틱 후보별 결과를 모두 다시 확인한 뒤, 전체 동의 여부와 의견을 남기고 제출해주세요."
      />

      {/* 앞선 단계에서 검토한 전체 틱 후보 목록 */}
      <div className="bg-white border border-gray-300 rounded-2xl p-6 space-y-3">
        <h3 className="text-sm font-bold text-gray-900 mb-1">틱 후보별 검토 결과 요약</h3>
        {prediction.ticPoints.map((p, idx) => {
          const review = pointReviews.find((r) => r.pointId === p.id);
          return (
            <div key={p.id} className="p-3 bg-gray-50 rounded-lg border border-gray-300 text-xs space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-bold text-gray-900">
                  Tic Point {idx + 1} — {p.timeStr}
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                    review?.status === '해당없음'
                      ? 'bg-gray-200 text-gray-500'
                      : 'bg-gray-900 text-white'
                  }`}
                >
                  {review?.status || '확정'}
                </span>
              </div>
              <div className="text-gray-500">AI 최초 예측 분류: <span className="text-gray-900 font-semibold">{prediction.classification}</span></div>
              {review?.note && (
                <div className="text-gray-900 bg-white border border-gray-300 rounded p-2">
                  검토 메모: {review.note}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="bg-white border border-gray-300 rounded-2xl p-6 space-y-4">
        <div>
          <label className="block text-xs font-bold text-gray-900 mb-2">AI 분석 결과에 전체적으로 동의하십니까?</label>
          <div className="grid grid-cols-3 gap-2">
            {AGREEMENT_OPTIONS.map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => setAgreement(opt)}
                aria-pressed={agreement === opt}
                className={`py-2.5 px-3 rounded-lg border text-xs font-bold ${
                  agreement === opt
                    ? 'bg-gray-900 border-gray-900 text-white'
                    : 'bg-white border-gray-300 text-gray-500 hover:bg-gray-50'
                }`}
              >
                {opt}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-gray-900 mb-1">추가 의견</label>
          <textarea
            className="w-full border border-gray-300 rounded-lg p-2.5 text-sm outline-none focus:border-gray-900 h-24"
            placeholder="관찰하신 증상이나 AI 분석 결과에 대한 의견을 자유롭게 남겨주세요."
            value={overallComment}
            onChange={(e) => setOverallComment(e.target.value)}
          />
        </div>
      </div>

      <button
        onClick={handleSubmit}
        className="w-full py-3 bg-gray-900 text-white font-bold text-xs rounded-xl hover:bg-black"
      >
        검토 결과 제출
      </button>
    </div>
  );
};

export default GuardianAgreementPage;

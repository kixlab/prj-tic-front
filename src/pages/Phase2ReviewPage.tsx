import { caseProgress } from '../data/caseProgress';
import { DemoReview } from './ClinicianDemo';
import React, { useState } from 'react';
import { Navigate, useParams, useNavigate } from 'react-router-dom';
import { normalizeSecondary, useCaseContext } from '../context/CaseContext';
import CaseHeader from '../components/layout/CaseHeader';
import { reviewPatient } from '../data/clinicianDemo';
import { Check, X, AlertCircle, Bot, User, CheckCircle2, ShieldAlert } from 'lucide-react';

const Phase2ReviewPage: React.FC = () => {
  const { caseId } = useParams();
  const navigate = useNavigate();
  const { getCase, updateCase } = useCaseContext();
  const caseData = getCase(caseId || '');
  const secondaryTypes = normalizeSecondary(caseData?.initialAssessment?.secondaryClassification);
  const [showModal, setShowModal] = useState(false);

  if (!caseData) return <div className="p-10 text-center">Case를 찾을 수 없습니다.</div>;
  const { phase } = caseProgress(caseData);
  if (phase < 2) return <Navigate replace to={`/cases/${caseData.id}/phase${phase}`} />;

  const handleReviewAction = (action: 'confirm' | 'edit' | 'reject') => {
    if (action === 'edit') {
      setShowModal(true);
    } else {
      updateCase(caseId!, {
        currentPhase: 3,
        reviewAction: { action, decidedAt: new Date().toLocaleString('ko-KR') }
      });
      navigate(`/cases/${caseId}/phase3`);
    }
  };

  const confirmEdit = () => {
    updateCase(caseId!, {
      currentPhase: 3,
      reviewAction: { action: 'edit', decidedAt: new Date().toLocaleString('ko-KR') }
    });
    navigate(`/cases/${caseId}/phase3`);
  };

  const initialRecord = caseData.initialAssessment ? (
    <div className="space-y-3 text-xs bg-gray-50 p-4 rounded-xl border border-gray-300">
      <div className="flex justify-between">
        <span className="text-gray-500 font-bold">1차/2차 분류</span>
        <span className="font-bold text-gray-900">
          {caseData.initialAssessment.primaryClassification} {secondaryTypes?.length ? `> ${secondaryTypes.join(', ')}` : ''}
        </span>
      </div>
      <div className="flex justify-between">
        <span className="text-gray-500 font-bold">확신 정도</span>
        <span className="font-bold text-gray-900">{caseData.initialAssessment.confidence}</span>
      </div>
      <div>
        <span className="text-gray-500 font-bold block mb-1">판단 근거</span>
        <p className="text-gray-900 bg-white p-2.5 rounded-lg border border-gray-300">{caseData.initialAssessment.evidence || '입력된 근거 없음'}</p>
      </div>
      <div>
        <span className="text-gray-500 font-bold block mb-1">임상 메모</span>
        <p className="text-gray-900 bg-white p-2.5 rounded-lg border border-gray-300">{caseData.initialAssessment.notes || '입력된 메모 없음'}</p>
      </div>
      <div className="text-[10px] text-right text-gray-500">제출일시: {caseData.initialAssessment.submittedAt}</div>
    </div>
  ) : (
    <div className="p-6 text-center text-xs text-gray-500 bg-gray-50 rounded-xl">
      초기 판단 기록이 없습니다. Phase 1을 먼저 완료해주세요.
    </div>
  );

  const recommendation = (level: number, controls?: React.ReactNode, details?: React.ReactNode) => (
    <div className="bg-blue-50 p-6 rounded-2xl border-2 border-blue-300 relative overflow-hidden">
      <div className="absolute top-0 right-0 bg-blue-700 text-white text-[10px] font-bold px-4 py-1 rounded-bl-xl">
        AI 분석 결과
      </div>
      <div className="flex items-center space-x-2 mb-4">
        <Bot size={18} className="text-blue-800" />
        <h3 className="text-sm font-bold text-blue-800">B. AI 분석 및 근거 확인</h3>
      </div>

      {controls}
      <div className="space-y-4 text-xs">
        {level === 0 ? (
          <div className="grid grid-cols-1 p-3 bg-white rounded-xl text-sm font-extrabold text-gray-900">
            틱이 의심됩니다.
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 p-3 bg-gray-50 rounded-xl">
            <div>
              <span className="text-blue-700 font-bold block mb-1">AI 예측 분류</span>
              <span className="text-sm font-extrabold text-gray-900">{caseData.aiPrediction.classification}</span>
            </div>
            <div>
              <span className="text-blue-700 font-bold block mb-1">안면 탐지 정확도</span>
              <span className="text-sm font-extrabold text-gray-900">{caseData.aiPrediction.faceDetectionPercent}%</span>
            </div>
          </div>
        )}

        {level === 2 && (
          <div>
            <span className="text-blue-700 font-bold block mb-1.5">AI 주요 탐지 증거</span>
            <ul className="space-y-1.5 pl-2">
              {caseData.aiPrediction.summaryEvidence.map((ev, i) => (
                <li key={i} className="flex items-center text-gray-900">
                  <span className="w-1.5 h-1.5 rounded-full bg-gray-900 mr-2"></span>
                  {ev}
                </li>
              ))}
            </ul>
          </div>
        )}
        {level === 2 && details}

      </div>
    </div>
  );

  const reviewActions = (
    <div className="bg-green-50 p-6 rounded-2xl border-2 border-green-300 ">
      <div className="flex items-center space-x-2 mb-2">
        <CheckCircle2 size={18} className="text-green-800" />
        <h3 className="text-sm font-bold text-green-800">C. 검토 작업 선택</h3>
      </div>
      <p className="text-xs text-gray-500 mb-6">
        AI 분석 결과를 검토한 후 아래 액션 중 하나를 선택하여 최종 단계로 진행하세요.
      </p>

      <div className="grid grid-cols-3 gap-3 mb-4">
        <button
          onClick={() => handleReviewAction('edit')}
          className="p-4 bg-white border-2 border-gray-900 text-gray-900 text-xs font-bold rounded-xl hover:bg-gray-50 flex flex-col items-center justify-center space-y-1 "
        >
          <span>AI 결과 수정</span>
          <span className="text-[10px] font-normal text-gray-500">내용 보완 및 편집</span>
        </button>

        <button
          onClick={() => handleReviewAction('confirm')}
          className="p-4 bg-gray-900 text-white text-xs font-bold rounded-xl hover:bg-black flex flex-col items-center justify-center space-y-1 "
        >
          <span>AI 결과 확인</span>
          <span className="text-[10px] font-normal text-gray-100">결과 그대로 수용</span>
        </button>

        <button
          onClick={() => handleReviewAction('reject')}
          className="p-4 bg-white border-2 border-gray-400 text-gray-500 text-xs font-bold rounded-xl hover:bg-gray-50 flex flex-col items-center justify-center space-y-1 "
        >
          <span>AI 결과 거부</span>
          <span className="text-[10px] font-normal text-gray-500">임상의 판단 우선</span>
        </button>
      </div>

      <div className="p-3 bg-gray-100 rounded-xl text-[11px] text-gray-500 leading-relaxed">
        * 각 선택에 따라 감사 로그(Audit Trail)에 기록이 남으며, 3단계(최종 판단)에서 반영됩니다.
      </div>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <CaseHeader phase={2} />
      <DemoReview key={caseData.id} patient={reviewPatient(caseData)}
        savedReview={caseData.finalDecision?.eventReview} reviewActions={reviewActions}
        initialRecord={initialRecord} renderRecommendation={recommendation} video={caseData.currentVideo} />

      {/* 수정 확인 모달 */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[100] flex items-center justify-center p-4 ">
          <div className="bg-white rounded-2xl max-w-sm w-full p-8 text-center space-y-4">
            <div className="w-16 h-16 bg-gray-50 text-gray-900 rounded-full flex items-center justify-center mx-auto">
              <AlertCircle size={32} />
            </div>
            <h3 className="text-lg font-bold text-gray-900">임상의 판단 수정 모드 진입</h3>
            <p className="text-xs text-gray-500 leading-relaxed">
              AI 분석 결과를 바탕으로 초기 판단을 수정할 수 있도록 편집 화면(3단계)으로 이동합니다.
            </p>
            <div className="flex space-x-3 pt-2">
              <button
                onClick={() => setShowModal(false)}
                className="flex-1 py-3 text-xs font-bold text-gray-500 bg-gray-100 rounded-xl hover:bg-gray-200"
              >
                취소
              </button>
              <button
                onClick={confirmEdit}
                className="flex-1 py-3 text-xs font-bold text-white bg-gray-900 rounded-xl hover:bg-black"
              >
                확인 및 이동
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Phase2ReviewPage;

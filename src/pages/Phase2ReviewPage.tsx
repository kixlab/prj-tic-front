import { caseProgress } from '../data/caseProgress';
import { DemoReview } from './ClinicianDemo';
import React from 'react';
import { Navigate, useParams, useNavigate } from 'react-router-dom';
import { normalizeSecondary, useCaseContext } from '../context/CaseContext';
import CaseHeader from '../components/layout/CaseHeader';
import { reviewPatient } from '../data/clinicianDemo';
import { Bot } from 'lucide-react';

const Phase2ReviewPage: React.FC = () => {
  const { caseId } = useParams();
  const navigate = useNavigate();
  const { getCase, updateCase } = useCaseContext();
  const caseData = getCase(caseId || '');
  const secondaryTypes = normalizeSecondary(caseData?.initialAssessment?.secondaryClassification);

  if (!caseData) return <div className="p-10 text-center">Case를 찾을 수 없습니다.</div>;
  const { phase } = caseProgress(caseData);
  if (phase < 2) return <Navigate replace to={`/cases/${caseData.id}/phase${phase}`} />;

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
      초기 판단 기록이 없습니다. 1단계를 먼저 완료해주세요.
    </div>
  );

  const recommendation = (level: number, controls?: React.ReactNode, details?: React.ReactNode) => (
    <div className="max-md:order-2 bg-blue-50 p-6 rounded-2xl border-2 border-blue-300 relative overflow-hidden">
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
    <button type="button" className="max-md:order-3 w-full rounded-xl bg-gray-900 py-4 text-sm font-bold text-white hover:bg-black"
      onClick={() => {
        if (phase === 2) updateCase(caseData.id, { currentPhase: 3 });
        navigate(`/cases/${caseData.id}/phase3`);
      }}>
      최종 판단으로 이동
    </button>
  );

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <CaseHeader phase={2} />
      <DemoReview key={caseData.id} patient={reviewPatient(caseData)}
        savedReview={caseData.finalDecision?.eventReview} reviewActions={reviewActions}
        initialRecord={initialRecord} renderRecommendation={recommendation} video={caseData.currentVideo} />
    </div>
  );
};

export default Phase2ReviewPage;

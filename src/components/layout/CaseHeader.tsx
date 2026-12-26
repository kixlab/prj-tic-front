import { caseProgress } from '../../data/caseProgress';
import React from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ChevronLeft, Info, History, Video, CheckCircle, Clock } from 'lucide-react';
import { useCaseContext } from '../../context/CaseContext';

interface CaseHeaderProps {
  phase: 0 | 1 | 2 | 3 | 'compare' | 'videos';
}

const CaseHeader: React.FC<CaseHeaderProps> = ({ phase }) => {
  const { caseId } = useParams();
  const navigate = useNavigate();
  const { getCase } = useCaseContext();
  const caseData = getCase(caseId || '');

  if (!caseData) return null;

  const progress = caseProgress(caseData);
  const isDetailPage = phase === 'compare' || phase === 'videos';

  const steps = [
    { num: 0, stepStr: '00', label: '0단계: 보호자 제공 정보 확인', path: 'phase0' },
    { num: 1, stepStr: '01', label: '1단계: 임상의 초기 판단', path: 'phase1' },
    { num: 2, stepStr: '02', label: '2단계: AI 분석 및 근거 검토', path: 'phase2' },
    { num: 3, stepStr: '03', label: '3단계: 판단 확정 및 최종 기록', path: 'phase3' },
  ];

  return (
    <div className="space-y-4 mb-6">
      {/* 상단 네비게이션 및 환자 요약 바 */}
      <div className="flex items-center justify-between max-md:flex-col max-md:items-stretch max-md:gap-3">
        <div className="flex items-center space-x-4">
          <button
            onClick={() => navigate(`/cases/${caseData.id}`)}
            className="p-2 hover:bg-white rounded-xl border border-transparent hover:border-gray-300 "
            title="환자 개인 대시보드로 이동"
          >
            <ChevronLeft size={20} className="text-gray-900" />
          </button>
          <div>
            <div className="flex items-center space-x-2 text-xs text-gray-500 mb-0.5">
              <span className="flex items-center font-bold text-gray-900">
                {caseData.patientName} ({caseData.patientId})
              </span>
              <span>•</span>
              <span className="flex items-center">
                <CalendarIcon size={12} className="mr-1 text-gray-900" /> {caseData.visitDate}
              </span>
            </div>
            <h1 className="text-xl font-bold text-gray-900">Case {caseData.id}</h1>
          </div>
        </div>

        <div className="flex items-center space-x-3">
          {!isDetailPage && (
            <button
              onClick={() => navigate(`/cases/${caseId}/compare`)}
              className="px-3.5 py-2 text-xs font-bold border border-gray-300 bg-white hover:bg-gray-50 text-gray-900 rounded-xl flex items-center space-x-2 "
            >
              <Video size={14} className="text-gray-900" />
              <span>이전 영상 비교</span>
            </button>
          )}
          <button
            onClick={() => navigate(`/cases/${caseData.id}`)}
            className="px-3.5 py-2 text-xs font-bold bg-gray-100 text-gray-700 hover:bg-gray-300 rounded-xl "
          >
            환자 대시보드
          </button>
        </div>
      </div>

      {/* Case 정보 상세 바 */}
      <div className="bg-white border border-gray-300 rounded-xl p-4 flex items-center justify-between max-md:flex-col max-md:items-stretch max-md:gap-3 ">
        <div className="flex items-center md:space-x-6 max-md:flex-col max-md:items-stretch max-md:gap-3">
          <div className="md:border-r border-gray-300 md:pr-6">
            <div className="text-[10px] uppercase tracking-wider text-gray-500 mb-1 font-bold">주요 증상 요약</div>
            <div className="text-sm font-bold text-gray-900">{caseData.symptomSummary}</div>
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-wider text-gray-500 mb-1 font-bold">상세 관찰 내용</div>
            <div className="text-sm text-gray-500">{caseData.symptomDetail}</div>
          </div>
        </div>
        {isDetailPage && (
          <button
            onClick={() => navigate(`/cases/${caseId}/phase${progress.phase}`)}
            className="px-4 py-2 bg-gray-900 text-white text-xs font-bold rounded-lg hover:bg-black "
          >
            검토 화면으로 돌아가기
          </button>
        )}
      </div>

      {/* 0~3단계 스테퍼 - 강한 시각적 구분 적용 */}
      {!isDetailPage && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2 md:gap-3">
          {steps.map((step) => {
            const isCurrent = phase === step.num;
            const isCompleted = progress.phase > step.num || progress.finalized;

            return (
              <div
                key={step.num}
                aria-disabled={step.num >= 2 && step.num > progress.phase}
                onClick={() => {
                  if (step.num < 2 || step.num <= progress.phase) navigate(`/cases/${caseId}/${step.path}`);
                }}
                className={`p-3.5 rounded-xl border-2 cursor-pointer aria-disabled:cursor-not-allowed flex items-center justify-between ${
                  isCurrent
                    ? 'bg-white border-gray-900 ring-2 ring-gray-900/10'
                    : isCompleted
                    ? 'bg-gray-50 border-gray-300 text-gray-700'
                    : 'bg-gray-50 border-transparent text-gray-500 hover:bg-gray-100'
                }`}
              >
                <div className="flex items-center space-x-3">
                  <div className={`w-7 h-7 rounded-lg flex items-center justify-center font-bold text-xs ${
                    isCurrent
                      ? 'bg-gray-900 text-white'
                      : isCompleted
                      ? 'bg-gray-300 text-gray-900'
                      : 'bg-gray-200 text-gray-500'
                  }`}>
                    {step.stepStr}
                  </div>
                  <div>
                    <div className={`text-xs font-bold ${isCurrent ? 'text-gray-900' : 'text-inherit'}`}>
                      {step.label}
                    </div>
                    <div className="text-[10px] opacity-75">
                      {isCurrent ? '현재 진행 중' : isCompleted ? '작성 완료' : '대기 중'}
                    </div>
                  </div>
                </div>
                {isCompleted && <CheckCircle size={16} className="text-gray-900" />}
                {isCurrent && <Clock size={16} className="text-gray-900 " />}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

const CalendarIcon: React.FC<{ size: number; className?: string }> = ({ size, className }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
    <line x1="16" y1="2" x2="16" y2="6"></line>
    <line x1="8" y1="2" x2="8" y2="6"></line>
    <line x1="3" y1="10" x2="21" y2="10"></line>
  </svg>
);

export default CaseHeader;

import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useCaseContext } from '../context/CaseContext';
import CaseHeader from '../components/layout/CaseHeader';
import GuardianSubmissionDetails from '../components/common/GuardianSubmissionDetails';
import { ArrowRight } from 'lucide-react';

const Phase0GuardianReviewPage: React.FC = () => {
  const { caseId } = useParams();
  const navigate = useNavigate();
  const { getCase, updateCase } = useCaseContext();
  const caseData = getCase(caseId || '');

  if (!caseData) return null;

  function next() {
    if (caseData?.status === 'pending') updateCase(caseData.id, { status: 'in_review' });
    navigate(`/cases/${caseId}/phase1`);
  }

  const submission = caseData.guardianSubmission;

  return (
    <div className="max-w-5xl mx-auto">
      <CaseHeader phase={0} />

      {submission ? (
        <div className="space-y-6">
          <GuardianSubmissionDetails caseData={caseData} showAnalysis={!!caseData.initialAssessment} />
          <button
            onClick={next}
            className="w-full py-3 bg-gray-900 text-white font-bold text-xs rounded-xl hover:bg-black flex items-center justify-center space-x-2"
          >
            <span>다음 단계</span>
            <ArrowRight size={14} />
          </button>
        </div>
      ) : (
        <div className="bg-white border border-gray-300 rounded-2xl p-10 text-center space-y-4">
          <p className="text-sm text-gray-500">
            보호자가 제출한 정보가 없는 일반 케이스입니다. 0단계를 건너뛰고 1단계부터 진행해 주세요.
          </p>
          <button
            onClick={next}
            className="px-5 py-2.5 bg-gray-900 text-white font-bold text-xs rounded-xl hover:bg-black inline-flex items-center space-x-2"
          >
            <span>Phase 1로 이동</span>
            <ArrowRight size={14} />
          </button>
        </div>
      )}
    </div>
  );
};

export default Phase0GuardianReviewPage;

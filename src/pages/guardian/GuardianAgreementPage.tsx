import GuardianStepActions from '../../components/guardian/GuardianStepActions';
import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useCaseContext } from '../../context/CaseContext';
import { IntakeSummary, ReviewSummary } from '../../components/guardian/GuardianSummary';
import GuardianStepHeader from '../../components/guardian/GuardianStepHeader';

const GuardianAgreementPage: React.FC = () => {
  const { caseId } = useParams();
  const navigate = useNavigate();
  const { getCase, updateCase } = useCaseContext();
  const caseData = getCase(caseId || '');
  const submission = caseData?.guardianSubmission;

  if (!caseData || !submission || !submission.guardianReview) {
    return <div className="p-10 text-center text-gray-500">이전 단계(틱 후보 확인)를 먼저 완료해주세요.</div>;
  }

  const handleSubmit = () => {
    updateCase(caseId!, {
      guardianSubmission: {
        ...submission,
        guardianReview: {
          ...submission.guardianReview!,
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
        description="입력한 내용을 확인하고 제출해주세요."
      />
      <IntakeSummary submission={submission} />
      <section className="space-y-3">
        <h2 className="text-lg font-bold">증상별 검토 결과</h2>
        <ReviewSummary submission={submission} />
      </section>
      <GuardianStepActions previous={`/guardian-interview/cases/${caseId}/candidates`}>
        <button
          onClick={handleSubmit}
          className="w-full py-3 bg-gray-900 text-white font-bold text-xs rounded-xl hover:bg-black"
        >
          검토 결과 제출
        </button>
      </GuardianStepActions>
    </div>
  );
};

export default GuardianAgreementPage;

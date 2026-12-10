import React from 'react';
import { useNavigate } from 'react-router-dom';
import GuardianStepHeader from '../../components/guardian/GuardianStepHeader';
import { CheckCircle2 } from 'lucide-react';

const GuardianCompletePage: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className="max-w-xl mx-auto space-y-6">
      <GuardianStepHeader step={5} total={5} title="검토 결과 제출 완료" />
      <div className="bg-white border border-gray-300 rounded-2xl p-10 text-center space-y-4">
        <CheckCircle2 size={40} className="text-gray-900 mx-auto" />
        <h2 className="text-lg font-bold text-gray-900">검토가 제출되었습니다</h2>
        <p className="text-xs text-gray-500 leading-relaxed">
          입력하신 증상 정보와 AI 분석 결과 검토 내용이 담당 임상의에게 전달되었습니다.
          이후 절차는 담당 의료기관에서 안내드립니다.
        </p>
        <button
          onClick={() => navigate('/guardian-interview')}
          className="px-5 py-2.5 border border-gray-300 text-gray-900 text-xs font-bold rounded-xl hover:bg-gray-50"
        >
          새 증상 등록하기
        </button>
      </div>
    </div>
  );
};

export default GuardianCompletePage;

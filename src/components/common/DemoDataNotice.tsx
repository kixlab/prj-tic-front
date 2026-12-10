import React from 'react';
import { Info } from 'lucide-react';

interface DemoDataNoticeProps {
  className?: string;
}

const DemoDataNotice: React.FC<DemoDataNoticeProps> = ({ className = '' }) => (
  <div className={`flex items-start space-x-2 bg-gray-50 border border-gray-300 rounded-xl p-3 text-[11px] text-gray-600 leading-relaxed ${className}`}>
    <Info size={14} className="text-gray-400 flex-shrink-0 mt-0.5" />
    <span>
      현재 표시되는 AI 탐지 결과는 시스템의 분석 기능을 설명하기 위한 시연용 임의 데이터이며, 실제 AI 모델의 추론 결과가 아닙니다.
    </span>
  </div>
);

export default DemoDataNotice;

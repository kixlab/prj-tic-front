import React from 'react';

interface GuardianStepHeaderProps {
  step: number;
  total: number;
  title: string;
  description?: string;
}

const GuardianStepHeader: React.FC<GuardianStepHeaderProps> = ({ step, total, title, description }) => (
  <div className="space-y-1 md:space-y-2">
    <div className="flex items-center space-x-2 text-[11px] font-bold text-gray-500">
      <span className="px-2 py-0.5 rounded-full bg-gray-900 text-white">{step} / {total}</span>
      <span>보호자 인터뷰</span>
    </div>
    <h1 className="text-lg md:text-xl font-bold text-gray-900">{title}</h1>
    {description && <p className="text-xs text-gray-500">{description}</p>}
  </div>
);

export default GuardianStepHeader;

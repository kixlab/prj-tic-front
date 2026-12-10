import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCaseContext } from '../../context/CaseContext';
import { TicCase } from '../../types/cdss';
import GuardianStepHeader from '../../components/guardian/GuardianStepHeader';

const GuardianInfoPage: React.FC = () => {
  const navigate = useNavigate();
  const { addCase } = useCaseContext();

  // 시연 편의를 위해 기본값을 미리 채워두고, 보호자가 값을 수정하지 않아도 다음 단계로 진행할 수 있도록 한다.
  const [form, setForm] = useState({
    childName: '김민준',
    hasPreSymptom: true as boolean | null,
    onsetAge: '7세',
    durationDescription: '약 3개월째 지속',
    otherDepartmentOpinion: '소아정신과에서 경과 관찰 중',
    suspectedTicType: '눈 깜빡임, 어깨 들썩임',
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.childName) {
      alert('아동의 이름을 입력해주세요.');
      return;
    }

    const caseId = `C-G${Math.floor(Math.random() * 90000) + 10000}`;
    const patientId = `P-G${Math.floor(Math.random() * 9000) + 1000}`;
    const now = new Date();

    const newCase: TicCase = {
      id: caseId,
      patientId,
      patientName: form.childName,
      visitDate: now.toISOString().split('T')[0].replace(/-/g, '.'),
      symptomSummary: form.suspectedTicType || '보호자 제출 — 증상 확인 필요',
      symptomDetail: form.durationDescription ? `지속기간: ${form.durationDescription}` : '',
      status: 'pending',
      currentPhase: 1,
      updatedAt: now.toLocaleString('ko-KR'),
      currentVideo: { title: `${form.childName} 증상 영상`, duration: 0, ticPoints: [] },
      aiPrediction: { classification: '해당 없음', confidencePercent: 0, faceDetectionPercent: 0, summaryEvidence: [], ticPoints: [] },
      guardianSubmission: {
        symptomInfo: { ...form },
        submittedAt: now.toLocaleString('ko-KR'),
        aiPredictionOriginal: { classification: '해당 없음', confidencePercent: 0, faceDetectionPercent: 0, summaryEvidence: [], ticPoints: [] },
      },
    };

    addCase(newCase);
    navigate(`/guardian-interview/cases/${caseId}/upload`);
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <GuardianStepHeader
        step={1}
        total={5}
        title="아동 증상 정보 입력"
        description="아동의 증상 정보를 입력해주세요. 입력하신 정보는 담당 임상의에게 전달됩니다."
      />

      <form onSubmit={handleSubmit} className="bg-white border border-gray-300 rounded-2xl p-6 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-gray-900 mb-1">아동의 이름*</label>
            <input
              type="text"
              className="w-full border border-gray-300 rounded-lg p-2.5 text-sm outline-none focus:border-gray-900"
              placeholder="예: 김*진"
              value={form.childName}
              onChange={(e) => setForm({ ...form, childName: e.target.value })}
              required
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-900 mb-1">발병 연령</label>
            <input
              type="text"
              className="w-full border border-gray-300 rounded-lg p-2.5 text-sm outline-none focus:border-gray-900"
              placeholder="예: 7세"
              value={form.onsetAge}
              onChange={(e) => setForm({ ...form, onsetAge: e.target.value })}
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-gray-900 mb-2">전조 증상 유무</label>
          <div className="grid grid-cols-2 gap-2">
            {[{ label: '있음', value: true }, { label: '없음', value: false }].map((opt) => (
              <button
                key={opt.label}
                type="button"
                onClick={() => setForm({ ...form, hasPreSymptom: opt.value })}
                aria-pressed={form.hasPreSymptom === opt.value}
                className={`py-2.5 px-3 rounded-lg border text-xs font-bold ${
                  form.hasPreSymptom === opt.value
                    ? 'bg-gray-900 border-gray-900 text-white'
                    : 'bg-white border-gray-300 text-gray-500 hover:bg-gray-50'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-gray-900 mb-1">증상 지속 기간</label>
          <input
            type="text"
            className="w-full border border-gray-300 rounded-lg p-2.5 text-sm outline-none focus:border-gray-900"
            placeholder="예: 약 3개월째 지속"
            value={form.durationDescription}
            onChange={(e) => setForm({ ...form, durationDescription: e.target.value })}
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-gray-900 mb-1">의심되는 틱 종류</label>
          <input
            type="text"
            className="w-full border border-gray-300 rounded-lg p-2.5 text-sm outline-none focus:border-gray-900"
            placeholder="예: 눈 깜빡임, 어깨 들썩임 등"
            value={form.suspectedTicType}
            onChange={(e) => setForm({ ...form, suspectedTicType: e.target.value })}
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-gray-900 mb-1">다른 진료과 소견</label>
          <textarea
            className="w-full border border-gray-300 rounded-lg p-2.5 text-sm outline-none focus:border-gray-900 h-20"
            placeholder="다른 진료과에서 받은 소견이 있다면 입력해주세요."
            value={form.otherDepartmentOpinion}
            onChange={(e) => setForm({ ...form, otherDepartmentOpinion: e.target.value })}
          />
        </div>

        <button
          type="submit"
          className="w-full py-3 bg-gray-900 text-white font-bold text-xs rounded-xl hover:bg-black"
        >
          다음: 증상 영상 업로드
        </button>
      </form>
    </div>
  );
};

export default GuardianInfoPage;

import { useGuardianInterviewCase } from './useGuardianInterviewCase';
import React, { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useCaseContext } from '../../context/CaseContext';
import { TicCase } from '../../types/cdss';
import GuardianStepHeader from '../../components/guardian/GuardianStepHeader';

const GuardianInfoPage: React.FC = () => {
  const navigate = useNavigate();
  const { addCase } = useCaseContext();
  const { caseId: existingId } = useParams();
  const { caseData, saveCase } = useGuardianInterviewCase(existingId);
  const saved = caseData?.guardianSubmission?.symptomInfo;

  const [form, setForm] = useState(saved ? { ...saved, preSymptomDetails: saved.preSymptomDetails ?? '' } : {
    childName: '',
    preSymptomDetails: '가슴이 답답하다',
    hasPreSymptom: true as boolean | null,
    onsetAge: '7세',
    durationDescription: '약 3개월째 지속',
    otherDepartmentOpinion: '소아정신과에서 경과 관찰 중',
    suspectedTicType: '눈 깜빡임, 어깨 들썩임',
  });

  const complete = form.hasPreSymptom !== null &&
    (!form.hasPreSymptom || !!form.preSymptomDetails.trim()) &&
    [form.childName, form.onsetAge, form.durationDescription, form.suspectedTicType,
      form.otherDepartmentOpinion].every(value => value.trim().length > 0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!complete) return;

    if (caseData?.guardianSubmission) {
      saveCase({
        patientName: form.childName,
        symptomSummary: form.suspectedTicType,
        symptomDetail: `지속기간: ${form.durationDescription}`,
        guardianSubmission: {
          ...caseData.guardianSubmission,
          symptomInfo: { ...form, preSymptomDetails: form.hasPreSymptom ? form.preSymptomDetails : undefined },
        },
      });
      navigate(`/guardian-interview/cases/${caseData.id}/upload`);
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
        symptomInfo: { ...form, preSymptomDetails: form.hasPreSymptom ? form.preSymptomDetails : undefined },
        submittedAt: now.toLocaleString('ko-KR'),
        aiPredictionOriginal: { classification: '해당 없음', confidencePercent: 0, faceDetectionPercent: 0, summaryEvidence: [], ticPoints: [] },
      },
    };

    addCase(newCase);
    navigate(`/guardian-interview/cases/${caseId}/upload`);
  };

  return (
    <div className="max-w-3xl mx-auto space-y-4 md:space-y-6">
      <GuardianStepHeader
        step={1}
        total={5}
        title="아동 증상 정보 입력"
      />

      <form onSubmit={handleSubmit} className="bg-white border border-gray-300 rounded-2xl px-4 py-3 sm:px-6 md:py-6 space-y-4 md:space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 md:gap-4">
          <div>
            <label className="block text-xs font-bold text-gray-900 mb-1">아동의 이름*</label>
            <input required
              type="text"
              className="w-full border border-gray-300 rounded-lg px-2.5 py-1.5 md:py-2.5 text-base md:text-sm outline-none focus:border-gray-900"
              placeholder="예: 김*진"
              value={form.childName}
              onChange={(e) => setForm({ ...form, childName: e.target.value })}
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-900 mb-1">발병 연령*</label>
            <input required
              type="text"
              className="w-full border border-gray-300 rounded-lg px-2.5 py-1.5 md:py-2.5 text-base md:text-sm outline-none focus:border-gray-900"
              placeholder="예: 7세"
              value={form.onsetAge}
              onChange={(e) => setForm({ ...form, onsetAge: e.target.value })}
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-gray-900 mb-2">전조 증상 유무*</label>
          <div className="grid grid-cols-2 gap-2">
            {[{ label: '있음', value: true }, { label: '없음', value: false }].map((opt) => (
              <button
                key={opt.label}
                type="button"
                onClick={() => setForm({ ...form, hasPreSymptom: opt.value })}
                aria-pressed={form.hasPreSymptom === opt.value}
                className={`min-h-10 md:min-h-11 py-2 md:py-2.5 px-3 rounded-lg border text-xs font-bold ${
                  form.hasPreSymptom === opt.value
                    ? 'bg-gray-900 border-gray-900 text-white'
                    : 'bg-white border-gray-300 text-gray-500 hover:bg-gray-50'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
          {form.hasPreSymptom && (
            <label className="mt-3 block text-xs font-bold">전조 증상 설명*
            <textarea required aria-label="전조 증상 설명" placeholder="증상이 나타나기 전 아이가 느끼는 감각이나 변화를 적어주세요."
              className="font-normal mt-2 w-full border border-gray-300 rounded-lg px-2.5 py-1.5 md:py-2.5 text-base md:text-sm h-16 md:h-20"
              value={form.preSymptomDetails} onChange={e => setForm({ ...form, preSymptomDetails: e.target.value })} />
            </label>
          )}
        </div>

        <div>
          <label className="block text-xs font-bold text-gray-900 mb-1">증상 지속 기간*</label>
          <input required
            type="text"
            className="w-full border border-gray-300 rounded-lg px-2.5 py-1.5 md:py-2.5 text-base md:text-sm outline-none focus:border-gray-900"
            placeholder="예: 약 3개월째 지속"
            value={form.durationDescription}
            onChange={(e) => setForm({ ...form, durationDescription: e.target.value })}
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-gray-900 mb-1">의심되는 틱 종류*</label>
          <input required
            type="text"
            className="w-full border border-gray-300 rounded-lg px-2.5 py-1.5 md:py-2.5 text-base md:text-sm outline-none focus:border-gray-900"
            placeholder="예: 눈 깜빡임, 어깨 들썩임 등"
            value={form.suspectedTicType}
            onChange={(e) => setForm({ ...form, suspectedTicType: e.target.value })}
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-gray-900 mb-1">다른 진료과 소견*</label>
          <textarea required
            className="w-full border border-gray-300 rounded-lg px-2.5 py-1.5 md:py-2.5 text-base md:text-sm outline-none focus:border-gray-900 h-16 md:h-20"
            placeholder="다른 진료과에서 받은 소견이 있다면 입력해주세요."
            value={form.otherDepartmentOpinion}
            onChange={(e) => setForm({ ...form, otherDepartmentOpinion: e.target.value })}
          />
        </div>

        <button
          type="submit"
          disabled={!complete}
          className="w-full py-3 bg-gray-900 text-white font-bold text-xs rounded-xl enabled:hover:bg-black disabled:bg-gray-400 disabled:cursor-not-allowed"
        >
          다음: 증상 영상 업로드
        </button>
      </form>
    </div>
  );
};

export default GuardianInfoPage;

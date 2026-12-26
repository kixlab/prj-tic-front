import StageBadge from '../components/common/StageBadge';
import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { normalizeSecondary, useCaseContext } from '../context/CaseContext';
import CaseHeader from '../components/layout/CaseHeader';
import GuardianReference from '../components/guardian/GuardianReference';
import VideoPlayer from '../components/video/VideoPlayer';
import { PrimaryTicClassification, SecondaryTicClassification, ConfidenceLevel } from '../types/cdss';

const Phase1InitialPage: React.FC = () => {
  const { caseId } = useParams();
  const navigate = useNavigate();
  const { getCase, updateCase } = useCaseContext();
  const caseData = getCase(caseId || '');
  const secondaryTypes = normalizeSecondary(caseData?.initialAssessment?.secondaryClassification);

  const [form, setForm] = useState({
    primaryClassification: (caseData?.initialAssessment?.primaryClassification || '틱') as PrimaryTicClassification,
    secondaryClassification: secondaryTypes?.length ? secondaryTypes : ['행동 틱'] as SecondaryTicClassification[],
    confidence: (caseData?.initialAssessment?.confidence || '중간') as ConfidenceLevel,
    evidence: caseData?.initialAssessment?.evidence || '',
    notes: caseData?.initialAssessment?.notes || '',
  });

  const toggleSecondary = (type: SecondaryTicClassification) => {
    setForm((prev) => ({
      ...prev,
      secondaryClassification: prev.secondaryClassification.includes(type)
        ? prev.secondaryClassification.filter((t) => t !== type)
        : [...prev.secondaryClassification, type],
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    // 1차 분류가 '틱'이 아닌 경우 2차 분류는 undefined 처리
    const isTic = form.primaryClassification === '틱';
    const secondary = isTic ? form.secondaryClassification : undefined;
    const legacyClassification = isTic ? form.secondaryClassification.join(', ') || '해당 없음' : '해당 없음';

    updateCase(caseId!, {
      currentPhase: 2,
      status: 'in_review',
      initialAssessment: {
        primaryClassification: form.primaryClassification,
        secondaryClassification: secondary,
        classification: legacyClassification as any,
        confidence: form.confidence,
        evidence: form.evidence,
        notes: form.notes,
        submittedAt: new Date().toLocaleString('ko-KR')
      }
    });
    navigate(`/cases/${caseId}/phase2`);
  };

  if (!caseData) return <div className="p-10 text-center">Case를 찾을 수 없습니다.</div>;

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <CaseHeader phase={1} />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Left: Video Area */}
        <div className="bg-white p-5 rounded-2xl border border-gray-300 space-y-4">
          <div className="flex items-center justify-between border-b border-gray-300 pb-3">
            <h3 className="text-sm font-bold text-gray-900">환자 촬영 영상 (초기 판단용)</h3>
          </div>
          {caseData.guardianSubmission ? (
            <GuardianReference key={caseData.id} submission={caseData.guardianSubmission} video={caseData.currentVideo} />
          ) : (
            <VideoPlayer
              ticPoints={[]}
              duration={caseData.currentVideo.duration}
              showAI={false}
              youtubeId={caseData.currentVideo.youtubeId}
            />
          )}
        </div>

        {/* Right: Initial Form with highlighted box */}
        <form
          onSubmit={handleSubmit}
          className="bg-green-50 p-6 rounded-2xl border-2 border-green-300 flex flex-col justify-between relative overflow-hidden"
        >
          <StageBadge>1단계 진행 중</StageBadge>
          <div className="pt-3 md:pt-1">
            <h2 className="text-lg font-bold text-green-800 mb-1">임상의 초기 판단 작성</h2>
            <p className="text-xs text-gray-500 mb-6">
              AI 예측 결과를 확인하기 전, 의료진의 순수한 임상적 판단을 작성하여 영구 보존합니다.
            </p>

            <div className="space-y-6">
              {/* 1차 분류: 틱 여부 */}
              <div>
                <label className="block text-xs font-bold text-gray-900 mb-2">
                  1차 분류: 틱 증상 여부*
                </label>
                <div className="primary-classification">
                  {(['틱', '틱 아님', '부정확 / 판단 보류'] as PrimaryTicClassification[]).map((option) => (
                    <button
                      key={option}
                      type="button"
                      onClick={() => setForm({ ...form, primaryClassification: option })}
                      className={`py-2.5 rounded-xl border text-xs font-bold ${
                        form.primaryClassification === option
                          ? 'bg-gray-900 border-gray-900 text-white '
                          : 'bg-white border-gray-300 text-gray-500 hover:bg-gray-50'
                      }`}
                    >
                      {option}
                    </button>
                  ))}
                </div>
              </div>

              {/* 2차 분류: '틱'일 때만 조건부 표시 */}
              {form.primaryClassification === '틱' && (
                <div className="p-4 bg-gray-50 rounded-xl border border-gray-300 ">
                  <label className="block text-xs font-bold text-gray-700 mb-2">
                    2차 분류: 틱 세부 유형 (복수 선택 가능)*
                  </label>
                  <div className="grid grid-cols-3 gap-1 sm:gap-2">
                    {(['행동 틱', '음성 틱', '복합 틱'] as SecondaryTicClassification[]).map((type) => (
                      <button
                        key={type}
                        type="button"
                        onClick={() => toggleSecondary(type)}
                        aria-pressed={form.secondaryClassification.includes(type)}
                        className={`py-2 px-1 sm:px-3 max-sm:whitespace-nowrap rounded-lg border text-xs font-bold ${
                          form.secondaryClassification.includes(type)
                            ? 'bg-gray-900 border-gray-900 text-white'
                            : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-100'
                        }`}
                      >
                        {type}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* 확신 정도 */}
              <div>
                <label className="block text-xs font-bold text-gray-900 mb-2">임상적 확신 정도</label>
                <div className="flex md:space-x-6 max-md:flex-wrap max-md:gap-3">
                  {(['높음', '중간', '낮음'] as ConfidenceLevel[]).map((level) => (
                    <label key={level} className="flex items-center space-x-2 text-xs font-medium text-gray-900 cursor-pointer">
                      <input
                        type="radio"
                        name="confidence"
                        value={level}
                        checked={form.confidence === level}
                        onChange={(e) => setForm({ ...form, confidence: e.target.value as ConfidenceLevel })}
                        className="accent-gray-900"
                      />
                      <span>{level}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* 임상적 근거 */}
              <div>
                <label className="block text-xs font-bold text-gray-900 mb-2">주요 판단 근거</label>
                <textarea
                  className="w-full p-3 border border-gray-300 rounded-xl text-xs focus:outline-none focus:border-gray-900 h-20"
                  placeholder="영상에서 관찰된 증거 및 근거를 입력하세요. (예: 코 끝 수축 관찰됨)"
                  value={form.evidence}
                  onChange={(e) => setForm({ ...form, evidence: e.target.value })}
                />
              </div>

              {/* 소견 및 메모 */}
              <div>
                <label className="block text-xs font-bold text-gray-900 mb-2">추가 임상 메모</label>
                <textarea
                  className="w-full p-3 border border-gray-300 rounded-xl text-xs focus:outline-none focus:border-gray-900 h-20"
                  placeholder="환자 상태나 관찰 맥락에 대한 추가 메모를 적어주세요."
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                />
              </div>
            </div>
          </div>

          <div className="mt-8 pt-4 border-t border-gray-300 flex items-center justify-between">
            <button
              type="button"
              className="text-xs font-bold text-gray-500 hover:text-gray-900"
              onClick={() => setForm({ primaryClassification: '틱', secondaryClassification: ['행동 틱'], confidence: '중간', evidence: '', notes: '' })}
            >
              초기화
            </button>
            <button
              type="submit"
              className="px-6 py-3 bg-gray-900 text-white font-bold text-xs rounded-xl hover:bg-black "
            >
              초기 판단 저장 및 2단계 이동
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default Phase1InitialPage;

import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useGuardianInterviewCase } from './useGuardianInterviewCase';
import GuardianStepHeader from '../../components/guardian/GuardianStepHeader';
import VideoPlayer from '../../components/video/VideoPlayer';
import { GuardianPointReview, TicPoint } from '../../types/cdss';

type CandidateStatus = GuardianPointReview['status'];

const GuardianCandidatesPage: React.FC = () => {
  const { caseId } = useParams();
  const navigate = useNavigate();
  const { caseData, saveCase } = useGuardianInterviewCase(caseId);
  const prediction = caseData?.guardianSubmission?.aiPredictionOriginal;
  const existingPointReviews = caseData?.guardianSubmission?.guardianReview?.pointReviews;

  const [mode, setMode] = useState<'A' | 'B'>('A');
  const [savedPoint, setSavedPoint] = useState<string>();
  const [decisions, setDecisions] = useState<Record<string, { status: CandidateStatus; note: string }>>(
    () =>
      Object.fromEntries(
        (prediction?.ticPoints || []).map((p) => {
          const existing = existingPointReviews?.find((r) => r.pointId === p.id);
          return [p.id, { status: existing?.status || ('확정' as CandidateStatus), note: caseData?.guardianSubmission?.memoDrafts?.[p.id] ?? existing?.note ?? '' }];
        })
      )
  );

  // 보호자 인터뷰의 틱 포인트 타임라인에서 현재 선택된 후보. 기본값은 첫 번째 후보(0:15).
  const [activePointId, setActivePointId] = useState<string | undefined>(prediction?.ticPoints[0]?.id);

  if (!caseData || !caseData.guardianSubmission || !prediction) {
    return <div className="p-10 text-center text-gray-500">제출된 보호자 정보를 찾을 수 없습니다.</div>;
  }

  const activePoint: TicPoint | undefined =
    prediction.ticPoints.find((p) => p.id === activePointId) || prediction.ticPoints[0];

  const setStatus = (id: string, status: CandidateStatus) =>
    setDecisions((prev) => ({ ...prev, [id]: { ...prev[id], status } }));
  const setNote = (id: string, note: string) =>
    setDecisions((prev) => ({ ...prev, [id]: { ...prev[id], note } }));

  const saveMemo = (id: string) => {
    const submission = caseData.guardianSubmission!;
    saveCase({
      guardianSubmission: {
        ...submission,
        memoDrafts: { ...submission.memoDrafts, [id]: decisions[id]?.note ?? '' },
      },
    });
    setSavedPoint(id);
  };

  const handleNext = () => {
    const pointReviews: GuardianPointReview[] = prediction.ticPoints.map((p) => ({
      pointId: p.id,
      status: decisions[p.id]?.status || '확정',
      note: decisions[p.id]?.note || '',
    }));

    const confirmedTicPoints = prediction.ticPoints
      .filter((p) => decisions[p.id]?.status !== '해당없음')
      .map((p) => {
        const d = decisions[p.id];
        if (d?.status === '수정' && d.note) {
          return { ...p, evidence: [...p.evidence, `보호자 의견: ${d.note}`] };
        }
        return p;
      });

    saveCase({
      guardianSubmission: {
        ...caseData.guardianSubmission!,
        memoDrafts: undefined,
        guardianReview: {
          confirmedTicPoints,
          pointReviews,
          overallComment: caseData.guardianSubmission!.guardianReview?.overallComment || '',
          agreement: caseData.guardianSubmission!.guardianReview?.agreement || '동의',
          reviewedAt: new Date().toLocaleString('ko-KR'),
        },
      },
    });
    navigate(`/guardian-interview/cases/${caseId}/agreement`);
  };

  const d = activePoint ? decisions[activePoint.id] : undefined;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <GuardianStepHeader
        step={3}
        total={5}
        title="AI 분석 결과 및 틱 후보별 검토"
        description="아래 타임라인에서 틱 후보 지점을 선택해 해당 시점의 AI 분석 결과를 확인하고, 실제 증상과 맞는지 확정하거나 수정해주세요."
      />

      <div className="bg-white border border-gray-300 rounded-2xl p-5 space-y-4">
        {/* 1. 영상 플레이어: 전체 틱 후보를 타임라인에 표시, 퀵 네비게이션 버튼으로 후보 선택 */}
        <VideoPlayer
          clipReview
          ticPoints={prediction.ticPoints}
          duration={caseData.currentVideo.duration}
          showAI={mode === 'B'}
          pointActions={
            <div role="group" aria-label="정보 표시 방식" className="ml-auto flex shrink-0 gap-2 pb-1">
              {(['A', 'B'] as const).map(option => (
                <button key={option} type="button" aria-pressed={mode === option} onClick={() => setMode(option)}
                  className="h-[42px] px-3 rounded-lg border border-gray-300 bg-white text-sm font-bold text-gray-600 hover:border-gray-500 aria-pressed:border-gray-900 aria-pressed:bg-gray-900 aria-pressed:text-white">
                  {option === 'A' ? '기본 정보' : '상세 정보'}
                </button>
              ))}
            </div>
          }
          youtubeId={caseData.currentVideo.youtubeId}
          initialFocusSeconds={prediction.ticPoints[0]?.seconds}
          onActivePointChange={(point) => {
            if (point) setActivePointId(point.id);
          }}
        />

        {activePoint && (
          <>
            {mode === 'A' ? (
              <div className="space-y-1 rounded-xl border border-blue-300 bg-blue-50 p-3 text-sm">
                <h3 className="font-bold text-blue-700">영상 검토</h3>
                <p>이 영상에서 확인된 이벤트는 의료진의 검토를 위해 표시되었습니다.</p>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-4 p-3 bg-blue-50 border border-blue-300 rounded-xl text-xs">
                  <div>
                    <span className="text-blue-700 font-bold block mb-1">AI 예측 분류</span>
                    <span className="text-sm font-extrabold text-gray-900">{prediction.classification}</span>
                  </div>
                  <div>
                    <span className="text-blue-700 font-bold block mb-1">안면 탐지 정확도</span>
                    <span className="text-sm font-extrabold text-gray-900">
                      {activePoint.detectionBox?.label || '측정값 없음'}
                    </span>
                  </div>
                </div>
                <div className="text-xs">
                  <span className="text-blue-700 font-bold block mb-1.5">AI 주요 탐지 증거 (구간 {String(prediction.ticPoints.indexOf(activePoint) + 1).padStart(2, '0')})</span>
                  <ul className="space-y-1 pl-2">
                    {activePoint.evidence.map((ev, i) => (
                      <li key={i} className="flex items-center text-gray-900">
                        <span className="w-1.5 h-1.5 rounded-full bg-gray-900 mr-2" />
                        {ev}
                      </li>
                    ))}
                  </ul>
                </div>
              </>
            )}

            {/* 3. 선택된 후보의 보호자 검토 영역 */}
            <div className="pt-3 border-t border-gray-300 space-y-3">
              <div className="text-xs font-bold text-gray-900">보호자 검토 — 구간 {String(prediction.ticPoints.indexOf(activePoint) + 1).padStart(2, '0')}</div>
              <div className="grid grid-cols-3 gap-2">
                {(['확정', '수정', '해당없음'] as CandidateStatus[]).map((status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setStatus(activePoint.id, status)}
                    aria-pressed={d?.status === status}
                    className={`py-2 px-3 rounded-lg border text-xs font-bold ${
                      d?.status === status
                        ? 'bg-gray-900 border-gray-900 text-white'
                        : 'bg-white border-gray-300 text-gray-500 hover:bg-gray-50'
                    }`}
                  >
                    {status}
                  </button>
                ))}
              </div>
              <textarea
                className="w-full border border-gray-300 rounded-lg p-2.5 text-sm outline-none focus:border-gray-900 h-16"
                placeholder="이 후보에 대한 검토 메모를 입력해주세요. (예: 실제와 다른 점, 추가로 전달할 내용 등)"
                value={d?.note || ''}
                onChange={(e) => {
                  setSavedPoint(undefined);
                  setNote(activePoint.id, e.target.value);
                }}
              />
              <div className="flex items-center justify-end gap-3">
                <span role="status" className="text-xs text-gray-700">
                  {savedPoint === activePoint.id && 'Memo saved'}
                </span>
                <button type="button" onClick={() => saveMemo(activePoint.id)}
                  className="rounded-lg bg-gray-900 px-4 py-2 text-xs font-bold text-white hover:bg-black">
                  저장
                </button>
              </div>
            </div>
          </>
        )}
      </div>


      <button
        onClick={handleNext}
        className="w-full py-3 bg-gray-900 text-white font-bold text-xs rounded-xl hover:bg-black"
      >
        다음: 전체 동의 여부 및 의견
      </button>
    </div>
  );
};

export default GuardianCandidatesPage;

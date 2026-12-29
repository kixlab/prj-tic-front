import GuardianStepActions from '../../components/guardian/GuardianStepActions';
import { formatSegmentNumber } from '../../utils/formatSegmentNumber';
import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useGuardianInterviewCase } from './useGuardianInterviewCase';
import GuardianStepHeader from '../../components/guardian/GuardianStepHeader';
import VideoPlayer from '../../components/video/VideoPlayer';
import { GuardianPointReview, TicPoint } from '../../types/cdss';

const demoAnswers: Omit<GuardianPointReview, 'pointId'>[] = [
  { accurate: true, additional: true, note: '머리를 움직이는 부분이 틱입니다. 그 외의 행동은 아닙니다.' },
  { accurate: true, additional: false, note: '' },
  { accurate: false, note: '해당 부분은 일상에서도 장난칠때 하는 행동입니다.' },
];

function Question({ title, value, change }: { title: string; value?: boolean; change: (answer: boolean) => void }) {
  return <div role="group" aria-label={title} className="flex items-center justify-between gap-3">
    <span className="min-w-0 break-keep text-sm font-bold">{title}</span>
    <div className="grid w-32 shrink-0 grid-cols-2 gap-2 sm:w-44">
      {[true, false].map(answer => <button key={String(answer)} type="button"
        className="rounded-lg border border-gray-300 py-2 text-xs font-bold aria-pressed:bg-gray-900 aria-pressed:text-white"
        aria-pressed={value === answer} onClick={() => change(answer)}>
        {answer ? '예' : '아니요'}
      </button>)}
    </div>
  </div>;
}

const GuardianCandidatesPage: React.FC = () => {
  const { caseId } = useParams();
  const navigate = useNavigate();
  const { caseData, saveCase } = useGuardianInterviewCase(caseId);
  const prediction = caseData?.guardianSubmission?.aiPredictionOriginal;
  const existingPointReviews = caseData?.guardianSubmission?.guardianReview?.pointReviews;

  const playerSection = React.useRef<HTMLDivElement>(null);
  const advanceTimer = React.useRef<number | undefined>(undefined);
  const cancelAdvance = React.useCallback(() => window.clearTimeout(advanceTimer.current), []);
  React.useEffect(() => cancelAdvance, [caseId, cancelAdvance]);
  const playPoint = React.useRef<(seconds: number) => void>(() => {});
  const [mode, setMode] = useState<'A' | 'B'>('A');
  const [editing, setEditing] = useState<Record<string, boolean>>({});
  const [decisions, setDecisions] = useState<Record<string, GuardianPointReview>>(() =>
    Object.fromEntries((prediction?.ticPoints ?? []).map(({ id }, index) => {
      const old = existingPointReviews?.find(r => r.pointId === id);
      const draft = caseData?.guardianSubmission?.memoDrafts?.[id];
      const example = id.startsWith('demo-tp-') && !old && draft === undefined ? demoAnswers[index] : undefined;
      return [id, { ...example, ...old, pointId: id, note: draft ?? old?.note ?? example?.note ?? '' }];
    }))
  );

  // 보호자 인터뷰의 틱 포인트 타임라인에서 현재 선택된 후보. 기본값은 첫 번째 후보(0:15).
  const [activePointId, setActivePointId] = useState<string | undefined>(prediction?.ticPoints[0]?.id);

  if (!caseData || !caseData.guardianSubmission || !prediction) {
    return <div className="p-10 text-center text-gray-500">제출된 보호자 정보를 찾을 수 없습니다.</div>;
  }

  const activePoint: TicPoint | undefined =
    prediction.ticPoints.find((p) => p.id === activePointId) || prediction.ticPoints[0];

  const submission = caseData.guardianSubmission;
  const d = activePoint && decisions[activePoint.id];

  function change(update: Partial<GuardianPointReview>) {
    setDecisions(prev => ({ ...prev, [d.pointId]: { ...d, ...update } }));
    setEditing(prev => ({ ...prev, [d.pointId]: true }));
  }

  function persist(id?: string, answer?: GuardianPointReview) {
    const pointReviews = prediction!.ticPoints.map(p => {
      const previous = existingPointReviews?.find(r => r.pointId === p.id);
      return id && id !== p.id ? previous : answer ?? decisions[p.id];
    }).filter((r): r is GuardianPointReview => !!r);
    const confirmedTicPoints = prediction!.ticPoints.filter(p => {
      const r = pointReviews.find(item => item.pointId === p.id);
      return r?.accurate ?? (r?.status === '확정' || r?.status === '수정');
    });
    const memoDrafts = { ...submission!.memoDrafts };
    if (id) delete memoDrafts[id];
    saveCase({ guardianSubmission: {
      ...submission!,
      memoDrafts: id ? memoDrafts : undefined,
      guardianReview: {
        overallComment: '',
        ...submission!.guardianReview,
        confirmedTicPoints, pointReviews,
        reviewedAt: new Date().toLocaleString('ko-KR'),
      },
    } });
  }

  const handleNext = () => {
    persist();
    navigate(`/guardian-interview/cases/${caseId}/agreement`);
  };

  const isMemoSaved = (id: string) => {
    const review = decisions[id];
    if (review?.accurate && review.additional === false) return true;
    const stored = submission.memoDrafts?.[id] ?? existingPointReviews?.find(r => r.pointId === id)?.note;
    return !!stored?.trim() && !editing[id];
  };
  const completeReview = (answer: GuardianPointReview) => {
    cancelAdvance();
    persist(answer.pointId, answer);
    setDecisions(prev => ({ ...prev, [answer.pointId]: answer }));
    setEditing(prev => ({ ...prev, [answer.pointId]: false }));

    const points = prediction.ticPoints;
    const index = points.findIndex(p => p.id === answer.pointId);
    const next = [...points.slice(index + 1), ...points.slice(0, index)].find(p => !isMemoSaved(p.id));
    if (next) {
      advanceTimer.current = window.setTimeout(() => playPoint.current(next.seconds), 500);
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
      playerSection.current?.scrollIntoView({ block: 'start' });
    }
  };
  const saved = !!d && isMemoSaved(d.pointId);

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <GuardianStepHeader
        step={3}
        total={5}
        title="AI 분석 결과 및 틱 후보별 검토"
      />

      <div onClickCapture={cancelAdvance} onKeyDownCapture={cancelAdvance} className="bg-white border border-gray-300 rounded-2xl p-5 space-y-4">
        {/* 1. 영상 플레이어: 전체 틱 후보를 타임라인에 표시, 퀵 네비게이션 버튼으로 후보 선택 */}
        <div ref={playerSection} className="scroll-mt-16">
          <VideoPlayer
            controlsRef={playPoint}
            clipReview
            isMemoSaved={isMemoSaved}
            reviewAccuracy={id => decisions[id]?.accurate}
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
        </div>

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
                  <span className="text-blue-700 font-bold block mb-1.5">AI 주요 탐지 증거 (구간 {formatSegmentNumber(prediction.ticPoints.indexOf(activePoint), prediction.ticPoints.length)})</span>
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
              <div className="text-xs font-bold text-gray-900">보호자 검토 — 구간 {formatSegmentNumber(prediction.ticPoints.indexOf(activePoint), prediction.ticPoints.length)}</div>
              <Question title="AI가 분석한 증상이 정확한가요?" value={d.accurate}
                change={accurate => {
                  if (accurate === d.accurate) return;
                  if (d.accurate !== undefined && d.note && !window.confirm('답변을 변경하면 이 구간의 메모가 지워집니다. 변경하시겠습니까?')) return;
                  change({ accurate, additional: undefined, status: undefined, note: d.accurate === undefined ? d.note : '' });
                }} />
              {d.accurate && <Question title="추가로 전달할 정보가 있나요?" value={d.additional}
                change={additional => {
                  if (additional === d.additional) return;
                  if (!additional && d.note && !window.confirm('이 구간의 메모를 지우시겠습니까?')) return;
                  const update = { additional, note: additional ? d.note : '' };
                  if (additional) change(update);
                  else completeReview({ ...d, ...update });
                }} />}
              {(d.accurate === false || d.additional || d.note) && <>
                <label className="block text-xs font-bold">
                  {d.accurate === false ? 'AI 분석이 정확하지 않은 이유를 알려주세요.' : '추가 정보'}
                  <textarea readOnly={saved} value={d.note} onChange={e => change({ note: e.target.value })}
                    className="mt-2 w-full border border-gray-300 rounded-lg p-2.5 text-sm font-normal h-24 read-only:bg-gray-50"
                    placeholder={d.accurate === false ? '해당 구간은 틱이 아닙니다.\nAI가 감지한 구간이 정확하지 않습니다.\n증상 설명이 실제와 다릅니다.' : '추가로 전달할 내용을 입력해주세요.'} />
                </label>
                <div className="flex items-center justify-end gap-3 text-xs">
                  <span role="status" className={saved ? 'text-green-700' : 'text-gray-500'}>
                    {saved ? '저장 완료' : '저장 전'}
                  </span>
                  <button type="button" disabled={!d.note.trim()}
                    onClick={() => {
                      if (saved) setEditing(prev => ({ ...prev, [d.pointId]: true }));
                      else completeReview(d);
                    }}
                    className="rounded-lg bg-gray-900 px-4 py-2 text-xs font-bold text-white disabled:opacity-40">
                    {saved ? '수정' : '저장'}
                  </button>
                </div>
              </>}
            </div>
          </>
        )}
      </div>


      <GuardianStepActions previous={`/guardian-interview/cases/${caseId}/upload`}>
        <button
          onClick={handleNext}
          className="w-full py-3 bg-gray-900 text-white font-bold text-xs rounded-xl hover:bg-black"
        >
          다음: 검토 결과 확인
        </button>
      </GuardianStepActions>
    </div>
  );
};

export default GuardianCandidatesPage;

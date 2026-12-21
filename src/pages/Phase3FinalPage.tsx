import { caseProgress } from '../data/caseProgress';
import { reviewPatient, readReview, target, type Decision } from '../data/clinicianDemo';
import { Scene } from './ClinicianDemo';
import React, { useState } from 'react';
import { Navigate, useParams, useNavigate } from 'react-router-dom';
import { normalizeSecondary, useCaseContext } from '../context/CaseContext';
import CaseHeader from '../components/layout/CaseHeader';
import VideoPlayer from '../components/video/VideoPlayer';
import { PrimaryTicClassification, SecondaryTicClassification, ConfidenceLevel } from '../types/cdss';
import { CheckCircle2, ArrowLeft, RefreshCw, Video } from 'lucide-react';

const Phase3FinalPage: React.FC = () => {
  const { caseId } = useParams();
  const dialog = React.useRef<HTMLDialogElement>(null);
  const navigate = useNavigate();
  const { getCase, updateCase } = useCaseContext();
  const caseData = getCase(caseId || '');

  const seek = React.useRef<(seconds: number) => void>(() => {});
  const patient = caseData && reviewPatient(caseData);
  const review = patient
    ? readReview(patient, caseData?.finalDecision?.eventReview)
    : undefined;
  const events = review && patient ? [
    ...patient.events.map(({ id, seconds, timeStr, symptom }) => ({
      id, seconds, timeStr, label: timeStr + ' · ' + symptom, evidence: [],
    })),
    ...review.added,
  ].sort((a, b) => a.seconds - b.seconds) : [];
  const group = (decision?: Decision) =>
    events.filter(event => review?.decisions[event.id] === decision);
  const tic = group('Tic');
  const uncertain = group('Uncertain');
  const excluded = group('Not Tic');
  const pending = group();
  const visible = events.filter(({ id }) =>
    review?.decisions[id] === 'Tic' || review?.decisions[id] === 'Uncertain');
  const eventList = (items: typeof events) => (
    <ul className="mt-2 divide-y divide-gray-100">
      {items.map(event => (
        <li key={event.id}>
          <button type="button" className="py-2 text-left text-xs font-bold text-blue-800 underline break-words"
            onClick={() => seek.current(event.seconds)}>
            {event.label}
          </button>
        </li>
      ))}
    </ul>
  );

  // 초기값 설정 (최종 판단 기록이 있으면 불러오고, 없으면 초기 판단 또는 AI 예측을 참고)
  const [form, setForm] = useState({
    primaryClassification: (caseData?.finalDecision?.primaryClassification || caseData?.initialAssessment?.primaryClassification || '틱') as PrimaryTicClassification,
    secondaryClassification: (normalizeSecondary(caseData?.finalDecision?.secondaryClassification)?.[0] || normalizeSecondary(caseData?.initialAssessment?.secondaryClassification)?.[0] || '행동 틱') as SecondaryTicClassification,
    confidence: (caseData?.finalDecision?.confidence || caseData?.initialAssessment?.confidence || '중간') as ConfidenceLevel,
    evidence: caseData?.finalDecision?.evidence || caseData?.initialAssessment?.evidence || '',
    notes: caseData?.finalDecision?.notes || caseData?.initialAssessment?.notes || '',
  });

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const isTic = form.primaryClassification === '틱';
    const secondary = isTic ? [form.secondaryClassification] : undefined;
    const legacyClassification = isTic ? form.secondaryClassification : '해당 없음';

    updateCase(caseId!, {
      status: 'completed',
      currentPhase: 3,
      finalDecision: {
        eventReview: review,
        primaryClassification: form.primaryClassification,
        secondaryClassification: secondary,
        classification: legacyClassification as any,
        confidence: form.confidence,
        evidence: form.evidence,
        notes: form.notes,
        savedAt: new Date().toLocaleString('ko-KR')
      }
    });
    alert('최종 판단 기록이 성공적으로 저장되었습니다.');
    navigate(`/cases/${caseId}`);
  };

  if (!caseData) return <div className="p-10 text-center">Case를 찾을 수 없습니다.</div>;
  const { phase } = caseProgress(caseData);
  if (phase < 3) return <Navigate replace to={`/cases/${caseData.id}/phase${phase}`} />;

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <CaseHeader phase={3} />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left: Video & Summary Audit trail */}
        <div className="space-y-6">
          <div className="bg-white p-5 rounded-2xl border border-gray-300 ">
            <h3 className="text-sm font-bold text-gray-900 mb-3">최종 확정 영상 검토</h3>
            <VideoPlayer
              ticPoints={review ? visible : caseData.currentVideo.ticPoints}
              controlsRef={review ? seek : undefined}
              placeholder={caseId === target ? seconds => <Scene time={seconds} /> : undefined}
              reviewMarkers={review ? Object.fromEntries(visible.map(({ id }) => [
                id, review.decisions[id] === 'Tic' ? 'bg-green-500 scale-150' : 'bg-yellow-400 scale-150',
              ])) : undefined}
              duration={caseData.currentVideo.duration}
              showAI={true}
              youtubeId={caseData.currentVideo.youtubeId}
            />
          </div>

          {review && (
            <section className="rounded-2xl border border-gray-300 bg-white p-5 text-xs">
              <h3 className="text-sm font-bold text-green-800">
                <span className="text-green-500">●</span> 임상의가 틱으로 판단한 이벤트 ({tic.length})
              </h3>
              {tic.length ? eventList(tic) : <p className="py-3 text-gray-500">틱으로 판단한 이벤트가 없습니다.</p>}
              {([
                ['불확실', uncertain, 'text-yellow-700'],
                ['틱 아님', excluded, 'text-gray-600'],
                ['미판단', pending, 'text-gray-600'],
              ] as const).map(([label, items, color]) => items.length > 0 && (
                <details key={label} className="border-t pt-3 mt-3">
                  <summary className={`cursor-pointer font-bold ${color}`}>
                    {label === '불확실' && <span className="text-yellow-400">● </span>}
                    {label} ({items.length})
                  </summary>
                  {eventList(items)}
                </details>
              ))}
            </section>
          )}

          {/* 이전 기록 요약 박스 */}
          <details open={!review} className="bg-white p-6 rounded-2xl border border-gray-300 space-y-4">
            <summary className="cursor-pointer text-sm font-bold text-gray-900">검토 이력 요약</summary>
            <div className="grid grid-cols-2 gap-4 text-xs">
              <div className="p-3 bg-green-50 rounded-xl border border-green-300">
                <span className="text-green-700 font-bold block mb-1">임상의 초기 판단</span>
                <span className="font-bold text-gray-900">
                  {caseData.initialAssessment ? `${caseData.initialAssessment.primaryClassification} (${caseData.initialAssessment.confidence})` : '미작성'}
                </span>
              </div>
              <div className="p-3 bg-blue-50 rounded-xl border border-blue-300">
                <span className="text-blue-700 font-bold block mb-1">AI 분석 예측</span>
                <span className="font-bold text-gray-900">
                  {caseData.aiPrediction.classification} ({caseData.aiPrediction.confidencePercent}%)
                </span>
              </div>
            </div>
          </details>
        </div>

        {/* Right: Final Decision Form */}
        <form
          onSubmit={handleSave}
          className="bg-green-50 p-6 rounded-2xl border-2 border-green-300 flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-lg font-bold text-green-800">3단계: 최종 판단 및 기록 확정</h2>
              <span className="text-[10px] font-bold bg-gray-900 text-white px-3 py-1 rounded-full">
                최종 단계
              </span>
            </div>
            <p className="text-xs text-gray-500 mb-6">
              초기 판단, AI 분석 결과, 검토 작업을 종합하여 최종 진단명을 확정하고 저장합니다.
            </p>

            {review && (
              <section className="mb-5 rounded-xl border border-green-200 bg-white p-4 text-xs">
                <h3 className="mb-2 font-bold">2단계 검토 결과</h3>
                <div className="flex flex-wrap gap-3 font-semibold">
                  <span className="text-green-800">틱 {tic.length}건</span>
                  <span className="text-yellow-800">불확실 {uncertain.length}건</span>
                  <span>틱 아님 {excluded.length}건</span>
                  <span>미판단 {pending.length}건</span>
                </div>
                {pending.length > 0 && (
                  <button type="button" className="mt-3 text-blue-800 underline"
                    onClick={() => navigate(`/cases/${caseId}/phase2`)}>
                    2단계에서 미판단 이벤트 검토하기
                  </button>
                )}
              </section>
            )}
            <div className="space-y-6">
              {/* 1차 최종 분류 */}
              <div>
                <label className="block text-xs font-bold text-gray-900 mb-2">
                  최종 1차 분류 (틱 여부)*
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(['틱', '틱 아님', '부정확 / 판단 보류'] as PrimaryTicClassification[]).map((option) => (
                    <button
                      key={option}
                      type="button"
                      onClick={() => setForm({ ...form, primaryClassification: option })}
                      className={`py-2.5 px-3 rounded-xl border text-xs font-bold ${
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

              {/* 2차 최종 분류 */}
              {form.primaryClassification === '틱' && (
                <div className="p-4 bg-gray-50 rounded-xl border border-gray-300">
                  <label className="block text-xs font-bold text-gray-700 mb-2">
                    최종 2차 분류 (틱 세부 유형)*
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {(['행동 틱', '음성 틱', '복합 틱'] as SecondaryTicClassification[]).map((type) => (
                      <button
                        key={type}
                        type="button"
                        onClick={() => setForm({ ...form, secondaryClassification: type })}
                        className={`py-2 px-3 rounded-lg border text-xs font-bold ${
                          form.secondaryClassification === type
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

              {/* 최종 확신 정도 */}
              <div>
                <label className="block text-xs font-bold text-gray-900 mb-2">최종 진단 확신 정도</label>
                <div className="flex space-x-6">
                  {(['높음', '중간', '낮음'] as ConfidenceLevel[]).map((level) => (
                    <label key={level} className="flex items-center space-x-2 text-xs font-medium text-gray-900 cursor-pointer">
                      <input
                        type="radio"
                        name="final_confidence"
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

              {/* 최종 증거 입력 */}
              <div>
                <label className="block text-xs font-bold text-gray-900 mb-2">최종 진단 근거</label>
                <textarea
                  className="w-full p-3 border border-gray-300 rounded-xl text-xs focus:outline-none focus:border-gray-900 h-20"
                  value={form.evidence}
                  onChange={(e) => setForm({ ...form, evidence: e.target.value })}
                />
              </div>

              {/* 최종 소견 메모 */}
              <div>
                <label className="block text-xs font-bold text-gray-900 mb-2">최종 임상 소견 메모</label>
                <textarea
                  className="w-full p-3 border border-gray-300 rounded-xl text-xs focus:outline-none focus:border-gray-900 h-20"
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                />
              </div>
            </div>
          </div>

          <div className="mt-8 space-y-3">
            <div id="decision-actions" className="grid grid-cols-2 gap-3">
              <button type="button" disabled={!caseData.initialAssessment}
                onClick={() => dialog.current?.showModal()}
                className="flex items-center justify-center gap-2 rounded-xl border border-gray-300 bg-white py-3.5 text-xs font-bold hover:bg-gray-50 disabled:opacity-50">
                <RefreshCw size={16} /> 초기 판단으로 복원
              </button>
              <button type="submit" className="flex items-center justify-center gap-2 rounded-xl bg-gray-900 py-3.5 text-xs font-bold text-white hover:bg-black">
                <CheckCircle2 size={16} /> 최종 판단 저장
              </button>
            </div>
            <dialog ref={dialog} aria-labelledby="restore-title" className="m-auto w-[90%] max-w-sm rounded-2xl p-6 backdrop:bg-black/50">
              <h3 id="restore-title" className="font-bold">초기 판단으로 복원하시겠습니까?</h3>
              <p className="my-4 text-sm leading-relaxed text-gray-600">현재 작성 중인 내용이 1단계에서 기록한 초기 판단으로 변경됩니다.</p>
              <div className="flex justify-end gap-2 text-sm font-bold">
                <button type="button" onClick={() => dialog.current?.close()} className="rounded-lg border px-5 py-2">취소</button>
                <button type="button" className="rounded-lg bg-gray-900 px-5 py-2 text-white"
                  onClick={() => {
                    const initial = caseData.initialAssessment;
                    if (!initial) return;
                    setForm({
                      primaryClassification: initial.primaryClassification || '틱',
                      secondaryClassification: normalizeSecondary(initial.secondaryClassification)?.[0] || '행동 틱',
                      confidence: initial.confidence || '중간',
                      evidence: initial.evidence || '',
                      notes: initial.notes || '',
                    });
                    dialog.current?.close();
                  }}>복원하기</button>
              </div>
            </dialog>

            {/* 단계 이동 제어 버튼들 */}
            <div className="grid grid-cols-4 gap-2 pt-2 border-t border-gray-300">
              <button
                type="button"
                onClick={() => navigate(`/cases/${caseId}/phase1`)}
                className="py-2 text-[10px] font-bold text-gray-500 bg-gray-100 hover:bg-gray-200 rounded-lg"
              >
                1단계로 이동
              </button>
              <button
                type="button"
                onClick={() => navigate(`/cases/${caseId}/phase2`)}
                className="py-2 text-[10px] font-bold text-gray-500 bg-gray-100 hover:bg-gray-200 rounded-lg"
              >
                2단계로 이동
              </button>
              <button
                type="button"
                onClick={() => navigate(`/cases/${caseId}/compare`)}
                className="py-2 text-[10px] font-bold text-gray-700 bg-gray-100 hover:bg-gray-300 rounded-lg flex items-center justify-center space-x-1"
              >
                <Video size={10} />
                <span>이전 영상 비교</span>
              </button>
              <button
                type="button"
                onClick={() => navigate(`/cases/${caseId}`)}
                className="py-2 text-[10px] font-bold text-white bg-gray-900 hover:bg-black rounded-lg"
              >
                환자 대시보드
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

export default Phase3FinalPage;

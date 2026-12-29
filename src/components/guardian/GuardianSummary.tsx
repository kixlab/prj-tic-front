import { formatSegmentNumber } from '../../utils/formatSegmentNumber';
import { GuardianSubmission } from '../../types/cdss';
import { answerLabels, legacyQuestions, questions } from './InterviewPrompts';

export function IntakeSummary({ submission }: { submission: GuardianSubmission }) {
  const info = submission.symptomInfo;
  const fields = [
    ['아동 이름', info.childName],
    ['발병 연령', info.onsetAge],
    ['증상 지속 기간', info.durationDescription],
    ['의심되는 틱 종류', info.suspectedTicType],
    ['전조 증상', info.hasPreSymptom == null ? '' : info.hasPreSymptom ? ['있음', info.preSymptomDetails?.trim()].filter(Boolean).join(' - ') : '없음'],
    ['다른 진료과 소견', info.otherDepartmentOpinion],
  ];
  return (
    <section className="rounded-2xl border border-gray-200 bg-white p-5 sm:p-6">
      <h2 className="mb-4 text-lg font-bold">아동 증상 정보</h2>
      <dl className="grid gap-4 border-t pt-4 sm:grid-cols-2">
        {fields.map(([label, value]) => <div key={label} className="min-w-0">
          <dt className="text-sm text-gray-600">{label}</dt>
          <dd className="mt-1 whitespace-pre-wrap break-words font-semibold">{value || '미입력'}</dd>
        </div>)}
      </dl>
    </section>
  );
}

export function RecordingSummary({ submission }: { submission: GuardianSubmission }) {
  const answers = submission.recordingAnswersV2 ?? submission.recordingAnswers;
  const prompts = submission.recordingAnswersV2 ? questions : legacyQuestions;
  return <div className="divide-y border-t text-sm break-words">
    {submission.uploadedFileName && <p className="py-3 text-gray-600">영상 파일: {submission.uploadedFileName}</p>}
    {answers && prompts.map((question, i) =>
      <div key={question} className="flex flex-col items-start gap-2 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
        <span className="min-w-0 leading-6 sm:break-keep">{question}</span>
        <strong className={`shrink-0 min-w-16 rounded-lg px-3 py-1 text-center ${
          answers[i] === 'Yes' ? 'bg-blue-50 text-blue-800' : answers[i] === 'No' ? 'bg-amber-50 text-amber-900' : 'bg-gray-100 text-gray-700'
        }`}>{answerLabels[answers[i]] || '미응답'}</strong>
      </div>)}
  </div>;
}

export function ReviewSummary({ submission }: { submission: GuardianSubmission }) {
  const review = submission.guardianReview;
  return <div className="space-y-2">
    {submission.aiPredictionOriginal.ticPoints.map((point, i) => {
      const r = review?.pointReviews?.find(item => item.pointId === point.id);
      const legacy = review?.confirmedTicPoints.find(item => item.id === point.id);
      const note = submission.memoDrafts?.[point.id] ?? r?.note;
      return <div key={point.id} className="rounded-xl border border-gray-200 bg-white p-5 text-sm break-words">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-bold">구간 {formatSegmentNumber(i, submission.aiPredictionOriginal.ticPoints.length)}
            <span className="ml-3 text-sm font-normal tabular-nums text-gray-500">{point.timeStr}</span>
          </h3>
          <span className={`rounded-lg px-3 py-1 font-bold ${r?.accurate == null ? 'bg-gray-100 text-gray-700' :
            r.accurate ? 'bg-blue-50 text-blue-800' : 'bg-red-50 text-red-800'}`}>
            AI 분석 · {r?.accurate == null ? r?.status ?? (legacy ? '확정' : '미응답') : r.accurate ? '정확함' : '정확하지 않음'}
          </span>
        </div>
        <p className="mt-3 leading-6 text-gray-700"><strong className="mr-3 text-gray-900">{submission.aiPredictionOriginal.classification}</strong>
          {(legacy ?? point).evidence.join(' · ')}
        </p>
        {r?.accurate && <p className="mt-2 text-gray-600">추가 정보: {r.additional == null ? '미응답' : r.additional ? '있음' : '없음'}</p>}
        {note && <div className="mt-3 rounded-lg bg-gray-50 p-4">
          <strong>{r?.accurate === false ? '부정확한 이유' : '보호자 메모'}</strong>
          <p className="mt-1 whitespace-pre-wrap leading-6">{note}</p>
        </div>}
      </div>;
    })}
  </div>;
}

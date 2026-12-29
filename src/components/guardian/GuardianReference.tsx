import { formatSegmentNumber } from '../../utils/formatSegmentNumber';
import { useRef, useState } from 'react';
import { ChevronDown, Play } from 'lucide-react';
import type { GuardianSubmission, TicCase } from '../../types/cdss';
import VideoPlayer from '../video/VideoPlayer';

export default function GuardianReference({ submission, video }: {
  submission: GuardianSubmission;
  video: TicCase['currentVideo'];
}) {
  const [visible, setVisible] = useState(false);
  const seek = useRef<(seconds: number) => void>(() => {});
  const { symptomInfo: info, guardianReview: review } = submission;
  const points = review?.confirmedTicPoints ?? [];
  const markers = visible ? points.map(point => ({
    ...point, label: '보호자 확인 ' + point.timeStr,
  })) : [];
  const fields = [
    ['발병 연령', info.onsetAge],
    ['증상 지속 기간', info.durationDescription],
    ['전조 증상', info.hasPreSymptom == null ? '' : info.hasPreSymptom ? '있음' : '없음'],
  ];
  const details = [
    ['전조 증상 설명', info.hasPreSymptom && info.preSymptomDetails],
    ['보호자가 의심하는 틱 종류', info.suspectedTicType],
    ['다른 진료과 소견', info.otherDepartmentOpinion],
    ['보호자 종합 의견', review?.overallComment],
  ].filter(([, value]) => value);

  return <>
    <VideoPlayer controlsRef={seek} duration={video.duration} youtubeId={video.youtubeId}
      ticPoints={markers} showAI={false}
      reviewMarkers={Object.fromEntries(markers.map(p => [p.id, 'bg-violet-500 scale-150']))} />
    <section className="space-y-2 text-xs">
      {points.length ? (
        <label className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg bg-violet-50 px-3 font-bold text-violet-900">
          <input type="checkbox" className="h-4 w-4 accent-violet-700"
            checked={visible} onChange={e => setVisible(e.target.checked)} />
          보호자 확인 구간 보기 ({points.length}건)
        </label>
      ) : <p className="text-gray-500">보호자가 확인한 구간이 없습니다.</p>}
      {visible && points.map((point, i) => {
        const note = review?.pointReviews?.find(r => r.pointId === point.id)?.note;
        return <button key={point.id} type="button" onClick={() => seek.current(point.seconds)}
          className="flex min-h-11 w-full items-center gap-3 rounded-lg border border-violet-200 p-3 text-left hover:bg-violet-50">
          <Play size={15} className="shrink-0 text-violet-700" />
          <span className="shrink-0 font-bold tabular-nums text-violet-800">{point.timeStr}</span>
          <span className="whitespace-pre-wrap break-words">{note || '구간 ' + formatSegmentNumber(i, points.length)}</span>
        </button>;
      })}
    </section>
    <section className="space-y-3 border-t pt-4 text-xs">
      <h3 className="text-sm font-bold">보호자 제공 정보</h3>
      <dl className="grid grid-cols-3 gap-2 rounded-lg bg-gray-50 p-3">
        {fields.map(([label, value]) => <div key={label}>
          <dt className="text-gray-600">{label}</dt>
          <dd className="mt-1 font-semibold">{value || '미입력'}</dd>
        </div>)}
      </dl>
      {!!details.length && <details open className="group overflow-hidden rounded-lg border border-violet-200">
        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between bg-violet-50 px-3 text-sm font-bold text-violet-900 hover:bg-violet-100 focus-visible:outline-violet-600 focus-visible:-outline-offset-2 [&::-webkit-details-marker]:hidden">
          상세 소견
          <ChevronDown aria-hidden="true" size={18} className="text-violet-700 group-open:rotate-180" />
        </summary>
        <dl className="space-y-3 p-3 leading-5">
          {details.map(([label, value]) => <div key={String(label)}>
            <dt className="font-semibold">{label}</dt>
            <dd className="mt-1 whitespace-pre-wrap text-gray-600">{value}</dd>
          </div>)}
        </dl>
      </details>}
    </section>
  </>;
}

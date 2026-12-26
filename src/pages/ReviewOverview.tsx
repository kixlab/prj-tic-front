import { caseProgress } from '../data/caseProgress';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, Search, Plus } from 'lucide-react';
import { reviewPatient, readReview } from '../data/clinicianDemo';
import type { TicCase } from '../types/cdss';

const filters = ['전체', '검토 대기', '진행 중', '최종 확정'];
const badges = ['', 'bg-gray-100 text-gray-600', 'bg-green-50 text-green-700', 'bg-green-100 text-green-800'];
export default function ReviewOverview({ cases, onAdd }: { cases: TicCase[]; onAdd: () => void }) {
  const [params, setParams] = useSearchParams();
  const filter = Math.max(0, filters.indexOf(params.get('status') || ''));
  const query = params.get('q') || '';
  function change(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  }

  const rows = cases.map(record => {
    const patient = reviewPatient(record);
    const { phase, finalized, waiting } = caseProgress(record);
    const review = finalized ? record.finalDecision?.eventReview
      : phase >= 2 ? readReview(patient, record.finalDecision?.eventReview) : undefined;
    const { decisions, added } = review ?? { decisions: {}, added: [] };
    const events = [...patient.events, ...added];
    const results = events.map(event => decisions[event.id]).filter(Boolean);
    const count = results.length;
    const status = finalized ? 3 : waiting ? 1 : 2;
    const detail = '/cases/' + record.id;
    return { patient, name: record.patientName, patientId: record.patientId, detail, status, count, total: events.length,
      phase, hasReview: !!review, finalLabel: finalized ? record.finalDecision?.primaryClassification : undefined,
      tic: results.filter(value => value === 'Tic').length,
      uncertain: results.filter(value => value === 'Uncertain').length };
  });
  const visible = rows.filter(row => (!filter || row.status === filter) &&
    (row.name + ' ' + row.patient.id + ' ' + row.patientId).toLowerCase().includes(query.trim().toLowerCase()));

  return (
    <div className="space-y-5 text-gray-800">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">환자 관리 대시보드</h1>
          <p className="mt-1 text-sm text-gray-500">초기 판단 후 대표 영상의 이벤트 검토율이 표시됩니다. 3단계에서 저장하면 최종 확정됩니다.</p>
        </div>
        <button onClick={onAdd} className="flex items-center gap-2 rounded-xl bg-black px-4 py-2.5 text-sm font-bold text-white">
          <Plus size={18}/> 환자 추가
        </button>
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {filters.map((label, i) => (
          <div key={label} className="rounded-2xl border border-gray-200 bg-white p-3 md:px-5 md:py-4">
            <div className="text-sm text-gray-500">{label}</div>
            <div className="mt-1 text-2xl font-bold">{rows.filter(row => !i || row.status === i).length}명</div>
          </div>
        ))}
      </div>
      <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
        <div className="flex flex-wrap items-center gap-3 p-4">
          <h2 className="mr-auto font-bold">환자 목록</h2>
          <label className="flex w-full md:w-auto items-center gap-2 rounded-lg border px-3 py-2 text-sm">
            <Search size={16} className="text-gray-500"/>
            <input aria-label="환자 이름 또는 ID 검색" placeholder="환자 이름 또는 ID" className="min-w-0 w-full md:w-36" value={query} onChange={e => change('q', e.target.value)}/>
          </label>
          <div className="flex flex-wrap gap-1">
            {filters.map((label, i) => (
              <button key={label} aria-pressed={filter === i} onClick={() => change('status', i ? label : '')}
                className="rounded-lg border px-3 py-2 text-xs font-semibold hover:border-black aria-pressed:border-black aria-pressed:bg-black aria-pressed:text-white">{label}</button>
            ))}
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="patient-list w-full md:whitespace-nowrap text-left text-sm">
            <thead className="bg-gray-50 text-xs text-gray-500">
              <tr>{['환자','보호자 제출','AI 후보','임상의 판단','이벤트 검토율','현재 단계','관리'].map(title =>
                <th key={title} className="px-4 py-3">{title}</th>)}</tr>
            </thead>
            <tbody>
              {visible.map(({patient, name, detail, phase, hasReview, finalLabel, status, count, total, tic, uncertain}) => (
                <tr key={patient.id} className="border-t border-gray-100 hover:bg-gray-50 [&>td]:px-4 [&>td]:py-2.5">
                  <td><Link to={detail} className="font-bold hover:underline">{name}<span className="block text-xs font-normal text-gray-500">{patient.id}</span></Link></td>
                  <td data-label="보호자 제출">{patient.videos ? '영상 ' + patient.videos + '개' : '—'}</td>
                  <td data-label="AI 후보">{phase >= 2 ? patient.events.length + '건' : '—'}</td>
                  <td data-label="임상의 판단">{count ? `틱 ${tic} · 불확실 ${uncertain}` : '—'}</td>
                  <td data-label="이벤트 검토율">
                    {hasReview && total > 0 ? <div className="flex items-center gap-2 text-xs tabular-nums">
                      <div className="h-2 w-20 overflow-hidden rounded-full bg-gray-100">
                        <div className="h-full rounded-full bg-green-400" style={{width: count / total * 100 + '%'}}/>
                      </div>
                      {Math.round(count / total * 100)}% ({count}/{total})
                    </div> : finalLabel && !hasReview ? '기록 없음' : '—'}
                  </td>
                  <td><span className={'rounded-md px-2 py-1 text-xs font-semibold ' + badges[status]}>{finalLabel ? '최종 확정 · ' + finalLabel : phase + '단계'}</span></td>
                  <td><Link to={detail} className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold hover:bg-green-50">환자 상세 <ArrowRight size={14}/></Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!visible.length && <p className="p-10 text-center text-sm text-gray-500">조건에 맞는 환자가 없습니다.</p>}
      </section>
    </div>
  );
}

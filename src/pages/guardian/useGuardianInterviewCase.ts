import { useMemo } from 'react';
import { useCaseContext } from '../../context/CaseContext';
import { createDemoVideo, createDemoAiPrediction } from '../../data/guardianDemo';
import type { TicCase } from '../../types/cdss';

// 지정된 인터뷰 링크를 처음 열 때만 샘플을 사용하고, 저장 전에는 사례 목록에 추가하지 않는다.
export function useGuardianInterviewCase(caseId = '') {
  const { getCase, updateCase, addCase } = useCaseContext();
  const existing = getCase(caseId);
  const caseData = useMemo<TicCase | undefined>(() => {
    if (existing || !['C-G28264', 'C-G10843'].includes(caseId)) return existing;
    const now = new Date().toLocaleString('ko-KR');
    const prediction = createDemoAiPrediction();
    return {
      id: caseId,
      patientId: 'DEMO-' + caseId,
      patientName: '시연용 아동',
      visitDate: new Date().toISOString().slice(0, 10).split('-').join('.'),
      symptomSummary: '보호자 인터뷰용 가상 사례',
      symptomDetail: '',
      status: 'pending',
      currentPhase: 1,
      updatedAt: now,
      currentVideo: createDemoVideo('인터뷰용 예시 영상'),
      aiPrediction: prediction,
      guardianSubmission: {
        symptomInfo: {
          childName: '시연용 아동', hasPreSymptom: null, onsetAge: '',
          durationDescription: '', otherDepartmentOpinion: '', suspectedTicType: '',
        },
        submittedAt: now,
        aiPredictionOriginal: prediction,
      },
    };
  }, [caseId, existing]);

  function saveCase(updates: Partial<TicCase>) {
    if (existing) updateCase(caseId, updates);
    else if (caseData) addCase({ ...caseData, ...updates });
  }
  return { caseData, saveCase };
}

import GuardianStepActions from '../../components/guardian/GuardianStepActions';
import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useGuardianInterviewCase } from './useGuardianInterviewCase';
import { RecordingGuide, RecordingQuestions, questions, answerLabels } from '../../components/guardian/InterviewPrompts';
import { createDemoVideo, createDemoAiPrediction } from '../../data/guardianDemo';
import GuardianStepHeader from '../../components/guardian/GuardianStepHeader';
import { UploadCloud, FileVideo } from 'lucide-react';

const GuardianUploadPage: React.FC = () => {
  const { caseId } = useParams();
  const navigate = useNavigate();
  const { caseData, saveCase } = useGuardianInterviewCase(caseId);

  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const key = 'tic-assist:recording:v2:' + caseId;
  const [answers, setAnswers] = useState<Record<number, string>>(() =>
    JSON.parse(sessionStorage.getItem(key) || 'null') ?? caseData?.guardianSubmission?.recordingAnswersV2 ?? {}
  );
  const count = questions.filter((_, i) => Object.hasOwnProperty.call(answerLabels, answers[i])).length;
  const complete = count === questions.length;

  if (!caseData) {
    return <div className="p-10 text-center text-gray-500">증상 정보를 먼저 입력해주세요.</div>;
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0] || null;
    setFile(selected);
    setPreviewUrl(selected ? URL.createObjectURL(selected) : null);
  };

  const handleNext = () => {
    if (!complete) return;
    const demoVideo = createDemoVideo(`${caseData.patientName} 증상 영상 (시연용 샘플로 대체)`);
    const demoPrediction = createDemoAiPrediction();

    saveCase({
      currentVideo: demoVideo,
      guardianSubmission: {
        ...caseData.guardianSubmission!,
        uploadedFileName: file?.name ?? caseData.guardianSubmission?.uploadedFileName,
        recordingAnswersV2: answers,
        aiPredictionOriginal: demoPrediction,
      },
    });
    navigate(`/guardian-interview/cases/${caseId}/candidates`);
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <GuardianStepHeader
        step={2}
        total={5}
        title="증상 영상 업로드"
        description="아동의 증상이 나타나는 영상을 업로드해주세요."
      />

      <RecordingGuide />

      <RecordingQuestions answers={answers} count={count} onChange={next => {
        sessionStorage.setItem(key, JSON.stringify(next));
        setAnswers(next);
      }} />

      <div className="bg-white border border-gray-300 rounded-2xl p-6 space-y-4">
        <label className="flex flex-col items-center justify-center border border-dashed border-gray-400 rounded-xl p-8 cursor-pointer hover:bg-gray-50">
          <input type="file" accept="video/*" className="hidden" onChange={handleFileChange} />
          {file ? (
            <div className="flex items-center space-x-2 text-sm font-bold text-gray-900">
              <FileVideo size={18} />
              <span>{file.name}</span>
            </div>
          ) : (
            <div className="flex flex-col items-center space-y-2 text-gray-500">
              <UploadCloud size={28} />
              <span className="text-xs font-bold">영상 파일을 선택하거나 끌어다 놓으세요</span>
            </div>
          )}
        </label>

        {previewUrl && (
          <video src={previewUrl} controls className="w-full rounded-xl border border-gray-300 bg-gray-100" />
        )}

      </div>

      {!complete && <p className="text-center text-sm text-gray-600">촬영 후 확인 질문에 모두 답변해주세요. ({questions.length - count}개 남음)</p>}
      <GuardianStepActions previous={`/guardian-interview/cases/${caseId}/info`}>
        <button
          disabled={!complete}
          onClick={handleNext}
          className="w-full py-3 bg-gray-900 text-white font-bold text-xs rounded-xl enabled:hover:bg-black disabled:cursor-not-allowed disabled:bg-gray-400"
        >
          다음: AI 분석 결과 및 틱 후보 확인
        </button>
      </GuardianStepActions>
    </div>
  );
};

export default GuardianUploadPage;

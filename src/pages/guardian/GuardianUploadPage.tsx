import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useGuardianInterviewCase } from './useGuardianInterviewCase';
import { RecordingGuide, RecordingQuestions } from '../../components/guardian/InterviewPrompts';
import { createDemoVideo, createDemoAiPrediction } from '../../data/guardianDemo';
import GuardianStepHeader from '../../components/guardian/GuardianStepHeader';
import { UploadCloud, FileVideo } from 'lucide-react';

const GuardianUploadPage: React.FC = () => {
  const { caseId } = useParams();
  const navigate = useNavigate();
  const { caseData, saveCase } = useGuardianInterviewCase(caseId);

  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  if (!caseData) {
    return <div className="p-10 text-center text-gray-500">증상 정보를 먼저 입력해주세요.</div>;
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0] || null;
    setFile(selected);
    setPreviewUrl(selected ? URL.createObjectURL(selected) : null);
  };

  const handleNext = () => {
    const demoVideo = createDemoVideo(`${caseData.patientName} 증상 영상 (시연용 샘플로 대체)`);
    const demoPrediction = createDemoAiPrediction();

    saveCase({
      currentVideo: demoVideo,
      guardianSubmission: {
        ...caseData.guardianSubmission!,
        uploadedFileName: file?.name,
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

      <RecordingQuestions key={caseData.id} caseId={caseData.id} />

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

        <p className="text-[11px] text-gray-500">
          * 현재 시연 환경에서는 업로드한 영상이 서버로 전송되거나 AI 분석에 사용되지 않습니다. 다음 화면의 AI 분석 결과는 시연용 샘플 데이터로 대체됩니다.
        </p>
      </div>

      <button
        onClick={handleNext}
        className="w-full py-3 bg-gray-900 text-white font-bold text-xs rounded-xl hover:bg-black"
      >
        다음: AI 분석 결과 및 틱 후보 확인
      </button>
    </div>
  );
};

export default GuardianUploadPage;

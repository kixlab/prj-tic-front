export default function StageBadge({ children }: { children: string }) {
  return (
    <span className="absolute right-0 top-0 rounded-bl-xl rounded-tr-[14px] bg-gray-900 px-4 py-1 text-[10px] font-bold leading-4 text-white">
      {children}
    </span>
  );
}

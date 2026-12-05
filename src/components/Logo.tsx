export default function Logo({ size = "lg" }: { size?: "lg" | "sm" }) {
  if (size === "sm") {
    return (
      <span className="inline-flex overflow-hidden rounded-md text-lg font-black leading-none tracking-tight">
        <span className="bg-brand px-1.5 py-1 text-[#fff4e4]">Reco</span>
        <span className="bg-teal px-1.5 py-1 text-sun">nnect</span>
      </span>
    );
  }
  return (
    <div className="inline-flex overflow-hidden text-[clamp(3rem,10vw,6.5rem)] font-black leading-none tracking-tight">
      <span className="bg-brand px-[0.18em] py-[0.12em] text-[#fff4e4]">Reco</span>
      <span className="bg-teal px-[0.18em] py-[0.12em] text-sun">nnect</span>
    </div>
  );
}

"use client";

interface SignalMeterProps {
  value: number; // 0 to 100
  segments?: number;
  tone?: "teal" | "rose" | "amber" | "slate";
}

const fillColors: Record<NonNullable<SignalMeterProps["tone"]>, string> = {
  teal: "bg-[#04786c]",
  rose: "bg-rose-600",
  amber: "bg-amber-500",
  slate: "bg-zinc-800",
};

export function SignalMeter({
  value,
  segments = 25,
  tone = "teal",
}: SignalMeterProps) {
  const clamped = Math.max(0, Math.min(100, value));
  const filledCount = Math.round((clamped / 100) * segments);

  return (
    <div
      className="flex items-center gap-[5px]"
      role="meter"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={`Score ${clamped} out of 100`}
    >
      {Array.from({ length: segments }).map((_, index) => {
        const filled = index < filledCount;
        return (
          <span
            key={index}
            className={`h-7 flex-1 rounded-[3px] transition-all duration-300 ${
              filled ? fillColors[tone] : "bg-zinc-200"
            }`}
            style={{ transitionDelay: `${index * 12}ms` }}
          />
        );
      })}
    </div>
  );
}

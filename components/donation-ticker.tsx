import Link from "next/link";
import { formatYuan, type Donation } from "@/lib/donations";

export function DonationTicker({ records }: { records: Donation[] }) {
  if (records.length === 0) return null;
  const duration = Math.max(records.length, 8) * 5;

  return (
    <div className="mt-4 h-8">
      <div className="flex h-full items-center">
        <Link href="/donation" className="shrink-0 pr-3 text-sm font-medium text-[#fb923c] hover:text-white">
          支持
        </Link>
        <div className="donation-viewport min-w-0 flex-1 overflow-hidden">
          <div className="donation-track flex w-max items-center" style={{ animationDuration: `${duration}s` }}>
            {[records, records].map((group, groupIndex) => (
              <div key={groupIndex} className="flex items-center" aria-hidden={groupIndex === 1 ? true : undefined}>
                {group.map((item) => (
                  <Link
                    key={`${groupIndex}-${item.id}`}
                    href="/donation"
                    tabIndex={groupIndex === 1 ? -1 : undefined}
                    className="inline-flex items-center gap-2 px-3 text-sm whitespace-nowrap hover:text-white"
                  >
                    <span className="grid h-6 w-6 place-items-center rounded-full bg-[#3b4d6b] text-xs text-white" aria-hidden>
                      {item.name.slice(0, 1)}
                    </span>
                    <span className="text-white">{item.name}</span>
                    <span className="text-[#9aa6b5]">投喂了</span>
                    <span className="font-medium text-[#fbbf24]">{formatYuan(item.amount)}</span>
                    {item.message ? <span className="text-[#c5ced8]">{item.message}</span> : null}
                    <span className="text-[#8b97a6]">{item.time}</span>
                  </Link>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

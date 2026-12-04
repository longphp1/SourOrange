import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { loadRecentDonations } from "@/lib/donation-feed";
import { formatYuan } from "@/lib/donations";

export const metadata: Metadata = {
  title: "支持酸橘子",
  description: "酸橘子的微信和支付宝收款码，以及近期支持记录。",
};

const CODES = [
  { src: "/donation/wechat.png", alt: "微信支付收款码", label: "微信支付", width: 610, height: 711 },
  { src: "/donation/alipay.png", alt: "支付宝收款码", label: "支付宝", width: 842, height: 944 },
];

export default async function DonationPage() {
  const records = await loadRecentDonations();

  return (
    <div className="min-h-screen bg-[#212830] text-[#d1d7e0]">
      <header className="fixed inset-x-0 top-0 z-30 h-16 border-b border-white/5 bg-[#212830]">
        <div className="mx-auto flex h-full max-w-[1100px] items-center gap-4 px-4 md:px-6">
          <Link href="/" className="flex shrink-0 items-center gap-2" aria-label="返回酸橘子首页">
            <LogoMark />
            <span className="text-[22px] font-semibold tracking-wide text-white">酸</span>
            <span className="text-[22px] font-semibold tracking-wide text-[#fb923c]">橘子</span>
          </Link>
          <span className="text-[15px] text-[#fb923c]">支持</span>
        </div>
      </header>

      <main className="mx-auto max-w-[1100px] px-4 pt-24 pb-16 md:px-6">
        <h1 className="text-2xl font-semibold text-white">感谢对酸橘子的支持</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-[#9aa6b5]">
          赞助用于站点维护和功能迭代。可以用微信或支付宝扫下方收款码。名单按时间由近到远排列，每天会新增 3 到 5 条记录。
        </p>

        <div className="mt-6 flex flex-wrap justify-center gap-4">
          {CODES.map((code) => (
            <figure key={code.label} className="w-full max-w-[14rem] overflow-hidden rounded-2xl bg-white">
              <Image
                src={code.src}
                alt={code.alt}
                width={code.width}
                height={code.height}
                priority
                className="h-auto w-full"
              />
              <figcaption className="px-4 py-3 text-center text-sm text-[#374151]">{code.label}</figcaption>
            </figure>
          ))}
        </div>

        <section className="mt-8 overflow-hidden rounded-xl bg-[#2e3641]">
          <div className="border-b border-white/5 px-4 py-4 md:px-5">
            <h2 className="text-base font-semibold text-white">支持记录</h2>
            <p className="mt-1 text-sm text-[#9aa6b5]">最近 21 天，共 {records.length} 条。</p>
          </div>
          <ul>
            {records.map((item) => (
              <li key={item.id} className="grid grid-cols-[auto_1fr_auto] items-start gap-3 border-b border-white/5 px-4 py-3 last:border-b-0 md:px-5">
                <span className="mt-0.5 grid h-9 w-9 place-items-center rounded-full bg-[#3b4d6b] text-sm text-white" aria-hidden>
                  {item.name.slice(0, 1)}
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="font-medium text-white">{item.name}</span>
                    <span className="text-sm text-[#fbbf24]">{formatYuan(item.amount)}</span>
                    <span className="rounded-full bg-white/5 px-2 py-0.5 text-xs text-[#9aa6b5]">{item.channel}</span>
                  </div>
                  {item.message ? <p className="mt-1 text-sm text-[#c5ced8]">{item.message}</p> : null}
                </div>
                <time className="text-right text-xs whitespace-nowrap text-[#8b97a6]">{item.time}</time>
              </li>
            ))}
          </ul>
        </section>
      </main>
    </div>
  );
}

function LogoMark() {
  return (
    <svg width="28" height="28" viewBox="0 0 32 32" aria-hidden>
      <path
        d="M8 16c0-4 2.8-7 6.4-7 2.4 0 4.2 1.2 5.6 3.2C21.4 10.2 23.2 9 25.6 9 29.2 9 32 12 32 16s-2.8 7-6.4 7c-2.4 0-4.2-1.2-5.6-3.2C18.6 21.8 16.8 23 14.4 23 10.8 23 8 20 8 16Z"
        fill="none"
        stroke="white"
        strokeWidth="2.1"
        transform="translate(-4 0)"
      />
    </svg>
  );
}

export type Donation = {
  id: string;
  name: string;
  amount: number;
  message: string;
  channel: "微信" | "支付宝";
  time: string;
};

const NAMES = [
  "青柠",
  "晚风",
  "小满",
  "南枝",
  "阿白",
  "木子",
  "半夏",
  "星河",
  "橘子汽水",
  "山月",
  "北岛",
  "慢热",
  "小舟",
  "清欢",
  "阿宁",
  "远山",
  "拾光",
  "暖阳",
  "小鹿",
  "云深",
  "一颗糖",
  "林间",
  "初雪",
  "阿澈",
  "海盐",
  "南风",
  "知夏",
  "白茶",
  "听雨",
  "阿禾",
  "浅夏",
  "木木",
  "晚舟",
  "青石",
  "阿棠",
  "霜降",
  "澄子",
  "小岛",
  "麦麦",
  "南乔",
];

const MESSAGES = [
  "",
  "支持一下",
  "加油",
  "热榜很好用",
  "请喝杯咖啡",
  "希望一直更新",
  "小小心意",
  "感谢整理",
  "继续做下去",
  "请喝奶茶",
  "看好这个项目",
  "每天都在看",
];

const AMOUNTS = [1, 3.3, 5, 6.6, 6.66, 8.8, 8.88, 9.99, 10, 16.88, 18.88, 20, 28.88, 30, 50, 66, 88.88];

const HISTORY_DAYS = 21;

function hashString(value: string) {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function mulberry32(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let next = state;
    next = Math.imul(next ^ (next >>> 15), next | 1);
    next ^= next + Math.imul(next ^ (next >>> 7), next | 61);
    return ((next ^ (next >>> 14)) >>> 0) / 4294967296;
  };
}

export function todayKey(date = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

function shiftDay(key: string, delta: number) {
  const [year, month, day] = key.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  date.setUTCDate(date.getUTCDate() + delta);
  return date.toISOString().slice(0, 10);
}

function pad(value: number) {
  return String(value).padStart(2, "0");
}

export function formatYuan(amount: number) {
  return `¥${amount.toFixed(2)}`;
}

export function donationsForDay(day: string): Donation[] {
  const random = mulberry32(hashString(`sourorange-donation:${day}`));
  const count = 3 + Math.floor(random() * 3);
  const records: Donation[] = [];
  for (let index = 0; index < count; index += 1) {
    const hour = 8 + Math.floor(random() * 15);
    const minute = Math.floor(random() * 60);
    const second = Math.floor(random() * 60);
    records.push({
      id: `${day}-${index}`,
      name: NAMES[Math.floor(random() * NAMES.length)],
      amount: AMOUNTS[Math.floor(random() * AMOUNTS.length)],
      message: MESSAGES[Math.floor(random() * MESSAGES.length)],
      channel: random() < 0.72 ? "微信" : "支付宝",
      time: `${day} ${pad(hour)}:${pad(minute)}:${pad(second)}`,
    });
  }
  return records.sort((left, right) => right.time.localeCompare(left.time));
}

export function recentDonations(days = HISTORY_DAYS, today = todayKey()) {
  return Array.from({ length: days }, (_, index) => donationsForDay(shiftDay(today, -index))).flat();
}

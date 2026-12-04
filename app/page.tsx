import { HotApp } from "@/components/hot-app";
import { loadRecentDonations } from "@/lib/donation-feed";

export default async function Home() {
  const donations = await loadRecentDonations();
  return <HotApp donations={donations} />;
}

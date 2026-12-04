import { cacheLife } from "next/cache";
import { recentDonations } from "./donations";

export async function loadRecentDonations() {
  "use cache";
  cacheLife("hours");
  return recentDonations();
}

import { pool } from "@/lib/db";
import { getUser } from "@/lib/auth";
import DashboardView from "@/components/DashboardView";
export const dynamic = "force-dynamic";
export default async function Dashboard() {
  const user = await getUser();
  try {
    const jobs = (
      await pool.query(
        "SELECT * FROM conversion_jobs ORDER BY created_at DESC LIMIT 10",
      )
    ).rows;
    return <DashboardView jobs={jobs} name={user?.name} />;
  } catch {
    return <DashboardView jobs={[]} name={user?.name} loadError />;
  }
}

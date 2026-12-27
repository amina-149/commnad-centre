import Link from "next/link";
import "./os.css";
import { getStore } from "@/lib/store";

export const dynamic = "force-dynamic";

const NAV = [
  ["/command", "Command Center"],
  ["/register", "Work Register"], ["/top3", "Weekly Top 3"], ["/deadlines", "Deadlines"],
  ["/ideas", "Ideas Inbox"], ["/review", "Sunday Review"], ["/portfolio", "Portfolio"], ["/opportunities", "Pipeline"], ["/content", "Content"], ["/nicat", "NICAT"],
] as const;

export default function OsLayout({ children }: { children: React.ReactNode }) {
  const demo = getStore().mode === "memory";
  return (
    <div className="os">
      <nav aria-label="AMINA OS">
        <strong>AMINA OS</strong>
        {NAV.map(([href, label]) => <Link key={href} href={href}>{label}</Link>)}
      </nav>
      {demo && (
        <p className="banner" role="status">
          Demo mode: no database is connected, so changes are kept in memory only and are lost on restart.
          Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY to save data.
        </p>
      )}
      {children}
    </div>
  );
}

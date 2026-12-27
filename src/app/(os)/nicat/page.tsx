import Link from "next/link";
import { getStore } from "@/lib/store";
import { Empty, Pill } from "../ui";

export default async function Nicat() {
  const { rows } = await getStore().list("nicat_updates", { order: { column: "label" }, limit: 50 });
  const open = rows.filter((r) => r.state !== "submitted").length;
  return (
    <main>
      <h1>NICAT Monthly Updates</h1>
      <p>{open} of {rows.length} still to submit. The months are blank on purpose: assign each one, then write only what actually happened.</p>
      {rows.length === 0 ? <Empty>No updates tracked.</Empty> : (
        <ul>{rows.map((r) => (
          <li key={r.id}><Link href={`/nicat/${r.id}`}>{String(r.period || r.label)}</Link> <Pill kind={r.state === "submitted" ? "" : "high"}>{String(r.state).replace("_", " ")}</Pill></li>
        ))}</ul>
      )}
    </main>
  );
}

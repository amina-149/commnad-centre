import { notFound } from "next/navigation";
import { getStore } from "@/lib/store";
import { companyMap, loadCompanies } from "@/lib/workload/data";
import { toWorkItem } from "@/lib/workload/items";
import { saveWorkItem } from "../../actions";
import { ErrorBanner, ItemForm } from "../../ui";

export default async function EditItem({ params, searchParams }: {
  params: Promise<{ id: string }>; searchParams: Promise<{ error?: string }>;
}) {
  const [{ id }, { error }] = await Promise.all([params, searchParams]);
  const [row, companies] = await Promise.all([getStore().get("work_items", id), loadCompanies()]);
  if (!row) notFound();
  const item = toWorkItem(row, companyMap(companies));
  return (
    <main>
      <h1>{item.title}</h1>
      <p>Source: {item.source || "unknown"}</p>
      <ErrorBanner error={error} />
      <ItemForm action={saveWorkItem} companies={companies} item={item} companyId={String(row.company_id)} />
    </main>
  );
}

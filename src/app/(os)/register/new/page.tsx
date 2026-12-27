import { loadCompanies } from "@/lib/workload/data";
import { saveWorkItem } from "../../actions";
import { ErrorBanner, ItemForm } from "../../ui";

export default async function NewItem({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const [{ error }, companies] = await Promise.all([searchParams, loadCompanies()]);
  return <main><h1>New work item</h1><ErrorBanner error={error} /><ItemForm action={saveWorkItem} companies={companies} /></main>;
}

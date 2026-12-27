import { notFound } from "next/navigation";
import { getStore } from "@/lib/store";
import { ErrorBanner } from "../../ui";
import { OppForm } from "../form";

export default async function EditOpp({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string }> }) {
  const [{ id }, { error }] = await Promise.all([params, searchParams]);
  const item = await getStore().get("opportunities", id);
  if (!item) notFound();
  return <main><h1>{String(item.name)}</h1><ErrorBanner error={error} /><OppForm item={item} /></main>;
}

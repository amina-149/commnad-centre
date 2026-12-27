import { notFound } from "next/navigation";
import { getStore } from "@/lib/store";
import { ErrorBanner } from "../../ui";
import { PortfolioForm } from "../form";

export default async function EditPortfolio({ params, searchParams }: {
  params: Promise<{ id: string }>; searchParams: Promise<{ error?: string }>;
}) {
  const [{ id }, { error }] = await Promise.all([params, searchParams]);
  const item = await getStore().get("portfolio_items", id);
  if (!item) notFound();
  return <main><h1>{String(item.title)}</h1><ErrorBanner error={error} /><PortfolioForm item={item} /></main>;
}

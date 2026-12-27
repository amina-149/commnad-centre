import { ErrorBanner } from "../../ui";
import { PortfolioForm } from "../form";

export default async function NewPortfolio({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return <main><h1>New portfolio item</h1><ErrorBanner error={error} /><PortfolioForm /></main>;
}

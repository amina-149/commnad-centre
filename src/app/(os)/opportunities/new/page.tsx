import { ErrorBanner } from "../../ui";
import { OppForm } from "../form";

export default async function NewOpp({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return <main><h1>New opportunity</h1><ErrorBanner error={error} /><OppForm /></main>;
}

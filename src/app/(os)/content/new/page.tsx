import { ErrorBanner } from "../../ui";
import { DraftForm } from "../form";

export default async function NewDraft({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return <main><h1>New draft</h1><ErrorBanner error={error} /><DraftForm /></main>;
}

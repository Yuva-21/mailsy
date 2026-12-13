import type { Metadata } from "next";
import { ComposeStudio } from "@/components/compose/compose-studio";
import { PageReadySignal } from "@/components/site/page-ready-signal";

export const metadata: Metadata = {
  title: "Campaign studio",
  description:
    "Import a list, write one personal note, and send up to 100 emails a day through your n8n workflow.",
};

export default function ComposePage() {
  return (
    <>
      <ComposeStudio />
      <PageReadySignal />
    </>
  );
}

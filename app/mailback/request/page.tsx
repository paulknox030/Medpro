import type { Metadata } from "next";
import { MailbackFrame } from "../_components/MailbackFrame";
import { getSubmissionConfig } from "../_lib/config";
import RequestExperience from "./RequestExperience";

export const metadata: Metadata = {
  title: "Request a Specialist Review | MedPro Mailback",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default function RequestPage() {
  const { publicConfig } = getSubmissionConfig();
  return (
    <MailbackFrame>
      <RequestExperience config={publicConfig} />
    </MailbackFrame>
  );
}

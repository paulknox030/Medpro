import type { Metadata } from "next";
import { MailbackFrame } from "../_components/MailbackFrame";
import { getSubmissionConfig } from "../_lib/config";
import ConfirmationExperience from "./ConfirmationExperience";

export const metadata: Metadata = {
  title: "Request Confirmation | MedPro Mailback",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default function ConfirmationPage() {
  const { publicConfig } = getSubmissionConfig();
  const supportUrl =
    publicConfig.mode === "pilot"
      ? process.env.SUPPORT_URL ?? null
      : null;
  return (
    <MailbackFrame>
      <ConfirmationExperience supportUrl={supportUrl} />
    </MailbackFrame>
  );
}

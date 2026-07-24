import type { Metadata } from "next";
import { MailbackFrame } from "../_components/MailbackFrame";
import ResultExperience from "./ResultExperience";

export const metadata: Metadata = {
  title: "Your Likely Next Step | MedPro Mailback",
  robots: { index: false, follow: false },
};

export default function ResultPage() {
  return (
    <MailbackFrame>
      <ResultExperience />
    </MailbackFrame>
  );
}

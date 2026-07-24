import type { Metadata } from "next";
import { MailbackFrame } from "../_components/MailbackFrame";
import { getFoundationConfig } from "../_lib/foundation-config";
import CheckExperience from "./CheckExperience";

export const metadata: Metadata = {
  title: "Check the Likely Disposal Path | MedPro Mailback",
  robots: {
    index: false,
    follow: false,
  },
};

export default function MailbackCheckPage() {
  const config = getFoundationConfig();

  return (
    <MailbackFrame>
      <CheckExperience supportUrl={config.destinations.support} />
    </MailbackFrame>
  );
}


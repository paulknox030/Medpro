const DEMO_DESTINATIONS = {
  corporate: "https://www.medprodisposal.com/",
  contact: "https://mailback.medprodisposal.com/pages/contact-us",
  support: "https://www.medprodisposal.com/customers/",
  logo:
    "https://cdn-cjcnh.nitrocdn.com/sBJIMqPxHUopMqOraCjvblhFryRgAQwS/assets/images/optimized/rev-10e0187/www.medprodisposal.com/wp-content/uploads/2022/02/nav-logo.svg",
} as const;

function validHttpsUrl(value: string | undefined): value is string {
  if (!value) return false;

  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

function requiredPilotUrl(
  name: "CORPORATE_URL" | "CONTACT_URL" | "SUPPORT_URL",
) {
  const value = process.env[name];

  if (!validHttpsUrl(value)) {
    throw new Error(
      `Pilot mode is disabled because ${name} is not an approved HTTPS destination.`,
    );
  }

  return value;
}

export function getFoundationConfig() {
  const demoMode = process.env.DEMO_MODE !== "false";

  return {
    demoMode,
    analyticsEnabled: process.env.ANALYTICS_ENABLED === "true",
    showDemoAnnotations: process.env.SHOW_DEMO_ANNOTATIONS === "true",
    destinations: {
      corporate: demoMode
        ? DEMO_DESTINATIONS.corporate
        : requiredPilotUrl("CORPORATE_URL"),
      contact: demoMode
        ? DEMO_DESTINATIONS.contact
        : requiredPilotUrl("CONTACT_URL"),
      support: demoMode
        ? DEMO_DESTINATIONS.support
        : requiredPilotUrl("SUPPORT_URL"),
      logo: validHttpsUrl(process.env.LOGO_URL)
        ? process.env.LOGO_URL
        : DEMO_DESTINATIONS.logo,
    },
  } as const;
}

import type { IntakeValues } from "./contracts";

export type IntakeField = keyof IntakeValues;
export type IntakeErrors = Partial<Record<IntakeField, string>>;

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const zipPattern = /^\d{5}$/;

export function phoneDigits(value: string) {
  const digits = value.replace(/\D/g, "");
  return digits.length === 11 && digits.startsWith("1")
    ? digits.slice(1)
    : digits;
}

export function isValidUsPhone(value: string) {
  return phoneDigits(value).length === 10;
}

export function isDemoPhone(value: string) {
  const digits = phoneDigits(value);
  return digits.length === 10 && digits.slice(3, 6) === "555";
}

export function isDemoEmail(value: string) {
  const domain = value.trim().toLowerCase().split("@")[1] ?? "";
  return domain === "test" || domain.endsWith(".test");
}

export function validateIntake(
  values: IntakeValues,
  options: { demoMode: boolean },
): IntakeErrors {
  const errors: IntakeErrors = {};
  const firstName = values.first_name.trim();
  const lastName = values.last_name.trim();
  const email = values.email.trim();
  const phone = values.phone.trim();

  if (!firstName) errors.first_name = "Enter your first name.";
  else if (firstName.length > 50)
    errors.first_name = "Use 50 characters or fewer.";

  if (!lastName) errors.last_name = "Enter your last name.";
  else if (lastName.length > 50)
    errors.last_name = "Use 50 characters or fewer.";

  if (!email) errors.email = "Enter your work email.";
  else if (!emailPattern.test(email) || email.length > 254)
    errors.email = "Enter an email in the format name@company.com.";
  else if (options.demoMode && !isDemoEmail(email))
    errors.email = "Use the provided example.test address in demo mode.";

  if (!values.contact_preference)
    errors.contact_preference = "Choose email or phone.";

  if (values.contact_preference === "PHONE" && !phone) {
    errors.phone =
      "Enter a phone number or choose email as your preferred contact method.";
  } else if (phone && !isValidUsPhone(phone)) {
    errors.phone = "Enter a valid US phone number.";
  } else if (options.demoMode && phone && !isDemoPhone(phone)) {
    errors.phone = "Use the provided 555 demo number in demo mode.";
  }

  if (!values.business_name.trim())
    errors.business_name = "Enter your business name.";
  if (!values.business_type)
    errors.business_type =
      "Choose the option that best describes your business.";
  if (!values.service_state)
    errors.service_state = "Choose the service state.";
  if (!values.service_zip.trim())
    errors.service_zip = "Enter the 5-digit service ZIP code.";
  else if (!zipPattern.test(values.service_zip.trim()))
    errors.service_zip = "Enter a 5-digit ZIP code.";
  if (values.request_note.trim().length > 500)
    errors.request_note = "Use 500 characters or fewer.";
  if (!values.contact_consent)
    errors.contact_consent = "Agree to be contacted before submitting.";

  return errors;
}

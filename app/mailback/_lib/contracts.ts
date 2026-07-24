export const STORAGE_KEYS = {
  fit: "medpro.mailback.fit.v1",
  intake: "medpro.mailback.intake.v1",
  confirmation: "medpro.mailback.confirmation.v1",
  notice: "medpro.mailback.notice.v1",
} as const;

export const SPEC_VERSION = "MB-BUILD-001";
export const FIT_LOGIC_VERSION = "MB-FIT-001";
export const COPY_VERSION = "MB-COPY-001";
export const FIT_STATE_VERSION = "MB-FIT-STATE-001";
export const INTAKE_STATE_VERSION = "MB-INTAKE-STATE-001";
export const CONFIRMATION_STATE_VERSION = "MB-CONFIRMATION-STATE-001";

export const US_STATES = [
  ["AL", "Alabama"],
  ["AK", "Alaska"],
  ["AZ", "Arizona"],
  ["AR", "Arkansas"],
  ["CA", "California"],
  ["CO", "Colorado"],
  ["CT", "Connecticut"],
  ["DE", "Delaware"],
  ["DC", "District of Columbia"],
  ["FL", "Florida"],
  ["GA", "Georgia"],
  ["HI", "Hawaii"],
  ["ID", "Idaho"],
  ["IL", "Illinois"],
  ["IN", "Indiana"],
  ["IA", "Iowa"],
  ["KS", "Kansas"],
  ["KY", "Kentucky"],
  ["LA", "Louisiana"],
  ["ME", "Maine"],
  ["MD", "Maryland"],
  ["MA", "Massachusetts"],
  ["MI", "Michigan"],
  ["MN", "Minnesota"],
  ["MS", "Mississippi"],
  ["MO", "Missouri"],
  ["MT", "Montana"],
  ["NE", "Nebraska"],
  ["NV", "Nevada"],
  ["NH", "New Hampshire"],
  ["NJ", "New Jersey"],
  ["NM", "New Mexico"],
  ["NY", "New York"],
  ["NC", "North Carolina"],
  ["ND", "North Dakota"],
  ["OH", "Ohio"],
  ["OK", "Oklahoma"],
  ["OR", "Oregon"],
  ["PA", "Pennsylvania"],
  ["RI", "Rhode Island"],
  ["SC", "South Carolina"],
  ["SD", "South Dakota"],
  ["TN", "Tennessee"],
  ["TX", "Texas"],
  ["UT", "Utah"],
  ["VT", "Vermont"],
  ["VA", "Virginia"],
  ["WA", "Washington"],
  ["WV", "West Virginia"],
  ["WI", "Wisconsin"],
  ["WY", "Wyoming"],
] as const;

export type UsStateCode = (typeof US_STATES)[number][0];
export type GuidedServiceState = UsStateCode | "OUTSIDE_US" | "UNKNOWN";

export type GuidedAnswers = {
  relationship_status: "NEW" | "EXISTING" | "UNSURE";
  waste_category: "SHARPS" | "RMW" | "MEDICATION" | "UNKNOWN";
  special_handling_flags: Array<
    "CONTROLLED" | "SPECIAL" | "MIXED" | "NONE" | "UNKNOWN"
  >;
  location_count_band: "ONE" | "MULTIPLE" | "UNKNOWN";
  need_pattern: "OCCASIONAL" | "REGULAR" | "HIGH" | "UNKNOWN";
  service_preference:
    | "RETURN_SHIPPING"
    | "PICKUP"
    | "COMPARE"
    | "UNKNOWN";
  urgency_band: "NO_DEADLINE" | "TWO_WEEKS" | "URGENT" | "UNKNOWN";
  service_state: GuidedServiceState;
};

export type PartialGuidedAnswers = Partial<GuidedAnswers>;
export type FitQuestionId =
  | "Q-01"
  | "Q-02"
  | "Q-03"
  | "Q-04"
  | "Q-05"
  | "Q-06"
  | "Q-07"
  | "Q-08";

export type ResultId = "RESULT-MAILBACK" | "RESULT-OTHER" | "RESULT-REVIEW";
export type ResultCategory = "mailback" | "other" | "review";
export type HandoffType =
  | "MAILBACK_REVIEW"
  | "SERVICE_PATH_REVIEW"
  | "HUMAN_REVIEW";

export type GuidedResult = {
  resultId: ResultId;
  resultCategory: ResultCategory;
  ruleId: string;
  reasonCodes: string[];
  customerReasons: string[];
  reasonTrace: Array<{
    questionId: FitQuestionId;
    answerCode: string;
    reasonCode: string | null;
    customerReason: string;
  }>;
  resultCopyVersion: typeof COPY_VERSION;
  fitLogicVersion: typeof FIT_LOGIC_VERSION;
  recommendedCta: string;
  requiredHandoffType: HandoffType;
  validationStatus: "VALID";
};

export type GuidedCheckState = {
  version: typeof FIT_STATE_VERSION;
  status: "IN_PROGRESS";
  currentStep: number;
  answers: PartialGuidedAnswers;
  result: null;
  editMode: boolean;
};

export type GuidedFitState = {
  version: typeof FIT_STATE_VERSION;
  status: "COMPLETE";
  currentStep: number;
  answers: GuidedAnswers;
  result: GuidedResult;
};

export type DirectRequestContext = {
  kind: "direct";
  resultId: "DIRECT-REVIEW";
  resultCategory: "review";
  handoffType: "HUMAN_REVIEW";
};

export type GuidedRequestContext = {
  kind: "guided";
  fitState: GuidedFitState;
  resultId: ResultId;
  resultCategory: ResultCategory;
  handoffType: HandoffType;
};

export type RequestContext = DirectRequestContext | GuidedRequestContext;

export type ContactPreference = "" | "EMAIL" | "PHONE";
export type BusinessType =
  | ""
  | "DENTAL"
  | "TATTOO_PIERCING"
  | "MEDICAL_CLINIC"
  | "MED_SPA"
  | "PHARMACY_MEDICATION"
  | "OTHER"
  | "UNKNOWN";

export type IntakeValues = {
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  contact_preference: ContactPreference;
  business_name: string;
  business_type: BusinessType;
  service_state: "" | UsStateCode;
  service_zip: string;
  request_note: string;
  contact_consent: boolean;
};

export type IntakeState = {
  version: typeof INTAKE_STATE_VERSION;
  contextSignature: string;
  submissionId: string;
  values: IntakeValues;
  failureCount: number;
};

export type SubmissionMode = "DEMO" | "PILOT";
export type SourceCode =
  | "DIRECT"
  | "CORPORATE_SITE"
  | "CAMPAIGN"
  | "REP_LINK"
  | "POST_QUOTE_READY"
  | "UNKNOWN";

export type IntakePayload = {
  meta: {
    submission_id: string;
    submission_mode: SubmissionMode;
    created_at: string;
    spec_version: typeof SPEC_VERSION;
    fit_logic_version: typeof FIT_LOGIC_VERSION;
    copy_version: typeof COPY_VERSION;
    source_code: SourceCode;
    locale: string;
  };
  fitCheck:
    | {
        completed: true;
        answers: GuidedAnswers;
        result_id: ResultId;
        rule_id: string;
        reason_codes: string[];
      }
    | {
        completed: false;
        answers: null;
        result_id: "DIRECT-REVIEW";
        rule_id: null;
        reason_codes: [];
      };
  customer: {
    first_name: string;
    last_name: string;
    email: string;
    phone: string | null;
    business_name: string;
    business_type: Exclude<BusinessType, "">;
    service_state: UsStateCode;
    service_zip: string;
  };
  request: {
    handoff_type: HandoffType;
    note: string | null;
    preferred_contact: Exclude<ContactPreference, "">;
  };
  consent: {
    contact_consent: true;
    consent_copy_version: typeof COPY_VERSION;
    consented_at: string;
  };
};

export type SubmissionResponse = {
  status: "RECEIVED" | "DUPLICATE";
  referenceId: string;
  receivedAt: string;
};

export type ConfirmationState = {
  version: typeof CONFIRMATION_STATE_VERSION;
  mode: SubmissionMode;
  status: "RECEIVED" | "DUPLICATE";
  referenceId: string;
  receivedAt: string;
  resultId: ResultId | "DIRECT-REVIEW";
};

export const EMPTY_INTAKE_VALUES: IntakeValues = {
  first_name: "",
  last_name: "",
  email: "",
  phone: "",
  contact_preference: "",
  business_name: "",
  business_type: "",
  service_state: "",
  service_zip: "",
  request_note: "",
  contact_consent: false,
};

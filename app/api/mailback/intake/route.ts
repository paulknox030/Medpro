import { NextResponse } from "next/server";
import { getSubmissionConfig } from "../../../mailback/_lib/config";
import {
  isExactPayloadShape,
} from "../../../mailback/_lib/payload";
import type { SubmissionResponse } from "../../../mailback/_lib/contracts";

export async function POST(request: Request) {
  const configuration = getSubmissionConfig();
  if (
    configuration.publicConfig.mode !== "pilot" ||
    !configuration.pilotConfig
  ) {
    return NextResponse.json(
      { error: "SUBMISSION_UNAVAILABLE" },
      { status: 503 },
    );
  }

  const payload = await request.json().catch(() => null);
  if (!isExactPayloadShape(payload)) {
    return NextResponse.json({ error: "INVALID_REQUEST" }, { status: 400 });
  }
  if (payload.meta.submission_mode !== "PILOT") {
    return NextResponse.json({ error: "INVALID_REQUEST" }, { status: 400 });
  }
  if (
    request.headers.get("x-idempotency-key") !== payload.meta.submission_id
  ) {
    return NextResponse.json({ error: "INVALID_REQUEST" }, { status: 400 });
  }

  try {
    const response = await fetch(configuration.pilotConfig.endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Idempotency-Key": payload.meta.submission_id,
      },
      body: JSON.stringify(payload),
      cache: "no-store",
    });
    const body = (await response.json().catch(() => null)) as
      | SubmissionResponse
      | null;
    if (
      !response.ok ||
      !body ||
      !["RECEIVED", "DUPLICATE"].includes(body.status) ||
      typeof body.referenceId !== "string" ||
      typeof body.receivedAt !== "string"
    ) {
      return NextResponse.json({ error: "SUBMISSION_FAILED" }, { status: 502 });
    }
    return NextResponse.json(body, { status: body.status === "DUPLICATE" ? 200 : 201 });
  } catch {
    return NextResponse.json({ error: "SUBMISSION_FAILED" }, { status: 502 });
  }
}

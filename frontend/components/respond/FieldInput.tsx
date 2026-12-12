"use client";

import type { Props } from "./inputs/shared";
import { LineInput, LongInput } from "./inputs/TextInputs";
import { ChoiceInput, DropdownInput, LegalInput, RankingInput } from "./inputs/ChoiceInputs";
import { RatingInput, ScaleInput } from "./inputs/ScaleInputs";
import { AddressInput, ContactInput } from "./inputs/ContactInputs";
import { FileInput, RecordInput, SignatureInput } from "./inputs/MediaInputs";
import { SchedulerInput } from "./inputs/SchedulerInput";

export type { Props as FieldInputProps } from "./inputs/shared";

/** Picks the right answer input for a question type. One small component per family lives in ./inputs. */
export function FieldInput(p: Props) {
  const { field: f } = p;
  switch (f.type) {
    case "short_text":
    case "email":
    case "phone":
    case "website":
    case "number":
    case "date":
      return <LineInput {...p} />;
    case "long_text":
      return <LongInput {...p} />;
    case "multiple_choice":
    case "picture_choice":
    case "yes_no":
      return <ChoiceInput {...p} />;
    case "dropdown":
      return <DropdownInput {...p} />;
    case "ranking":
      return <RankingInput {...p} />;
    case "legal":
      return <LegalInput {...p} />;
    case "rating":
      return <RatingInput {...p} />;
    case "opinion_scale":
    case "nps":
      return <ScaleInput {...p} />;
    case "contact_info":
      return <ContactInput {...p} />;
    case "address":
      return <AddressInput {...p} />;
    case "file_upload":
      return <FileInput {...p} />;
    case "scheduler":
      return <SchedulerInput {...p} />;
    case "signature":
      return <SignatureInput {...p} />;
    case "video_audio":
      return <RecordInput {...p} />;
    default:
      return null;
  }
}

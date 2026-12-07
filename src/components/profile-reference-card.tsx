"use client";

import type { ReactNode } from "react";
import { useId, useState } from "react";
import { UserRound } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { useTracker } from "@/context/tracker-context";

interface ProfileReferenceCardProps {
  asOfIso: string;
  onAsOfIsoChange: (iso: string) => void;
}

function FieldLabel({ htmlFor, children }: { htmlFor: string; children: ReactNode }) {
  return (
    <label
      htmlFor={htmlFor}
      className="text-[11px] font-bold uppercase tracking-[0.16em] text-(--color-muted-ink) dark:text-stone-400"
    >
      {children}
    </label>
  );
}

export function ProfileReferenceCard({ asOfIso, onAsOfIsoChange }: ProfileReferenceCardProps) {
  const { state, setProfile } = useTracker();
  const { profile } = state;
  const referenceFieldId = useId();
  const arrivalFieldId = useId();
  const prGrantedFieldId = useId();

  const [referenceDraft, setReferenceDraft] = useState({ source: asOfIso, value: asOfIso });
  const [profileDraft, setProfileDraft] = useState({ source: profile, value: profile });
  const refDate = referenceDraft.source === asOfIso ? referenceDraft.value : asOfIso;
  const draftProfile = profileDraft.source === profile ? profileDraft.value : profile;
  const arrival = draftProfile.arrivalDate;
  const prDate = draftProfile.prDate ?? "";

  const commitReference = () => {
    if (refDate !== asOfIso) onAsOfIsoChange(refDate);
  };

  const commitProfile = () => {
    const nextPr = prDate ? prDate : null;
    if (arrival !== profile.arrivalDate || nextPr !== profile.prDate) {
      setProfile({ arrivalDate: arrival, prDate: nextPr });
    }
  };

  return (
    <Card className="bento--tilt flex h-full flex-col overflow-hidden">
      <div className="border-b-2 border-(--color-ink) bg-(--color-accent) px-5 py-4 text-white sm:px-6">
        <div className="flex items-center gap-2 font-display text-2xl font-bold tracking-tight">
          <UserRound className="h-6 w-6 shrink-0 opacity-95" aria-hidden />
          Getting started
        </div>
        <p className="mt-1.5 text-sm font-medium leading-snug text-white/90">
          Your milestone dates. (values apply when you click outside)
        </p>
      </div>

      <CardContent className="flex flex-1 flex-col gap-6 p-5 sm:p-6">
        <div className="space-y-2">
          <FieldLabel htmlFor={referenceFieldId}>Reference date (as of)</FieldLabel>
          <input
            id={referenceFieldId}
            type="date"
            className="input-bento w-full"
            value={refDate}
            onChange={(e) => setReferenceDraft({ source: asOfIso, value: e.target.value })}
            onBlur={commitReference}
          />
          <p className="text-xs font-medium leading-snug text-(--color-muted-ink) dark:text-stone-500">
            We treat this day as &ldquo;today&rdquo; for PR and citizenship math, handy for future trips.
          </p>
        </div>

        <div className="space-y-2">
          <FieldLabel htmlFor={arrivalFieldId}>First arrival in Canada</FieldLabel>
          <input
            id={arrivalFieldId}
            type="date"
            className="input-bento w-full"
            value={arrival}
            onChange={(e) => setProfileDraft({ source: profile, value: { ...draftProfile, arrivalDate: e.target.value } })}
            onBlur={commitProfile}
            required
          />
          <p className="text-xs font-medium leading-snug text-(--color-muted-ink) dark:text-stone-500">
            When you first touched Canadian soil.
          </p>
        </div>

        <div className="space-y-2">
          <FieldLabel htmlFor={prGrantedFieldId}>PR granted</FieldLabel>
          <input
            id={prGrantedFieldId}
            type="date"
            className="input-bento w-full"
            value={prDate}
            onChange={(e) => setProfileDraft({ source: profile, value: { ...draftProfile, prDate: e.target.value || null } })}
            onBlur={commitProfile}
            required
          />
          <p className="text-xs font-medium leading-snug text-(--color-muted-ink) dark:text-stone-500">
            The day you got your PR card.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}

import { FormEvent, useEffect, useState } from "react";
import { Session } from "@supabase/supabase-js";
import { supabase } from "../lib/supabase";

export type ContactPreference = "email" | "phone" | "in_app";

export interface CampusProfile {
  id: string;
  student_id: string;
  campus_location: string;
  contact_preference: ContactPreference;
  created_at: string;
  updated_at: string;
}

export interface ProfileFormState {
  studentId: string;
  campusLocation: string;
  contactPreference: ContactPreference;
}

const emptyProfile: ProfileFormState = {
  studentId: "",
  campusLocation: "",
  contactPreference: "email"
};

export function useProfile(session: Session | null) {
  const [profile, setProfile] = useState<CampusProfile | null>(null);
  const [form, setForm] = useState<ProfileFormState>(emptyProfile);
  const [loading, setLoading] = useState(Boolean(session));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!session || !supabase) {
      setLoading(false);
      setProfile(null);
      setForm(emptyProfile);
      return;
    }

    setLoading(true);
    setError(null);
    setMessage(null);

    (async () => {
      try {
        const { data, error: requestError } = await supabase
          .from("users")
          .select("id, student_id, campus_location, contact_preference, created_at, updated_at")
          .eq("id", session.user.id)
          .maybeSingle();

        if (requestError) {
          setError(requestError.message);
          return;
        }

        if (data) {
          setProfile(data as CampusProfile);
          setForm({
            studentId: data.student_id,
            campusLocation: data.campus_location,
            contactPreference: data.contact_preference
          });
          return;
        }

        setProfile(null);
        setForm((current) => ({
          ...current,
          studentId: session.user.user_metadata?.student_id ?? "",
          campusLocation: current.campusLocation
        }));
      } catch (fetchError) {
        setError(fetchError instanceof Error ? fetchError.message : "Failed to load profile.");
      } finally {
        setLoading(false);
      }
    })();
  }, [session]);

  const updateField = <K extends keyof ProfileFormState>(key: K, value: ProfileFormState[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const saveProfile = async (event: FormEvent) => {
    event.preventDefault();
    if (!supabase || !session) {
      return;
    }

    setSaving(true);
    setError(null);
    setMessage(null);

    const { data, error: requestError } = await supabase
      .from("users")
      .upsert(
        {
          id: session.user.id,
          student_id: form.studentId.trim(),
          campus_location: form.campusLocation.trim(),
          contact_preference: form.contactPreference
        },
        { onConflict: "id" }
      )
      .select("id, student_id, campus_location, contact_preference, created_at, updated_at")
      .single();

    setSaving(false);

    if (requestError) {
      setError(requestError.message);
      return;
    }

    setProfile(data as CampusProfile);
    setMessage("Profile saved successfully.");
  };

  return {
    profile,
    form,
    setForm,
    updateField,
    loading,
    saving,
    error,
    message,
    saveProfile
  };
}

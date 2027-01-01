import { supabase } from "@/data/supabase/client";

// Osebni podatki prijavljenega uporabnika iz tabele profiles.
// RLS dovoli branje in urejanje samo lastnega profila, baza pa
// sama očisti presledke in zavrne datum rojstva v prihodnosti.

export type UserProfile = {
  id: string;
  firstName: string;
  lastName: string;
  birthDate: string | null;
  avatarPath: string | null;
};

export type ProfileUpdate = {
  firstName: string;
  lastName: string;
  birthDate: string | null;
};

type ProfileRow = {
  id: string;
  first_name: string;
  last_name: string;
  birth_date: string | null;
  avatar_path: string | null;
};

const PROFILE_COLUMNS = "id, first_name, last_name, birth_date, avatar_path";

function toProfile(row: ProfileRow): UserProfile {
  return {
    id: row.id,
    firstName: row.first_name,
    lastName: row.last_name,
    birthDate: row.birth_date,
    avatarPath: row.avatar_path,
  };
}

async function getCurrentUserId(): Promise<string> {
  const { data, error } = await supabase.auth.getUser();

  if (error) throw error;
  if (!data.user) {
    throw Object.assign(new Error("NOT_AUTHENTICATED"), {
      code: "NOT_AUTHENTICATED",
    });
  }

  return data.user.id;
}

export const profileRepository = {
  async getMyProfile(): Promise<UserProfile> {
    const userId = await getCurrentUserId();

    const { data, error } = await supabase
      .from("profiles")
      .select(PROFILE_COLUMNS)
      .eq("id", userId)
      .maybeSingle();

    if (error) throw error;
    if (!data) {
      throw Object.assign(new Error("PROFILE_NOT_FOUND"), {
        code: "PROFILE_NOT_FOUND",
      });
    }

    return toProfile(data as ProfileRow);
  },

  async getTeamSearchPreference(): Promise<boolean> {
    const userId = await getCurrentUserId();

    const { data, error } = await supabase
      .from("profiles")
      .select("allow_team_search")
      .eq("id", userId)
      .maybeSingle();

    if (error) throw error;

    if (!data) {
      throw new Error("PROFILE_NOT_FOUND");
    }

    return data.allow_team_search;
  },

  async updateTeamSearchPreference(
    enabled: boolean,
  ): Promise<void> {
    const userId = await getCurrentUserId();

    const { data, error } = await supabase
      .from("profiles")
      .update({
        allow_team_search: enabled,
      })
      .eq("id", userId)
      .select("id")
      .maybeSingle();

    if (error) throw error;

    if (!data) {
      throw new Error("PROFILE_NOT_FOUND");
    }
  },

  async updateMyProfile(update: ProfileUpdate): Promise<UserProfile> {
    const userId = await getCurrentUserId();

    const { data, error } = await supabase
      .from("profiles")
      .update({
        first_name: update.firstName.trim(),
        last_name: update.lastName.trim(),
        birth_date: update.birthDate,
      })
      .eq("id", userId)
      .select(PROFILE_COLUMNS)
      .maybeSingle();

    if (error) throw error;
    if (!data) {
      throw Object.assign(new Error("PROFILE_NOT_FOUND"), {
        code: "PROFILE_NOT_FOUND",
      });
    }

    return toProfile(data as ProfileRow);
  },
};

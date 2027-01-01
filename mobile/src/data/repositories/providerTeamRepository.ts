import { supabase } from "@/data/supabase/client";
import type { Database } from "@/data/supabase/database.types";

import type {
    BusinessMemberRole,
    ProviderPermissions,
} from "./providerRepository";

export type TeamInvitationStatus =
    Database["public"]["Enums"]["business_invitation_status"];

export type TeamMember = {
    userId: string;
    firstName: string;
    lastName: string;
    email: string | null;
    role: BusinessMemberRole;
    permissions: ProviderPermissions;
    isActive: boolean;
    joinedAt: string;
    revokedAt: string | null;
    avatarUrl: string | null;
};

export type InvitableUser = {
    userId: string;
    firstName: string;
    lastName: string;
    avatarUrl: string | null;
};

export type SentTeamInvitation = {
    id: string;
    recipientUserId: string | null;
    email: string;
    status: TeamInvitationStatus;
    permissions: ProviderPermissions;
    createdAt: string;
    expiresAt: string;
    recipientName: string | null;
    avatarUrl: string | null;
};

export type ReceivedTeamInvitation = {
    id: string;
    businessId: string;
    businessName: string;
    businessLogoPath: string | null;
    status: TeamInvitationStatus;
    permissions: ProviderPermissions;
    createdAt: string;
    expiresAt: string;
};

export type InviteTeamMemberInput = {
    businessId: string;
    userId: string;
    permissions: ProviderPermissions;
};

export type UpdateTeamMemberInput = {
    businessId: string;
    userId: string;
    permissions: ProviderPermissions;
};

type PermissionRow = {
    can_manage_offers: boolean;
    can_manage_reservations: boolean;
    can_confirm_pickups: boolean;
    can_view_statistics: boolean;
    can_manage_team: boolean;
    can_view_audit_logs: boolean;
};

type TeamMemberRow =
    Database["public"]["Functions"]["list_business_members"]["Returns"][number];

type ReceivedInvitationRow =
    Database["public"]["Functions"]["get_my_team_invitations"]["Returns"][
        number
    ];

// Pretvorba pooblastil iz zaledne oblike.
function mapPermissions(
    row: PermissionRow,
): ProviderPermissions {
    return {
        canManageOffers: row.can_manage_offers,
        canManageReservations: row.can_manage_reservations,
        canConfirmPickups: row.can_confirm_pickups,
        canViewStatistics: row.can_view_statistics,
        canManageTeam: row.can_manage_team,
        canViewAuditLogs: row.can_view_audit_logs,
    };
}

// Pooblastila pretvorimo v parametre zalednih funkcij.
function mapPermissionParameters(
    permissions: ProviderPermissions,
) {
    return {
        p_can_manage_offers: permissions.canManageOffers,
        p_can_manage_reservations: permissions.canManageReservations,
        p_can_confirm_pickups: permissions.canConfirmPickups,
        p_can_view_statistics: permissions.canViewStatistics,
        p_can_manage_team: permissions.canManageTeam,
        p_can_view_audit_logs: permissions.canViewAuditLogs,
    };
}

function mapTeamMember(
    row: TeamMemberRow,
    avatarUrl: string | null = null,
): TeamMember {
    return {
        userId: row.user_id,
        firstName: row.first_name,
        lastName: row.last_name,
        email: row.email ?? null,
        role: row.role,
        permissions: mapPermissions(row),
        isActive: row.is_active,
        joinedAt: row.joined_at,
        revokedAt: row.revoked_at ?? null,
        avatarUrl,
    };
}

function mapReceivedInvitation(
    row: ReceivedInvitationRow,
): ReceivedTeamInvitation {
    return {
        id: row.invitation_id,
        businessId: row.business_id,
        businessName: row.business_name,
        businessLogoPath: row.business_logo_path ?? null,
        status: row.status,
        permissions: mapPermissions(row),
        createdAt: row.created_at,
        expiresAt: row.expires_at,
    };
}

// Napake zalednega sistema pretvorimo v razumljivo besedilo.
export function getTeamErrorMessage(error: unknown): string {
    const apiError = error as {
        message?: string;
    } | null;

    switch (apiError?.message) {
        case "NOT_AUTHENTICATED":
            return "Za nadaljevanje se moraš prijaviti.";

        case "FORBIDDEN":
            return "Za to dejanje nimaš ustreznih pooblastil.";

        case "BUSINESS_NOT_FOUND":
            return "Podjetje ni bilo najdeno.";

        case "USER_NOT_FOUND":
            return "Uporabnik ni bil najden ali še nima potrjenega računa.";

        case "ALREADY_MEMBER":
            return "Uporabnik je že član tega podjetja.";

        case "CANNOT_INVITE_SELF":
            return "Ne moreš povabiti samega sebe.";

        case "PERMISSION_ESCALATION":
            return "Ne moreš dodeliti pooblastil, ki jih sam nimaš.";

        case "MEMBER_NOT_FOUND":
            return "Član ekipe ne obstaja ali ni več aktiven.";

        case "CANNOT_MODIFY_OWNER":
            return "Pooblastil lastnika podjetja ni mogoče spreminjati.";

        case "INVITATION_NOT_FOUND":
            return "Povabilo ni bilo najdeno.";

        case "INVITATION_NOT_PENDING":
            return "Povabilo ni več aktivno.";

        case "INVITATION_EXPIRED":
            return "Povabilo je poteklo.";

        case "INVITATION_EMAIL_MISMATCH":
            return "Povabilo ni namenjeno temu uporabniškemu računu.";

        case "INVITATION_NO_LONGER_VALID":
            return "Povabilo ni več veljavno. Obrni se na podjetje.";

        case "VALIDATION_ERROR":
            return "Preveri vnesene podatke.";

        default:
            return "Pri obdelavi zahteve je prišlo do napake. Poskusi znova.";
    }
}

type TeamUserPreview = {
    firstName: string;
    lastName: string;
    avatarUrl: string | null;
};

// Pridobi samo tiste profile in fotografije,
// do katerih ima upravljavec dovoljen dostop.
async function getVisibleTeamProfiles(
    businessId: string,
    userIds: string[],
): Promise<Map<string, TeamUserPreview>> {
    const profiles = new Map<string, TeamUserPreview>();

    const uniqueIds = [...new Set(userIds)];

    // Zaledni sistem dovoljuje največ 50 profilov na zahtevo.
    for (let start = 0; start < uniqueIds.length; start += 50) {
        const ids = uniqueIds.slice(start, start + 50);

        try {
            const { data, error } = await supabase.rpc(
                "get_team_user_profiles",
                {
                    p_business_id: businessId,
                    p_user_ids: ids,
                },
            );

            if (error || !data) continue;

            const avatarPaths = [
                ...new Set(
                    data
                        .map((profile) => profile.avatar_path)
                        .filter(
                            (path): path is string => Boolean(path),
                        ),
                ),
            ];

            const signedUrls = new Map<string, string>();

            if (avatarPaths.length > 0) {
                try {
                    const { data: images } = await supabase.storage
                        .from("profile-avatars")
                        .createSignedUrls(avatarPaths, 600);

                    for (const image of images ?? []) {
                        if (image.path && image.signedUrl) {
                            signedUrls.set(
                                image.path,
                                image.signedUrl,
                            );
                        }
                    }
                } catch {
                    // Napaka pri fotografiji ne prepreči prikaza profila.
                }
            }

            for (const profile of data) {
                profiles.set(profile.user_id, {
                    firstName: profile.first_name,
                    lastName: profile.last_name,
                    avatarUrl: profile.avatar_path
                        ? signedUrls.get(profile.avatar_path) ?? null
                        : null,
                });
            }
        } catch {
            // Če profilov ni mogoče pridobiti,
            // še vedno prikažemo osnovne podatke ekipe.
        }
    }

    return profiles;
}

export const providerTeamRepository = {
    // Pridobi člane izbranega podjetja.
    async getMembers(businessId: string): Promise<TeamMember[]> {
        const { data, error } = await supabase.rpc(
            "list_business_members",
            {
                p_business_id: businessId,
            },
        );

        if (error) throw error;

        const members = data ?? [];

        const profiles = await getVisibleTeamProfiles(
            businessId,
            members.map((member) => member.user_id),
        );

        return members.map((member) =>
            mapTeamMember(
                member,
                profiles.get(member.user_id)?.avatarUrl ?? null,
            )
        );
    },

    // Iskanje registriranih uporabnikov, ki jih lahko povabimo.
    async searchUsers(
        businessId: string,
        query: string,
    ): Promise<InvitableUser[]> {
        const normalizedQuery = query.trim();

        if (normalizedQuery.length < 3) {
            return [];
        }

        const { data, error } = await supabase.rpc(
            "search_invitable_users",
            {
                p_business_id: businessId,
                p_query: normalizedQuery,
            },
        );

        if (error) throw error;

        const users = data ?? [];

        const profiles = await getVisibleTeamProfiles(
            businessId,
            users.map((user) => user.user_id),
        );

        return users.map((user) => ({
            userId: user.user_id,
            firstName: user.first_name,
            lastName: user.last_name,
            avatarUrl: profiles.get(user.user_id)?.avatarUrl ?? null,
        }));
    },

    // Povabilo izbranemu uporabniku z dodeljenimi pooblastili.
    async invite(input: InviteTeamMemberInput): Promise<string> {
        const { data, error } = await supabase.rpc(
            "invite_team_member",
            {
                p_business_id: input.businessId,
                p_user_id: input.userId,
                ...mapPermissionParameters(input.permissions),
            },
        );

        if (error) throw error;

        if (!data) {
            throw new Error("INVITATION_NOT_FOUND");
        }

        return data;
    },

    // Pregled poslanih povabil izbranega podjetja.
    async getSentInvitations(
        businessId: string,
    ): Promise<SentTeamInvitation[]> {
        const { data, error } = await supabase
            .from("business_invitations")
            .select(`
      id,
      recipient_user_id,
      email,
      status,
      can_manage_offers,
      can_manage_reservations,
      can_confirm_pickups,
      can_view_statistics,
      can_manage_team,
      can_view_audit_logs,
      created_at,
      expires_at
    `)
            .eq("business_id", businessId)
            .order("created_at", { ascending: false });

        if (error) throw error;

        const invitations = data ?? [];

        const profiles = await getVisibleTeamProfiles(
            businessId,
            invitations
                .map((invitation) => invitation.recipient_user_id)
                .filter((id): id is string => Boolean(id)),
        );

        return invitations.map((row) => {
            const profile = row.recipient_user_id
                ? profiles.get(row.recipient_user_id)
                : undefined;

            const recipientName = profile
                ? `${profile.firstName} ${profile.lastName}`.trim()
                : null;

            return {
                id: row.id,
                recipientUserId: row.recipient_user_id ?? null,
                recipientName: recipientName || null,
                avatarUrl: profile?.avatarUrl ?? null,
                email: row.email,

                status: row.status === "PENDING" &&
                        new Date(row.expires_at).getTime() <= Date.now()
                    ? "EXPIRED"
                    : row.status,

                permissions: mapPermissions(row),
                createdAt: row.created_at,
                expiresAt: row.expires_at,
            };
        });
    },

    // Preklic še nesprejetega povabila.
    async revokeInvitation(invitationId: string): Promise<void> {
        const { error } = await supabase.rpc(
            "revoke_invitation",
            {
                p_invitation_id: invitationId,
            },
        );

        if (error) throw error;
    },

    // Spreminjanje pooblastil aktivnega člana ekipe.
    async updatePermissions(
        input: UpdateTeamMemberInput,
    ): Promise<void> {
        const { error } = await supabase.rpc(
            "update_member_permissions",
            {
                p_business_id: input.businessId,
                p_user_id: input.userId,
                ...mapPermissionParameters(input.permissions),
            },
        );

        if (error) throw error;
    },

    // Odvzem poslovnega dostopa brez brisanja osebnega računa.
    async revokeMember(
        businessId: string,
        userId: string,
    ): Promise<void> {
        const { error } = await supabase.rpc(
            "revoke_member",
            {
                p_business_id: businessId,
                p_user_id: userId,
            },
        );

        if (error) throw error;
    },

    // Povabila, namenjena trenutno prijavljenemu uporabniku.
    async getReceivedInvitations(): Promise<ReceivedTeamInvitation[]> {
        const { data, error } = await supabase.rpc(
            "get_my_team_invitations",
        );

        if (error) throw error;

        return (data ?? []).map(mapReceivedInvitation);
    },

    // Sprejem ali zavrnitev povabila.
    async respondToInvitation(
        invitationId: string,
        accept: boolean,
    ): Promise<string> {
        const { data, error } = await supabase.rpc(
            "respond_to_team_invitation",
            {
                p_invitation_id: invitationId,
                p_accept: accept,
            },
        );

        if (error) throw error;

        if (!data) {
            throw new Error("INVITATION_NOT_FOUND");
        }

        return data;
    },
};

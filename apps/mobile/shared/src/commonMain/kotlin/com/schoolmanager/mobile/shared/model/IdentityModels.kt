package com.schoolmanager.mobile.shared.model

import kotlinx.serialization.Serializable

@Serializable
data class ApiErrorPayload(
    val code: String,
    val message: String,
)

@Serializable
data class ApiErrorResponse(
    val error: ApiErrorPayload,
)

@Serializable
data class LoginRequestBody(
    val email: String,
    val password: String,
    val clientType: String = "mobile",
)

@Serializable
data class RegisterRequestBody(
    val email: String,
    val password: String,
    val displayName: String,
    val clientType: String = "mobile",
)

@Serializable
data class SessionInfo(
    val id: String,
    val audience: String,
    val expiresAt: String,
)

@Serializable
data class AccountSummary(
    val id: String,
    val email: String,
    val displayName: String,
    val status: String,
)

@Serializable
data class PlatformAccessInfo(
    val roles: List<String> = emptyList(),
    val permissions: List<String> = emptyList(),
)

@Serializable
data class InstitutionSummary(
    val id: String,
    val slug: String,
    val name: String,
    val status: String,
)

@Serializable
data class MembershipView(
    val membershipId: String,
    val institution: InstitutionSummary,
    val localAlias: String? = null,
    val status: String,
    val roles: List<String> = emptyList(),
    val permissions: List<String> = emptyList(),
)

@Serializable
data class MeProfileResponse(
    val catalogVersion: String,
    val session: SessionInfo,
    val account: AccountSummary,
    val platform: PlatformAccessInfo,
    val memberships: List<MembershipView> = emptyList(),
    val accessToken: String? = null,
)

@Serializable
data class PublicInstitutionsResponse(
    val institutions: List<InstitutionSummary> = emptyList(),
)

@Serializable
data class CreateMembershipRequestBody(
    val institutionId: String,
    val requestedRoleKey: String,
    val localAlias: String? = null,
    val note: String? = null,
)

@Serializable
data class UserMembershipRequestView(
    val id: String,
    val institution: InstitutionSummary,
    val requestedRoleKey: String,
    val localAlias: String? = null,
    val note: String? = null,
    val status: String,
    val reviewedAt: String? = null,
    val rejectionReason: String? = null,
    val createdAt: String,
    val updatedAt: String,
)

@Serializable
data class UserMembershipRequestsResponse(
    val requests: List<UserMembershipRequestView> = emptyList(),
)

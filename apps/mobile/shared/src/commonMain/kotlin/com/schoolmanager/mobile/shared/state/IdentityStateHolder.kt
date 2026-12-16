package com.schoolmanager.mobile.shared.state

import com.schoolmanager.mobile.shared.i18n.MobileLocale
import com.schoolmanager.mobile.shared.model.CreateMembershipRequestBody
import com.schoolmanager.mobile.shared.model.InstitutionSummary
import com.schoolmanager.mobile.shared.model.MeProfileResponse
import com.schoolmanager.mobile.shared.model.MembershipView
import com.schoolmanager.mobile.shared.model.UserMembershipRequestView
import com.schoolmanager.mobile.shared.network.IdentityApiClient
import com.schoolmanager.mobile.shared.network.IdentityApiException
import com.schoolmanager.mobile.shared.storage.TokenStore
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update

data class IdentityUiState(
    val locale: MobileLocale = MobileLocale.IT,
    val bootstrapping: Boolean = true,
    val busy: Boolean = false,
    val profile: MeProfileResponse? = null,
    val selectedInstitutionId: String? = null,
    val publicInstitutions: List<InstitutionSummary> = emptyList(),
    val myRequests: List<UserMembershipRequestView> = emptyList(),
    val errorCode: String? = null,
    val noticeKey: String? = null,
) {
    val selectedMembership: MembershipView?
        get() = profile?.memberships?.firstOrNull { it.institution.id == selectedInstitutionId }
            ?: profile?.memberships?.firstOrNull()
}

class IdentityStateHolder(
    private val api: IdentityApiClient,
    private val tokenStore: TokenStore,
    initialLocale: MobileLocale = MobileLocale.IT,
) {
    private val _state = MutableStateFlow(IdentityUiState(locale = initialLocale))
    val state: StateFlow<IdentityUiState> = _state.asStateFlow()

    fun setLocale(locale: MobileLocale) {
        _state.update { it.copy(locale = locale) }
    }

    fun clearFeedback() {
        _state.update { it.copy(errorCode = null, noticeKey = null) }
    }

    fun selectInstitution(institutionId: String) {
        _state.update { it.copy(selectedInstitutionId = institutionId) }
    }

    suspend fun bootstrap() {
        _state.update { it.copy(bootstrapping = true, errorCode = null) }
        val token = tokenStore.getToken()
        if (token.isNullOrBlank()) {
            _state.update { it.copy(bootstrapping = false, profile = null) }
            return
        }

        try {
            val profile = api.getMe(token)
            val publicInsts = api.listPublicInstitutions()
            val requests = api.listMyMembershipRequests(token)
            _state.update { current ->
                current.copy(
                    bootstrapping = false,
                    profile = profile,
                    selectedInstitutionId = resolveSelectedInstitutionId(
                        current.selectedInstitutionId,
                        profile,
                    ),
                    publicInstitutions = publicInsts,
                    myRequests = requests,
                )
            }
        } catch (ex: IdentityApiException) {
            if (ex.statusCode == 401 || ex.statusCode == 403) {
                tokenStore.clearToken()
            }
            _state.update {
                it.copy(
                    bootstrapping = false,
                    profile = null,
                    selectedInstitutionId = null,
                    myRequests = emptyList(),
                )
            }
        }
    }

    suspend fun login(email: String, password: String) {
        _state.update { it.copy(busy = true, errorCode = null, noticeKey = null) }
        try {
            val profile = api.login(email = email, password = password)
            val token = profile.accessToken
                ?: throw IdentityApiException(500, "INTERNAL_SERVER_ERROR", "Missing mobile access token")
            tokenStore.saveToken(token)
            val publicInsts = api.listPublicInstitutions()
            val requests = api.listMyMembershipRequests(token)
            _state.update {
                it.copy(
                    busy = false,
                    profile = profile,
                    selectedInstitutionId = profile.memberships.firstOrNull()?.institution?.id,
                    publicInstitutions = publicInsts,
                    myRequests = requests,
                )
            }
        } catch (ex: IdentityApiException) {
            _state.update { it.copy(busy = false, errorCode = ex.errorCode) }
        }
    }

    suspend fun register(email: String, password: String, displayName: String) {
        _state.update { it.copy(busy = true, errorCode = null, noticeKey = null) }
        try {
            val profile = api.register(
                email = email,
                password = password,
                displayName = displayName,
            )
            val token = profile.accessToken
                ?: throw IdentityApiException(500, "INTERNAL_SERVER_ERROR", "Missing mobile access token")
            tokenStore.saveToken(token)
            val publicInsts = api.listPublicInstitutions()
            val requests = api.listMyMembershipRequests(token)
            _state.update {
                it.copy(
                    busy = false,
                    profile = profile,
                    selectedInstitutionId = profile.memberships.firstOrNull()?.institution?.id,
                    publicInstitutions = publicInsts,
                    myRequests = requests,
                )
            }
        } catch (ex: IdentityApiException) {
            _state.update { it.copy(busy = false, errorCode = ex.errorCode) }
        }
    }

    suspend fun refresh() {
        val token = tokenStore.getToken() ?: return
        _state.update { it.copy(busy = true, errorCode = null) }
        try {
            val profile = api.getMe(token)
            val publicInsts = api.listPublicInstitutions()
            val requests = api.listMyMembershipRequests(token)
            _state.update { current ->
                current.copy(
                    busy = false,
                    profile = profile,
                    selectedInstitutionId = resolveSelectedInstitutionId(
                        current.selectedInstitutionId,
                        profile,
                    ),
                    publicInstitutions = publicInsts,
                    myRequests = requests,
                )
            }
        } catch (ex: IdentityApiException) {
            if (ex.statusCode == 401) {
                tokenStore.clearToken()
                _state.update {
                    it.copy(
                        busy = false,
                        profile = null,
                        selectedInstitutionId = null,
                        myRequests = emptyList(),
                        errorCode = ex.errorCode,
                    )
                }
            } else {
                _state.update { it.copy(busy = false, errorCode = ex.errorCode) }
            }
        }
    }

    suspend fun submitMembershipRequest(
        institutionId: String,
        requestedRoleKey: String,
        localAlias: String?,
        note: String?,
    ) {
        val token = tokenStore.getToken() ?: return
        _state.update { it.copy(busy = true, errorCode = null, noticeKey = null) }
        try {
            api.createMembershipRequest(
                token = token,
                body = CreateMembershipRequestBody(
                    institutionId = institutionId,
                    requestedRoleKey = requestedRoleKey,
                    localAlias = localAlias?.trim()?.ifEmpty { null },
                    note = note?.trim()?.ifEmpty { null },
                ),
            )
            val requests = api.listMyMembershipRequests(token)
            _state.update {
                it.copy(
                    busy = false,
                    myRequests = requests,
                    noticeKey = "requests.submittedSuccess",
                )
            }
        } catch (ex: IdentityApiException) {
            _state.update { it.copy(busy = false, errorCode = ex.errorCode) }
        }
    }

    suspend fun cancelMembershipRequest(requestId: String) {
        val token = tokenStore.getToken() ?: return
        _state.update { it.copy(busy = true, errorCode = null, noticeKey = null) }
        try {
            api.cancelMembershipRequest(token = token, requestId = requestId)
            val requests = api.listMyMembershipRequests(token)
            _state.update {
                it.copy(
                    busy = false,
                    myRequests = requests,
                    noticeKey = "requests.cancelledSuccess",
                )
            }
        } catch (ex: IdentityApiException) {
            _state.update { it.copy(busy = false, errorCode = ex.errorCode) }
        }
    }

    suspend fun logout() {
        val token = tokenStore.getToken()
        _state.update { it.copy(busy = true, errorCode = null, noticeKey = null) }
        if (!token.isNullOrBlank()) {
            runCatching { api.logout(token) }
        }
        tokenStore.clearToken()
        _state.update {
            it.copy(
                busy = false,
                profile = null,
                selectedInstitutionId = null,
                myRequests = emptyList(),
            )
        }
    }

    private fun resolveSelectedInstitutionId(
        previous: String?,
        profile: MeProfileResponse,
    ): String? {
        if (previous != null && profile.memberships.any { it.institution.id == previous }) {
            return previous
        }
        return profile.memberships.firstOrNull()?.institution?.id
    }
}

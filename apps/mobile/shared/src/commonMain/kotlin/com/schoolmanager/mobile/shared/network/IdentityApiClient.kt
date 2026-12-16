package com.schoolmanager.mobile.shared.network

import com.schoolmanager.mobile.shared.model.ApiErrorResponse
import com.schoolmanager.mobile.shared.model.CreateMembershipRequestBody
import com.schoolmanager.mobile.shared.model.InstitutionSummary
import com.schoolmanager.mobile.shared.model.LoginRequestBody
import com.schoolmanager.mobile.shared.model.MeProfileResponse
import com.schoolmanager.mobile.shared.model.MembershipView
import com.schoolmanager.mobile.shared.model.PublicInstitutionsResponse
import com.schoolmanager.mobile.shared.model.RegisterRequestBody
import com.schoolmanager.mobile.shared.model.UserMembershipRequestView
import com.schoolmanager.mobile.shared.model.UserMembershipRequestsResponse
import io.ktor.client.HttpClient
import io.ktor.client.call.body
import io.ktor.client.engine.HttpClientEngine
import io.ktor.client.plugins.contentnegotiation.ContentNegotiation
import io.ktor.client.request.HttpRequestBuilder
import io.ktor.client.request.delete
import io.ktor.client.request.get
import io.ktor.client.request.header
import io.ktor.client.request.post
import io.ktor.client.request.setBody
import io.ktor.client.statement.HttpResponse
import io.ktor.client.statement.bodyAsText
import io.ktor.http.ContentType
import io.ktor.http.HttpHeaders
import io.ktor.http.contentType
import io.ktor.http.isSuccess
import io.ktor.serialization.kotlinx.json.json
import kotlinx.serialization.json.Json

class IdentityApiException(
    val statusCode: Int,
    val errorCode: String,
    override val message: String,
) : Exception(message)

class IdentityApiClient(
    baseUrl: String,
    engine: HttpClientEngine,
) {
    private val normalizedBaseUrl = baseUrl.trimEnd('/')

    private val jsonConfig = Json {
        ignoreUnknownKeys = true
        encodeDefaults = true
        explicitNulls = false
    }

    private val httpClient = HttpClient(engine) {
        install(ContentNegotiation) {
            json(jsonConfig)
        }
    }

    suspend fun login(email: String, password: String): MeProfileResponse {
        val response = executeRequest {
            httpClient.post("$normalizedBaseUrl/auth/login") {
                contentType(ContentType.Application.Json)
                setBody(LoginRequestBody(email = email.trim(), password = password, clientType = "mobile"))
            }
        }
        return decodeOrThrow(response)
    }

    suspend fun register(
        email: String,
        password: String,
        displayName: String,
    ): MeProfileResponse {
        val response = executeRequest {
            httpClient.post("$normalizedBaseUrl/auth/register") {
                contentType(ContentType.Application.Json)
                setBody(
                    RegisterRequestBody(
                        email = email.trim(),
                        password = password,
                        displayName = displayName.trim(),
                        clientType = "mobile",
                    ),
                )
            }
        }
        return decodeOrThrow(response)
    }

    suspend fun logout(token: String) {
        val response = executeRequest {
            httpClient.post("$normalizedBaseUrl/auth/logout") {
                bearerAuth(token)
            }
        }
        ensureSuccessOrThrow(response)
    }

    suspend fun getMe(token: String): MeProfileResponse {
        val response = executeRequest {
            httpClient.get("$normalizedBaseUrl/me") {
                bearerAuth(token)
            }
        }
        return decodeOrThrow(response)
    }

    suspend fun getMyMembership(token: String, institutionId: String): MembershipView {
        val response = executeRequest {
            httpClient.get("$normalizedBaseUrl/me/memberships/$institutionId") {
                bearerAuth(token)
            }
        }
        return decodeOrThrow(response)
    }

    suspend fun listPublicInstitutions(): List<InstitutionSummary> {
        val response = executeRequest {
            httpClient.get("$normalizedBaseUrl/institutions/public")
        }
        val body: PublicInstitutionsResponse = decodeOrThrow(response)
        return body.institutions
    }

    suspend fun listMyMembershipRequests(token: String): List<UserMembershipRequestView> {
        val response = executeRequest {
            httpClient.get("$normalizedBaseUrl/me/membership-requests") {
                bearerAuth(token)
            }
        }
        val body: UserMembershipRequestsResponse = decodeOrThrow(response)
        return body.requests
    }

    suspend fun createMembershipRequest(
        token: String,
        body: CreateMembershipRequestBody,
    ): UserMembershipRequestView {
        val response = executeRequest {
            httpClient.post("$normalizedBaseUrl/me/membership-requests") {
                bearerAuth(token)
                contentType(ContentType.Application.Json)
                setBody(body)
            }
        }
        return decodeOrThrow(response)
    }

    suspend fun cancelMembershipRequest(token: String, requestId: String) {
        val response = executeRequest {
            httpClient.delete("$normalizedBaseUrl/me/membership-requests/$requestId") {
                bearerAuth(token)
            }
        }
        ensureSuccessOrThrow(response)
    }

    fun close() {
        httpClient.close()
    }

    private fun HttpRequestBuilder.bearerAuth(token: String) {
        header(HttpHeaders.Authorization, "Bearer $token")
    }

    private suspend fun executeRequest(block: suspend () -> HttpResponse): HttpResponse {
        return try {
            block()
        } catch (ex: IdentityApiException) {
            throw ex
        } catch (ex: Exception) {
            throw IdentityApiException(
                statusCode = 0,
                errorCode = "NETWORK_ERROR",
                message = ex.message ?: "Network error",
            )
        }
    }

    private suspend inline fun <reified T> decodeOrThrow(response: HttpResponse): T {
        ensureSuccessOrThrow(response)
        return response.body()
    }

    private suspend fun ensureSuccessOrThrow(response: HttpResponse) {
        if (response.status.isSuccess()) return
        val rawBody = runCatching { response.bodyAsText() }.getOrNull().orEmpty()
        val parsed = runCatching {
            jsonConfig.decodeFromString<ApiErrorResponse>(rawBody)
        }.getOrNull()

        throw IdentityApiException(
            statusCode = response.status.value,
            errorCode = parsed?.error?.code ?: "INTERNAL_SERVER_ERROR",
            message = parsed?.error?.message ?: "HTTP ${response.status.value}",
        )
    }
}

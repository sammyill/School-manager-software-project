package com.schoolmanager.mobile.shared.state

import com.schoolmanager.mobile.shared.i18n.MobileLocale
import com.schoolmanager.mobile.shared.network.IdentityApiClient
import com.schoolmanager.mobile.shared.storage.InMemoryTokenStore
import io.ktor.client.engine.mock.MockEngine
import io.ktor.client.engine.mock.respond
import io.ktor.http.HttpHeaders
import io.ktor.http.HttpMethod
import io.ktor.http.HttpStatusCode
import io.ktor.http.headersOf
import kotlinx.coroutines.test.runTest
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNotNull
import kotlin.test.assertNull

class IdentityStateHolderTest {
    private val jsonHeaders = headersOf(HttpHeaders.ContentType, "application/json")

    @Test
    fun loginPersistsTokenSupportsInstitutionSwitchingAndLogoutClearsToken() = runTest {
        val engine = MockEngine { request ->
            when {
                request.url.encodedPath == "/api/v1/auth/login" -> respond(
                    content = """
                        {
                          "catalogVersion": "2026-12-pilot-v1",
                          "session": { "id": "sess-1", "audience": "mobile", "expiresAt": "2026-12-17T00:00:00.000Z" },
                          "account": { "id": "acc-multi", "email": "multi.member@dev.schoolmanager.local", "displayName": "Marco Rossi", "status": "ACTIVE" },
                          "platform": { "roles": [], "permissions": [] },
                          "memberships": [
                            {
                              "membershipId": "mem-smart",
                              "institution": { "id": "inst-smart", "slug": "its-smart-academy", "name": "ITS Smart Academy", "status": "ACTIVE" },
                              "localAlias": "Prof. Rossi",
                              "status": "ACTIVE",
                              "roles": ["teacher"],
                              "permissions": ["organization.membership.read_self"]
                            },
                            {
                              "membershipId": "mem-turismo",
                              "institution": { "id": "inst-turismo", "slug": "its-turismo-marche", "name": "ITS Turismo Marche", "status": "ACTIVE" },
                              "localAlias": "M. Rossi (Studente)",
                              "status": "ACTIVE",
                              "roles": ["student"],
                              "permissions": ["organization.membership.read_self"]
                            }
                          ],
                          "accessToken": "tok-multi-1"
                        }
                    """.trimIndent(),
                    status = HttpStatusCode.OK,
                    headers = jsonHeaders,
                )
                request.url.encodedPath == "/api/v1/institutions/public" -> respond(
                    content = """{"institutions":[{"id":"inst-smart","slug":"its-smart-academy","name":"ITS Smart Academy","status":"ACTIVE"}]}""",
                    status = HttpStatusCode.OK,
                    headers = jsonHeaders,
                )
                request.url.encodedPath == "/api/v1/me/membership-requests" && request.method == HttpMethod.Get -> respond(
                    content = """{"requests":[]}""",
                    status = HttpStatusCode.OK,
                    headers = jsonHeaders,
                )
                request.url.encodedPath == "/api/v1/auth/logout" -> respond(
                    content = "",
                    status = HttpStatusCode.NoContent,
                )
                else -> respond(content = "{}", status = HttpStatusCode.NotFound, headers = jsonHeaders)
            }
        }

        val tokenStore = InMemoryTokenStore()
        val api = IdentityApiClient("http://10.0.2.2:3000/api/v1", engine)
        val holder = IdentityStateHolder(api, tokenStore, initialLocale = MobileLocale.IT)

        holder.login("multi.member@dev.schoolmanager.local", "school-dev-2026!")

        assertEquals("tok-multi-1", tokenStore.getToken())
        assertEquals("Prof. Rossi", holder.state.value.selectedMembership?.localAlias)
        assertEquals(listOf("teacher"), holder.state.value.selectedMembership?.roles)

        holder.selectInstitution("inst-turismo")
        assertEquals("M. Rossi (Studente)", holder.state.value.selectedMembership?.localAlias)
        assertEquals(listOf("student"), holder.state.value.selectedMembership?.roles)

        holder.logout()
        assertNull(tokenStore.getToken())
        assertNull(holder.state.value.profile)
        api.close()
    }

    @Test
    fun registerStartsWithZeroMembershipsAndSubmitsThenCancelsRequest() = runTest {
        var hasPendingRequest = false
        val engine = MockEngine { request ->
            when {
                request.url.encodedPath == "/api/v1/auth/register" -> respond(
                    content = """
                        {
                          "catalogVersion": "2026-12-pilot-v1",
                          "session": { "id": "sess-reg", "audience": "mobile", "expiresAt": "2026-12-17T00:00:00.000Z" },
                          "account": { "id": "acc-new", "email": "new@example.org", "displayName": "Chiara Ferrari", "status": "ACTIVE" },
                          "platform": { "roles": [], "permissions": [] },
                          "memberships": [],
                          "accessToken": "tok-new-1"
                        }
                    """.trimIndent(),
                    status = HttpStatusCode.Created,
                    headers = jsonHeaders,
                )
                request.url.encodedPath == "/api/v1/institutions/public" -> respond(
                    content = """{"institutions":[{"id":"inst-smart","slug":"its-smart-academy","name":"ITS Smart Academy","status":"ACTIVE"}]}""",
                    status = HttpStatusCode.OK,
                    headers = jsonHeaders,
                )
                request.url.encodedPath == "/api/v1/me/membership-requests" && request.method == HttpMethod.Post -> {
                    hasPendingRequest = true
                    respond(
                        content = """
                            {
                              "id": "req-1",
                              "institution": { "id": "inst-smart", "slug": "its-smart-academy", "name": "ITS Smart Academy", "status": "ACTIVE" },
                              "requestedRoleKey": "student",
                              "localAlias": "C. Ferrari",
                              "note": null,
                              "status": "PENDING",
                              "reviewedAt": null,
                              "rejectionReason": null,
                              "createdAt": "2026-12-16T10:00:00.000Z",
                              "updatedAt": "2026-12-16T10:00:00.000Z"
                            }
                        """.trimIndent(),
                        status = HttpStatusCode.Created,
                        headers = jsonHeaders,
                    )
                }
                request.url.encodedPath == "/api/v1/me/membership-requests/req-1" && request.method == HttpMethod.Delete -> {
                    hasPendingRequest = false
                    respond(content = "", status = HttpStatusCode.NoContent)
                }
                request.url.encodedPath == "/api/v1/me/membership-requests" && request.method == HttpMethod.Get -> respond(
                    content = if (hasPendingRequest) {
                        """{"requests":[{"id":"req-1","institution":{"id":"inst-smart","slug":"its-smart-academy","name":"ITS Smart Academy","status":"ACTIVE"},"requestedRoleKey":"student","localAlias":"C. Ferrari","note":null,"status":"PENDING","reviewedAt":null,"rejectionReason":null,"createdAt":"2026-12-16T10:00:00.000Z","updatedAt":"2026-12-16T10:00:00.000Z"}]}"""
                    } else {
                        """{"requests":[]}"""
                    },
                    status = HttpStatusCode.OK,
                    headers = jsonHeaders,
                )
                else -> respond(content = "{}", status = HttpStatusCode.NotFound, headers = jsonHeaders)
            }
        }

        val tokenStore = InMemoryTokenStore()
        val api = IdentityApiClient("http://10.0.2.2:3000/api/v1", engine)
        val holder = IdentityStateHolder(api, tokenStore, initialLocale = MobileLocale.EN)

        holder.register("new@example.org", "SecurePass2026!", "Chiara Ferrari")
        assertNotNull(holder.state.value.profile)
        assertEquals(0, holder.state.value.profile?.memberships?.size)

        holder.submitMembershipRequest("inst-smart", "student", "C. Ferrari", null)
        assertEquals(1, holder.state.value.myRequests.size)
        assertEquals("requests.submittedSuccess", holder.state.value.noticeKey)

        holder.cancelMembershipRequest("req-1")
        assertEquals(0, holder.state.value.myRequests.size)
        assertEquals("requests.cancelledSuccess", holder.state.value.noticeKey)
        api.close()
    }
}

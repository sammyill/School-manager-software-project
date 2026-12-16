package com.schoolmanager.mobile.shared.network

import io.ktor.client.engine.mock.MockEngine
import io.ktor.client.engine.mock.respond
import io.ktor.http.HttpHeaders
import io.ktor.http.HttpMethod
import io.ktor.http.HttpStatusCode
import io.ktor.http.content.TextContent
import io.ktor.http.headersOf
import kotlinx.coroutines.test.runTest
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFailsWith
import kotlin.test.assertTrue

class IdentityApiClientTest {
    private val jsonHeaders = headersOf(HttpHeaders.ContentType, "application/json")

    @Test
    fun loginSendsMobileClientTypeAndParsesProfileWithAccessToken() = runTest {
        var capturedBody = ""
        val engine = MockEngine { request ->
            assertEquals(HttpMethod.Post, request.method)
            assertEquals("/api/v1/auth/login", request.url.encodedPath)
            capturedBody = (request.body as TextContent).text
            respond(
                content = """
                    {
                      "catalogVersion": "2026-12-pilot-v1",
                      "session": { "id": "sess-1", "audience": "mobile", "expiresAt": "2026-12-17T00:00:00.000Z" },
                      "account": { "id": "acc-1", "email": "multi.member@dev.schoolmanager.local", "displayName": "Marco Rossi", "status": "ACTIVE" },
                      "platform": { "roles": [], "permissions": [] },
                      "memberships": [
                        {
                          "membershipId": "mem-1",
                          "institution": { "id": "inst-smart", "slug": "its-smart-academy", "name": "ITS Smart Academy", "status": "ACTIVE" },
                          "localAlias": "Prof. Rossi",
                          "status": "ACTIVE",
                          "roles": ["teacher"],
                          "permissions": ["organization.membership.read_self"]
                        }
                      ],
                      "accessToken": "opaque-mobile-token-123"
                    }
                """.trimIndent(),
                status = HttpStatusCode.OK,
                headers = jsonHeaders,
            )
        }

        val client = IdentityApiClient("http://10.0.2.2:3000/api/v1", engine)
        val profile = client.login("multi.member@dev.schoolmanager.local", "school-dev-2026!")

        assertTrue(capturedBody.contains("\"clientType\":\"mobile\""))
        assertEquals("opaque-mobile-token-123", profile.accessToken)
        assertEquals("ITS Smart Academy", profile.memberships.single().institution.name)
        assertEquals("Prof. Rossi", profile.memberships.single().localAlias)
        assertEquals(listOf("teacher"), profile.memberships.single().roles)
        client.close()
    }

    @Test
    fun authenticatedCallAttachesBearerHeaderAndParsesStructuredApiErrors() = runTest {
        val engine = MockEngine { request ->
            assertEquals("Bearer secret-token", request.headers[HttpHeaders.Authorization])
            respond(
                content = """
                    {
                      "error": {
                        "code": "INSTITUTION_ACCESS_DENIED",
                        "message": "You do not have access to this institution."
                      }
                    }
                """.trimIndent(),
                status = HttpStatusCode.Forbidden,
                headers = jsonHeaders,
            )
        }

        val client = IdentityApiClient("http://10.0.2.2:3000/api/v1", engine)
        val ex = assertFailsWith<IdentityApiException> {
            client.getMyMembership("secret-token", "inst-other")
        }

        assertEquals(403, ex.statusCode)
        assertEquals("INSTITUTION_ACCESS_DENIED", ex.errorCode)
        client.close()
    }

    @Test
    fun logoutHandles204NoContent() = runTest {
        val engine = MockEngine { request ->
            assertEquals("Bearer token-abc", request.headers[HttpHeaders.Authorization])
            respond(content = "", status = HttpStatusCode.NoContent)
        }

        val client = IdentityApiClient("http://10.0.2.2:3000/api/v1", engine)
        client.logout("token-abc")
        client.close()
    }
}

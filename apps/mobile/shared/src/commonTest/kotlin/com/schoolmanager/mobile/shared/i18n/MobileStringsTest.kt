package com.schoolmanager.mobile.shared.i18n

import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNotEquals
import kotlin.test.assertTrue

class MobileStringsTest {
    private val expectedErrorCodes = listOf(
        "VALIDATION_ERROR",
        "INVALID_CREDENTIALS",
        "ACCOUNT_SUSPENDED",
        "FIXTURE_AUTH_DISABLED",
        "UNAUTHENTICATED",
        "SESSION_EXPIRED",
        "SESSION_AUDIENCE_MISMATCH",
        "PLATFORM_ROLE_REQUIRED",
        "INSTITUTION_ACCESS_DENIED",
        "INSTITUTION_SCOPE_REQUIRED",
        "MEMBERSHIP_SUSPENDED",
        "EMAIL_ALREADY_EXISTS",
        "INSTITUTION_SLUG_CONFLICT",
        "INSTITUTION_SUSPENDED",
        "ROLE_ALREADY_ASSIGNED",
        "DUPLICATE_PENDING_REQUEST",
        "REQUEST_NOT_PENDING",
        "LAST_SYSTEM_ADMIN_GUARD",
        "LAST_INSTITUTION_ADMIN_GUARD",
        "ACCOUNT_PROVISIONING_DETAILS_REQUIRED",
        "NOT_FOUND",
        "INTERNAL_SERVER_ERROR",
        "NETWORK_ERROR",
    )

    @Test
    fun italianAndEnglishDictionariesHaveIdenticalNonEmptyKeys() {
        val itDict = MobileStrings.dictionaryFor(MobileLocale.IT)
        val enDict = MobileStrings.dictionaryFor(MobileLocale.EN)

        assertEquals(enDict.keys.sorted(), itDict.keys.sorted())
        for ((key, value) in itDict) {
            assertTrue(value.isNotBlank(), "Empty Italian translation for $key")
        }
        for ((key, value) in enDict) {
            assertTrue(value.isNotBlank(), "Empty English translation for $key")
        }
    }

    @Test
    fun allOpenApiErrorCodesMapToLocalizedMessages() {
        val fallbackIt = MobileStrings.errorMessage(MobileLocale.IT, "INTERNAL_SERVER_ERROR")
        val fallbackEn = MobileStrings.errorMessage(MobileLocale.EN, "INTERNAL_SERVER_ERROR")

        for (code in expectedErrorCodes) {
            val itMsg = MobileStrings.errorMessage(MobileLocale.IT, code)
            val enMsg = MobileStrings.errorMessage(MobileLocale.EN, code)
            assertTrue(itMsg.isNotBlank())
            assertTrue(enMsg.isNotBlank())
            if (code != "INTERNAL_SERVER_ERROR") {
                assertNotEquals(fallbackIt, itMsg, "Missing Italian mapping for $code")
                assertNotEquals(fallbackEn, enMsg, "Missing English mapping for $code")
            }
        }
    }

    @Test
    fun roleAndStatusLabelsTranslateCleanly() {
        assertEquals("Docente", MobileStrings.roleLabel(MobileLocale.IT, "teacher"))
        assertEquals("Teacher", MobileStrings.roleLabel(MobileLocale.EN, "teacher"))
        assertEquals("In attesa", MobileStrings.statusLabel(MobileLocale.IT, "PENDING"))
        assertEquals("Pending", MobileStrings.statusLabel(MobileLocale.EN, "PENDING"))
    }
}

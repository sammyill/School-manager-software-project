package com.schoolmanager.mobile.android

import android.content.Context
import com.schoolmanager.mobile.android.storage.AndroidKeystoreTokenStore
import com.schoolmanager.mobile.shared.i18n.MobileLocale
import com.schoolmanager.mobile.shared.network.IdentityApiClient
import com.schoolmanager.mobile.shared.state.IdentityStateHolder
import io.ktor.client.engine.okhttp.OkHttp
import java.util.Locale

/**
 * Simple manual dependency wiring for the Android app (no DI codegen boilerplate).
 */
class AppContainer(context: Context) {
    val apiClient = IdentityApiClient(
        baseUrl = BuildConfig.API_BASE_URL,
        engine = OkHttp.create(),
    )

    val tokenStore = AndroidKeystoreTokenStore(context.applicationContext)

    private val defaultLocale =
        if (Locale.getDefault().language.equals("en", ignoreCase = true)) {
            MobileLocale.EN
        } else {
            MobileLocale.IT
        }

    val stateHolder = IdentityStateHolder(
        api = apiClient,
        tokenStore = tokenStore,
        initialLocale = defaultLocale,
    )
}

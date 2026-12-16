package com.schoolmanager.mobile.android

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import com.schoolmanager.mobile.android.ui.AuthScreen
import com.schoolmanager.mobile.android.ui.HomeScreen
import kotlinx.coroutines.launch

class MainActivity : ComponentActivity() {
    private lateinit var container: AppContainer

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        container = AppContainer(this)

        setContent {
            MaterialTheme {
                Surface(modifier = Modifier.fillMaxSize()) {
                    val state by container.stateHolder.state.collectAsState()
                    val scope = rememberCoroutineScope()

                    LaunchedEffect(Unit) {
                        container.stateHolder.bootstrap()
                    }

                    when {
                        state.bootstrapping -> {
                            Box(
                                modifier = Modifier.fillMaxSize(),
                                contentAlignment = Alignment.Center,
                            ) {
                                CircularProgressIndicator()
                            }
                        }

                        state.profile == null -> {
                            AuthScreen(
                                state = state,
                                onLocaleChange = container.stateHolder::setLocale,
                                onClearFeedback = container.stateHolder::clearFeedback,
                                onLogin = { email, password ->
                                    scope.launch { container.stateHolder.login(email, password) }
                                },
                                onRegister = { email, password, displayName ->
                                    scope.launch {
                                        container.stateHolder.register(email, password, displayName)
                                    }
                                },
                            )
                        }

                        else -> {
                            HomeScreen(
                                state = state,
                                onLocaleChange = container.stateHolder::setLocale,
                                onSelectInstitution = container.stateHolder::selectInstitution,
                                onRefresh = {
                                    scope.launch { container.stateHolder.refresh() }
                                },
                                onSubmitRequest = { instId, roleKey, alias, note ->
                                    scope.launch {
                                        container.stateHolder.submitMembershipRequest(
                                            instId,
                                            roleKey,
                                            alias,
                                            note,
                                        )
                                    }
                                },
                                onCancelRequest = { reqId ->
                                    scope.launch {
                                        container.stateHolder.cancelMembershipRequest(reqId)
                                    }
                                },
                                onSignOut = {
                                    scope.launch { container.stateHolder.logout() }
                                },
                            )
                        }
                    }
                }
            }
        }
    }

    override fun onDestroy() {
        super.onDestroy()
        if (::container.isInitialized) {
            container.apiClient.close()
        }
    }
}

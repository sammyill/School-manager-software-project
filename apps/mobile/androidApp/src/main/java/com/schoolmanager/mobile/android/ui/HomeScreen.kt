package com.schoolmanager.mobile.android.ui

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TopAppBar
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.schoolmanager.mobile.shared.i18n.MobileLocale
import com.schoolmanager.mobile.shared.i18n.MobileStrings
import com.schoolmanager.mobile.shared.state.IdentityUiState

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun HomeScreen(
    state: IdentityUiState,
    onLocaleChange: (MobileLocale) -> Unit,
    onSelectInstitution: (String) -> Unit,
    onRefresh: () -> Unit,
    onSubmitRequest: (institutionId: String, roleKey: String, localAlias: String?, note: String?) -> Unit,
    onCancelRequest: (String) -> Unit,
    onSignOut: () -> Unit,
) {
    val locale = state.locale
    var selectedTab by remember { mutableIntStateOf(0) }
    val profile = state.profile ?: return

    Scaffold(
        topBar = {
            TopAppBar(
                title = {
                    Column {
                        Text(
                            text = MobileStrings.get(locale, "app.brand"),
                            style = MaterialTheme.typography.titleMedium,
                        )
                        Text(
                            text = profile.account.email,
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                    }
                },
                actions = {
                    LocaleToggleRow(locale = locale, onLocaleChange = onLocaleChange)
                    TextButton(onClick = onSignOut) {
                        Text(MobileStrings.get(locale, "common.signOut"))
                    }
                },
            )
        },
        bottomBar = {
            NavigationBar {
                NavigationBarItem(
                    selected = selectedTab == 0,
                    onClick = { selectedTab = 0 },
                    icon = {},
                    label = { Text(MobileStrings.get(locale, "nav.overview")) },
                )
                NavigationBarItem(
                    selected = selectedTab == 1,
                    onClick = { selectedTab = 1 },
                    icon = {},
                    label = { Text(MobileStrings.get(locale, "nav.requests")) },
                )
            }
        },
    ) { innerPadding ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(innerPadding)
                .padding(horizontal = 16.dp, vertical = 12.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            state.errorCode?.let { code ->
                Card(
                    modifier = Modifier.fillMaxWidth(),
                    colors = CardDefaults.cardColors(
                        containerColor = MaterialTheme.colorScheme.errorContainer,
                    ),
                ) {
                    Text(
                        text = MobileStrings.errorMessage(locale, code),
                        color = MaterialTheme.colorScheme.onErrorContainer,
                        modifier = Modifier.padding(12.dp),
                    )
                }
            }

            state.noticeKey?.let { key ->
                Card(
                    modifier = Modifier.fillMaxWidth(),
                    colors = CardDefaults.cardColors(
                        containerColor = MaterialTheme.colorScheme.secondaryContainer,
                    ),
                ) {
                    Text(
                        text = MobileStrings.get(locale, key),
                        color = MaterialTheme.colorScheme.onSecondaryContainer,
                        modifier = Modifier.padding(12.dp),
                    )
                }
            }

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.End,
            ) {
                TextButton(onClick = onRefresh, enabled = !state.busy) {
                    Text(MobileStrings.get(locale, "common.refresh"))
                }
            }

            if (selectedTab == 0) {
                OverviewTab(
                    state = state,
                    onSelectInstitution = onSelectInstitution,
                    onGoToRequests = { selectedTab = 1 },
                )
            } else {
                RequestsTab(
                    state = state,
                    onSubmitRequest = onSubmitRequest,
                    onCancelRequest = onCancelRequest,
                )
            }
        }
    }
}

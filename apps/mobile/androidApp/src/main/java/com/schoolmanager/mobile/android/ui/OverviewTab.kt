package com.schoolmanager.mobile.android.ui

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.AssistChip
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.FilterChip
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.schoolmanager.mobile.shared.i18n.MobileStrings
import com.schoolmanager.mobile.shared.state.IdentityUiState

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun OverviewTab(
    state: IdentityUiState,
    onSelectInstitution: (String) -> Unit,
    onGoToRequests: () -> Unit,
) {
    val locale = state.locale
    val profile = state.profile ?: return
    val selected = state.selectedMembership

    Column(
        modifier = Modifier
            .fillMaxWidth()
            .verticalScroll(rememberScrollState()),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        if (profile.platform.roles.isNotEmpty()) {
            Card(
                modifier = Modifier.fillMaxWidth(),
                colors = CardDefaults.cardColors(
                    containerColor = MaterialTheme.colorScheme.tertiaryContainer,
                ),
            ) {
                Column(
                    modifier = Modifier.padding(14.dp),
                    verticalArrangement = Arrangement.spacedBy(4.dp),
                ) {
                    Text(
                        text = MobileStrings.get(locale, "overview.platformNoticeTitle"),
                        style = MaterialTheme.typography.titleSmall,
                        color = MaterialTheme.colorScheme.onTertiaryContainer,
                    )
                    Text(
                        text = MobileStrings.get(locale, "overview.platformNoticeBody"),
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onTertiaryContainer,
                    )
                }
            }
        }

        if (profile.memberships.isEmpty()) {
            Card(modifier = Modifier.fillMaxWidth()) {
                Column(
                    modifier = Modifier.padding(16.dp),
                    verticalArrangement = Arrangement.spacedBy(10.dp),
                ) {
                    Text(
                        text = MobileStrings.get(locale, "overview.emptyTitle"),
                        style = MaterialTheme.typography.titleMedium,
                    )
                    Text(
                        text = MobileStrings.get(locale, "overview.emptyBody"),
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                    Button(onClick = onGoToRequests) {
                        Text(MobileStrings.get(locale, "overview.emptyCta"))
                    }
                }
            }
            return
        }

        Text(
            text = MobileStrings.get(locale, "overview.selectInstitution"),
            style = MaterialTheme.typography.labelLarge,
        )

        FlowRow(
            horizontalArrangement = Arrangement.spacedBy(8.dp),
            verticalArrangement = Arrangement.spacedBy(6.dp),
        ) {
            profile.memberships.forEach { membership ->
                FilterChip(
                    selected = membership.institution.id == selected?.institution?.id,
                    onClick = { onSelectInstitution(membership.institution.id) },
                    label = { Text(membership.institution.name) },
                )
            }
        }

        if (selected != null) {
            Card(modifier = Modifier.fillMaxWidth()) {
                Column(
                    modifier = Modifier.padding(16.dp),
                    verticalArrangement = Arrangement.spacedBy(10.dp),
                ) {
                    Text(
                        text = selected.institution.name,
                        style = MaterialTheme.typography.titleLarge,
                    )
                    Text(
                        text = "${MobileStrings.get(locale, "overview.aliasLabel")}: ${selected.localAlias ?: MobileStrings.get(locale, "common.none")}",
                        style = MaterialTheme.typography.bodyMedium,
                    )
                    Text(
                        text = "${MobileStrings.get(locale, "common.status")}: ${MobileStrings.statusLabel(locale, selected.status)}",
                        style = MaterialTheme.typography.bodyMedium,
                    )

                    Text(
                        text = MobileStrings.get(locale, "overview.rolesLabel"),
                        style = MaterialTheme.typography.labelMedium,
                    )
                    FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        selected.roles.forEach { roleKey ->
                            AssistChip(
                                onClick = {},
                                label = { Text(MobileStrings.roleLabel(locale, roleKey)) },
                            )
                        }
                    }

                    if (selected.permissions.isNotEmpty()) {
                        Text(
                            text = MobileStrings.get(locale, "overview.permissionsLabel"),
                            style = MaterialTheme.typography.labelMedium,
                        )
                        selected.permissions.forEach { perm ->
                            Text(
                                text = "• $perm",
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                            )
                        }
                    }
                }
            }
        }
    }
}

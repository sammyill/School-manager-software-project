package com.schoolmanager.mobile.android.ui

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.FilterChip
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.schoolmanager.mobile.shared.i18n.MobileStrings
import com.schoolmanager.mobile.shared.state.IdentityUiState

private val REQUESTABLE_ROLES = listOf("student", "teacher", "institution_admin")

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun RequestsTab(
    state: IdentityUiState,
    onSubmitRequest: (institutionId: String, roleKey: String, localAlias: String?, note: String?) -> Unit,
    onCancelRequest: (String) -> Unit,
) {
    val locale = state.locale
    val institutions = state.publicInstitutions
    var selectedInstId by remember(institutions) {
        mutableStateOf(institutions.firstOrNull()?.id.orEmpty())
    }
    var selectedRole by remember { mutableStateOf("student") }
    var localAlias by remember { mutableStateOf("") }
    var note by remember { mutableStateOf("") }

    Column(
        modifier = Modifier
            .fillMaxWidth()
            .verticalScroll(rememberScrollState()),
        verticalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        Card(modifier = Modifier.fillMaxWidth()) {
            Column(
                modifier = Modifier.padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                Text(
                    text = MobileStrings.get(locale, "requests.formTitle"),
                    style = MaterialTheme.typography.titleMedium,
                )
                Text(
                    text = MobileStrings.get(locale, "requests.formSubtitle"),
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )

                if (institutions.isEmpty()) {
                    Text(
                        text = MobileStrings.get(locale, "requests.noInstitutions"),
                        style = MaterialTheme.typography.bodyMedium,
                    )
                } else {
                    Text(
                        text = MobileStrings.get(locale, "common.institution"),
                        style = MaterialTheme.typography.labelMedium,
                    )
                    FlowRow(
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                        verticalArrangement = Arrangement.spacedBy(6.dp),
                    ) {
                        institutions.forEach { inst ->
                            FilterChip(
                                selected = inst.id == selectedInstId,
                                onClick = { selectedInstId = inst.id },
                                label = { Text(inst.name) },
                            )
                        }
                    }

                    Text(
                        text = MobileStrings.get(locale, "requests.targetRole"),
                        style = MaterialTheme.typography.labelMedium,
                    )
                    FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        REQUESTABLE_ROLES.forEach { roleKey ->
                            FilterChip(
                                selected = roleKey == selectedRole,
                                onClick = { selectedRole = roleKey },
                                label = { Text(MobileStrings.roleLabel(locale, roleKey)) },
                            )
                        }
                    }

                    OutlinedTextField(
                        value = localAlias,
                        onValueChange = { localAlias = it },
                        label = { Text(MobileStrings.get(locale, "common.localAliasOptional")) },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth(),
                    )

                    OutlinedTextField(
                        value = note,
                        onValueChange = { note = it },
                        label = { Text(MobileStrings.get(locale, "common.noteOptional")) },
                        modifier = Modifier.fillMaxWidth(),
                    )

                    Button(
                        onClick = {
                            onSubmitRequest(selectedInstId, selectedRole, localAlias, note)
                            localAlias = ""
                            note = ""
                        },
                        enabled = !state.busy && selectedInstId.isNotBlank(),
                        modifier = Modifier.fillMaxWidth(),
                    ) {
                        Text(MobileStrings.get(locale, "requests.submit"))
                    }
                }
            }
        }

        Text(
            text = MobileStrings.get(locale, "requests.listTitle"),
            style = MaterialTheme.typography.titleMedium,
        )

        if (state.myRequests.isEmpty()) {
            Card(modifier = Modifier.fillMaxWidth()) {
                Column(
                    modifier = Modifier.padding(16.dp),
                    verticalArrangement = Arrangement.spacedBy(4.dp),
                ) {
                    Text(
                        text = MobileStrings.get(locale, "requests.emptyTitle"),
                        style = MaterialTheme.typography.titleSmall,
                    )
                    Text(
                        text = MobileStrings.get(locale, "requests.emptyBody"),
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }
            }
        } else {
            state.myRequests.forEach { req ->
                Card(modifier = Modifier.fillMaxWidth()) {
                    Column(
                        modifier = Modifier.padding(14.dp),
                        verticalArrangement = Arrangement.spacedBy(6.dp),
                    ) {
                        Text(
                            text = req.institution.name,
                            style = MaterialTheme.typography.titleSmall,
                        )
                        Text(
                            text = "${MobileStrings.roleLabel(locale, req.requestedRoleKey)} · ${MobileStrings.statusLabel(locale, req.status)}",
                            style = MaterialTheme.typography.bodyMedium,
                        )
                        req.rejectionReason?.let { reason ->
                            Text(
                                text = "${MobileStrings.get(locale, "requests.rejectionReason")}: $reason",
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.error,
                            )
                        }
                        if (req.status == "PENDING") {
                            OutlinedButton(
                                onClick = { onCancelRequest(req.id) },
                                enabled = !state.busy,
                            ) {
                                Text(MobileStrings.get(locale, "requests.cancel"))
                            }
                        }
                    }
                }
            }
        }
    }
}

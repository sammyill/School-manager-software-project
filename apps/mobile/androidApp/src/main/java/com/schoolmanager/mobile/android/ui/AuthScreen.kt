package com.schoolmanager.mobile.android.ui

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.FilterChip
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.unit.dp
import com.schoolmanager.mobile.android.BuildConfig
import com.schoolmanager.mobile.shared.i18n.MobileLocale
import com.schoolmanager.mobile.shared.i18n.MobileStrings
import com.schoolmanager.mobile.shared.state.IdentityUiState

@Composable
fun AuthScreen(
    state: IdentityUiState,
    onLocaleChange: (MobileLocale) -> Unit,
    onClearFeedback: () -> Unit,
    onLogin: (email: String, password: String) -> Unit,
    onRegister: (email: String, password: String, displayName: String) -> Unit,
) {
    val locale = state.locale
    var isRegisterMode by remember { mutableStateOf(false) }
    var displayName by remember { mutableStateOf("") }
    var email by remember { mutableStateOf("") }
    var password by remember { mutableStateOf("") }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(20.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp),
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Text(
                text = MobileStrings.get(locale, "app.brand"),
                style = MaterialTheme.typography.headlineSmall,
            )
            LocaleToggleRow(locale = locale, onLocaleChange = onLocaleChange)
        }

        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            FilterChip(
                selected = !isRegisterMode,
                onClick = {
                    isRegisterMode = false
                    onClearFeedback()
                },
                label = { Text(MobileStrings.get(locale, "auth.tabSignIn")) },
            )
            FilterChip(
                selected = isRegisterMode,
                onClick = {
                    isRegisterMode = true
                    onClearFeedback()
                },
                label = { Text(MobileStrings.get(locale, "auth.tabRegister")) },
            )
        }

        Card(modifier = Modifier.fillMaxWidth()) {
            Column(
                modifier = Modifier.padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp),
            ) {
                Text(
                    text = MobileStrings.get(
                        locale,
                        if (isRegisterMode) "auth.registerTitle" else "auth.signInTitle",
                    ),
                    style = MaterialTheme.typography.titleLarge,
                )
                Text(
                    text = MobileStrings.get(
                        locale,
                        if (isRegisterMode) "auth.registerSubtitle" else "auth.signInSubtitle",
                    ),
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )

                state.errorCode?.let { code ->
                    Card(
                        colors = CardDefaults.cardColors(
                            containerColor = MaterialTheme.colorScheme.errorContainer,
                        ),
                    ) {
                        Text(
                            text = MobileStrings.errorMessage(locale, code),
                            color = MaterialTheme.colorScheme.onErrorContainer,
                            style = MaterialTheme.typography.bodyMedium,
                            modifier = Modifier.padding(12.dp),
                        )
                    }
                }

                if (isRegisterMode) {
                    OutlinedTextField(
                        value = displayName,
                        onValueChange = { displayName = it },
                        label = { Text(MobileStrings.get(locale, "common.displayName")) },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth(),
                    )
                }

                OutlinedTextField(
                    value = email,
                    onValueChange = { email = it },
                    label = { Text(MobileStrings.get(locale, "common.email")) },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth(),
                )

                OutlinedTextField(
                    value = password,
                    onValueChange = { password = it },
                    label = { Text(MobileStrings.get(locale, "common.password")) },
                    supportingText = if (isRegisterMode) {
                        { Text(MobileStrings.get(locale, "auth.passwordHint")) }
                    } else {
                        null
                    },
                    visualTransformation = PasswordVisualTransformation(),
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth(),
                )

                Spacer(modifier = Modifier.height(4.dp))

                Button(
                    onClick = {
                        if (isRegisterMode) {
                            onRegister(email, password, displayName)
                        } else {
                            onLogin(email, password)
                        }
                    },
                    enabled = !state.busy && email.isNotBlank() && password.isNotBlank() &&
                        (!isRegisterMode || displayName.isNotBlank()),
                    modifier = Modifier.fillMaxWidth(),
                ) {
                    Text(
                        MobileStrings.get(
                            locale,
                            if (isRegisterMode) "auth.registerSubmit" else "auth.signInSubmit",
                        ),
                    )
                }

                if (BuildConfig.DEBUG && !isRegisterMode) {
                    Text(
                        text = MobileStrings.get(locale, "auth.devHint"),
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }
            }
        }
    }
}

@Composable
fun LocaleToggleRow(
    locale: MobileLocale,
    onLocaleChange: (MobileLocale) -> Unit,
) {
    Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
        FilterChip(
            selected = locale == MobileLocale.IT,
            onClick = { onLocaleChange(MobileLocale.IT) },
            label = { Text("IT") },
        )
        FilterChip(
            selected = locale == MobileLocale.EN,
            onClick = { onLocaleChange(MobileLocale.EN) },
            label = { Text("EN") },
        )
    }
}

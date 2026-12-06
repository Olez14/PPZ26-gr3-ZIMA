package com.ppz.projekty.ui.screens.profile

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.tooling.preview.Preview
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.ppz.projekty.R
import com.ppz.projekty.data.currentUser
import com.ppz.projekty.data.model.DeviceInfo
import com.ppz.projekty.data.model.Presence
import com.ppz.projekty.ui.components.Avatar
import com.ppz.projekty.ui.components.GlassCard
import com.ppz.projekty.ui.theme.ProjektYTheme
import com.ppz.projekty.ui.theme.avatarColorCount
import com.ppz.projekty.ui.theme.avatarGradient
import com.ppz.projekty.ui.theme.dotColor

@Composable
fun ProfileScreen(
    uiState: ProfileUiState,
    onPresenceChange: (Presence) -> Unit,
    onDisplayNameSave: (String) -> Unit,
    onAvatarColorChange: (Int) -> Unit,
    onRefreshCount: () -> Unit,
    onLogoutClick: () -> Unit,
    modifier: Modifier = Modifier
) {
    val user = uiState.user ?: return

    Column(
        modifier = modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState()),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        // Karta użytkownika
        GlassCard(modifier = Modifier.fillMaxWidth(), shape = RoundedCornerShape(24.dp)) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(24.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                Avatar(
                    initials = user.initials,
                    isOnline = user.isOnline,
                    size = 72.dp,
                    statusColor = user.presence.dotColor,
                    gradient = avatarGradient(user.avatarColor)
                )
                Text(
                    text = user.name,
                    style = MaterialTheme.typography.titleLarge,
                    fontWeight = FontWeight.Bold
                )
                Text(
                    text = "@${user.username} · ${user.presence.label}",
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }
        }

        // Edycja profilu
        GlassCard(modifier = Modifier.fillMaxWidth(), shape = RoundedCornerShape(24.dp)) {
            Column(
                modifier = Modifier.padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                SectionLabel("Status obecności")
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    Presence.entries.forEach { presence ->
                        PresenceChip(
                            presence = presence,
                            selected = presence == uiState.settings.presence,
                            onClick = { onPresenceChange(presence) },
                            modifier = Modifier.weight(1f)
                        )
                    }
                }

                SectionLabel("Nazwa wyświetlana")
                DisplayNameField(
                    savedName = uiState.settings.displayName,
                    placeholder = user.username.replaceFirstChar { it.uppercase() },
                    onSave = onDisplayNameSave
                )

                SectionLabel("Kolor awatara")
                Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    repeat(avatarColorCount) { index ->
                        ColorSwatch(
                            index = index,
                            selected = index == uiState.settings.avatarColor,
                            onClick = { onAvatarColorChange(index) }
                        )
                    }
                }
            }
        }

        // Karta urządzenia i szyfrowania
        GlassCard(modifier = Modifier.fillMaxWidth(), shape = RoundedCornerShape(24.dp)) {
            Column(
                modifier = Modifier.padding(16.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                SectionLabel("Informacje o koncie i E2EE")

                InfoRow(label = "Protokół klucza", value = "Signal Curve25519 (33B)")
                uiState.device?.let { device ->
                    InfoRow(label = "Numer urządzenia", value = "#${device.deviceId}")
                    InfoRow(label = "Registration ID", value = device.registrationId.toString())
                }

                InfoRow(
                    label = "Klucze jednorazowe na serwerze",
                    value = when {
                        uiState.isCountLoading -> "…"
                        uiState.preKeyCount == null -> "brak danych"
                        else -> uiState.preKeyCount.toString()
                    }
                )
                TextButton(
                    onClick = onRefreshCount,
                    modifier = Modifier.align(Alignment.End)
                ) {
                    Text("Odśwież")
                }

                uiState.device?.let { device ->
                    Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                        Text(
                            text = "Odcisk klucza tożsamości",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant
                        )
                        Text(
                            text = device.fingerprint,
                            style = MaterialTheme.typography.bodyMedium,
                            fontFamily = FontFamily.Monospace
                        )
                    }
                }
            }
        }

        // Wylogowanie
        GlassCard(
            modifier = Modifier.fillMaxWidth(),
            shape = RoundedCornerShape(24.dp),
            onClick = onLogoutClick
        ) {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(16.dp),
                horizontalArrangement = Arrangement.Center,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Icon(
                    painter = painterResource(R.drawable.outline_logout_24),
                    contentDescription = null,
                    tint = MaterialTheme.colorScheme.error
                )
                Spacer(modifier = Modifier.width(8.dp))
                Text(
                    text = "Wyloguj z tego urządzenia",
                    color = MaterialTheme.colorScheme.error,
                    fontWeight = FontWeight.SemiBold
                )
            }
        }
    }
}

@Composable
private fun SectionLabel(text: String) {
    Text(
        text = text.uppercase(),
        style = MaterialTheme.typography.labelSmall,
        color = MaterialTheme.colorScheme.onSurfaceVariant,
        letterSpacing = 1.sp
    )
}

@Composable
private fun PresenceChip(
    presence: Presence,
    selected: Boolean,
    onClick: () -> Unit,
    modifier: Modifier = Modifier
) {
    val shape = RoundedCornerShape(12.dp)
    val primary = MaterialTheme.colorScheme.primary
    Row(
        modifier = modifier
            .clip(shape)
            .background(if (selected) primary.copy(alpha = 0.18f) else Color.White.copy(alpha = 0.04f), shape)
            .border(1.dp, if (selected) primary.copy(alpha = 0.6f) else MaterialTheme.colorScheme.outline, shape)
            .clickable(onClick = onClick)
            .padding(vertical = 10.dp),
        horizontalArrangement = Arrangement.Center,
        verticalAlignment = Alignment.CenterVertically
    ) {
        Box(
            modifier = Modifier
                .size(8.dp)
                .background(presence.dotColor, CircleShape)
        )
        Spacer(modifier = Modifier.width(6.dp))
        Text(
            text = presence.label,
            style = MaterialTheme.typography.labelMedium,
            maxLines = 1
        )
    }
}

@Composable
private fun DisplayNameField(
    savedName: String,
    placeholder: String,
    onSave: (String) -> Unit
) {
    var draft by rememberSaveable(savedName) { mutableStateOf(savedName) }
    val changed = draft.trim() != savedName

    OutlinedTextField(
        value = draft,
        onValueChange = { if (it.length <= MAX_DISPLAY_NAME) draft = it },
        modifier = Modifier.fillMaxWidth(),
        singleLine = true,
        placeholder = { Text(placeholder) },
        shape = RoundedCornerShape(14.dp),
        trailingIcon = {
            TextButton(onClick = { onSave(draft) }, enabled = changed) {
                Text("Zapisz")
            }
        }
    )
}

@Composable
private fun ColorSwatch(
    index: Int,
    selected: Boolean,
    onClick: () -> Unit
) {
    val shape = RoundedCornerShape(10.dp)
    Box(
        modifier = Modifier
            .size(36.dp)
            .clip(shape)
            .background(avatarGradient(index), shape)
            .border(2.dp, if (selected) Color.White else Color.Transparent, shape)
            .clickable(onClick = onClick)
    )
}

@Composable
private fun InfoRow(label: String, value: String) {
    Row(
        modifier = Modifier.fillMaxWidth(),
        verticalAlignment = Alignment.CenterVertically
    ) {
        Text(
            text = label,
            style = MaterialTheme.typography.bodyMedium,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
            modifier = Modifier.weight(1f)
        )
        Text(
            text = value,
            style = MaterialTheme.typography.bodyMedium,
            fontWeight = FontWeight.SemiBold
        )
    }
}

@Preview
@Composable
private fun ProfileScreenPreview() {
    ProjektYTheme {
        ProfileScreen(
            uiState = ProfileUiState(
                user = currentUser.copy(presence = Presence.Away, avatarColor = 3),
                device = DeviceInfo(
                    deviceId = 1,
                    registrationId = 7088,
                    fingerprint = "A3F1 09BC 77E2 5D10 C4AA 9E03 1B7F 66D2 0F8C 2A91 E5B4 7731 C0DE 4F12 9A6B 38E7"
                ),
                preKeyCount = 100
            ),
            onPresenceChange = {},
            onDisplayNameSave = {},
            onAvatarColorChange = {},
            onRefreshCount = {},
            onLogoutClick = {}
        )
    }
}
package com.ppz.projekty.data.local

import android.content.Context
import androidx.datastore.preferences.core.Preferences
import androidx.datastore.preferences.core.booleanPreferencesKey
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.intPreferencesKey
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import com.ppz.projekty.data.model.AppSettings
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.first

private val Context.settingsDataStore by preferencesDataStore(name = "settings")

class SettingsStore(
    private val context: Context,
    private val userId: Flow<String?>
) {
    val settings: Flow<AppSettings> =
        combine(userId, context.settingsDataStore.data) { id, prefs ->
            if (id == null) AppSettings() else prefs.toSettings(Keys(id))
        }

    suspend fun update(transform: (AppSettings) -> AppSettings) {
        val keys = Keys(userId.first() ?: return)
        context.settingsDataStore.edit { prefs ->
            val new = transform(prefs.toSettings(keys))
            prefs[keys.flames] = new.animatedFlames
            prefs[keys.sounds] = new.notificationSounds
            prefs[keys.presence] = new.presence.name
            prefs[keys.displayName] = new.displayName
            prefs[keys.avatarColor] = new.avatarColor
        }
    }

    private class Keys(userId: String) {
        val flames = booleanPreferencesKey("${userId}_animated_flames")
        val sounds = booleanPreferencesKey("${userId}_notification_sounds")
        val presence = stringPreferencesKey("${userId}_presence")
        val displayName = stringPreferencesKey("${userId}_display_name")
        val avatarColor = intPreferencesKey("${userId}_avatar_color")
    }

    private fun Preferences.toSettings(keys: Keys): AppSettings {
        val defaults = AppSettings()
        return AppSettings(
            animatedFlames = this[keys.flames] ?: defaults.animatedFlames,
            notificationSounds = this[keys.sounds] ?: defaults.notificationSounds,
            presence = this[keys.presence].toEnumOr(defaults.presence),
            displayName = this[keys.displayName] ?: defaults.displayName,
            avatarColor = this[keys.avatarColor] ?: defaults.avatarColor
        )
    }
}

private inline fun <reified T : Enum<T>> String?.toEnumOr(default: T): T =
    enumValues<T>().firstOrNull { it.name == this } ?: default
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
import kotlinx.coroutines.flow.map

private val Context.settingsDataStore by preferencesDataStore(name = "settings")

class SettingsStore(private val context: Context) {
    private val flamesKey = booleanPreferencesKey("animated_flames")
    private val soundsKey = booleanPreferencesKey("notification_sounds")
    private val presenceKey = stringPreferencesKey("presence")
    private val displayNameKey = stringPreferencesKey("display_name")
    private val avatarColorKey = intPreferencesKey("avatar_color")

    val settings: Flow<AppSettings> = context.settingsDataStore.data.map { it.toSettings() }

    suspend fun update(transform: (AppSettings) -> AppSettings) {
        context.settingsDataStore.edit { prefs ->
            val new = transform(prefs.toSettings())
            prefs[flamesKey] = new.animatedFlames
            prefs[soundsKey] = new.notificationSounds
            prefs[presenceKey] = new.presence.name
            prefs[displayNameKey] = new.displayName
            prefs[avatarColorKey] = new.avatarColor
        }
    }

    private fun Preferences.toSettings(): AppSettings {
        val defaults = AppSettings()
        return AppSettings(
            animatedFlames = this[flamesKey] ?: defaults.animatedFlames,
            notificationSounds = this[soundsKey] ?: defaults.notificationSounds,
            presence = this[presenceKey].toEnumOr(defaults.presence),
            displayName = this[displayNameKey] ?: defaults.displayName,
            avatarColor = this[avatarColorKey] ?: defaults.avatarColor
        )
    }
}

private inline fun <reified T : Enum<T>> String?.toEnumOr(default: T): T =
    enumValues<T>().firstOrNull { it.name == this } ?: default
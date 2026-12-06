package com.ppz.projekty.data.model

enum class Presence(val label: String) {
    Online("Online"),
    Away("Zaraz wracam"),
    Offline("Offline")
}

data class AppSettings(
    val animatedFlames: Boolean = true,
    val notificationSounds: Boolean = false,
    val presence: Presence = Presence.Online,
    val displayName: String = "",
    val avatarColor: Int = 0
)

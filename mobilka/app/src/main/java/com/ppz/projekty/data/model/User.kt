package com.ppz.projekty.data.model

data class User(
    val id: String,
    val name: String,
    val username: String,
    val presence: Presence = Presence.Online,
    val avatarColor: Int = 0
) {
    val initials: String get() = name.toInitials()
    val isOnline: Boolean get() = presence == Presence.Online
}

fun User.withSettings(settings: AppSettings) = copy(
    name = settings.displayName.ifBlank { name },
    presence = settings.presence,
    avatarColor = settings.avatarColor
)
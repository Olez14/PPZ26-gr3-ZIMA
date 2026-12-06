package com.ppz.projekty.data.model

data class User(
    val id: String,
    val name: String,
    val username: String,
    val isOnline: Boolean = true
) {
    val initials: String get() = name.toInitials()
}
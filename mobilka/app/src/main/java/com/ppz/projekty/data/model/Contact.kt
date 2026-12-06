package com.ppz.projekty.data.model

data class Contact(
    val id: String,
    val name: String,
    val lastMessage: String,
    val time: String,
    val isOnline: Boolean,
    val unreadCount: Int = 0,
) {
    val initials: String get() = name.toInitials()
}

fun String.toInitials(): String = this
    .split(" ")
    .filter { it.isNotBlank() }
    .take(2)
    .map { it.first().uppercaseChar() }
    .joinToString("")

fun String.capitalized(): String = replaceFirstChar { it.uppercase() }
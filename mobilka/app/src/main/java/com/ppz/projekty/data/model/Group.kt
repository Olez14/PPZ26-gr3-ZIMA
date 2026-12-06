package com.ppz.projekty.data.model

data class Group(
    val id: String,
    val name: String,
    val memberIds: List<String>,
    val ownerId: String
) {
    val initials: String get() = name.toInitials()
}
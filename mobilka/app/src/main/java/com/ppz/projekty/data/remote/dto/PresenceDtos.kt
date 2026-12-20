package com.ppz.projekty.data.remote.dto

import kotlinx.serialization.Serializable

@Serializable
data class PresenceDto(
    val username: String,
    val online: Boolean
)

@Serializable
data class PresenceSnapshotDto(
    val online: List<String>
)

sealed interface PresenceEvent {
    data class Snapshot(val online: Set<String>) : PresenceEvent
    data class Changed(val username: String, val online: Boolean) : PresenceEvent
}


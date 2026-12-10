package com.ppz.projekty.data.local.db

import androidx.room.Entity
import androidx.room.Index
import androidx.room.PrimaryKey

@Entity(
    tableName = "messages",
    indices = [Index("ownerId", "chatId")]
)
data class MessageEntity(
    @PrimaryKey val id: String,
    val ownerId: String,
    val chatId: String,
    val senderId: String,
    val text: String,
    val sentAt: Long,
    val isRead: Boolean = true
)
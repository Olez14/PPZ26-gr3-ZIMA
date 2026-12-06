package com.ppz.projekty.data.model

data class Message(
    val id: String,
    val chatId: String,
    val senderId: String,
    val text: String,
    val time: String
)
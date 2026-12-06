package com.ppz.projekty.navigation

import kotlinx.serialization.Serializable

@Serializable
data object Login

@Serializable
data object Main

@Serializable
data class Chat(val chatId: String)

@Serializable
data object NewGroup
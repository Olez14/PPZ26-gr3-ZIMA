package com.ppz.projekty.ui.screens.main

import androidx.annotation.DrawableRes
import com.ppz.projekty.R

enum class MainTab(val label: String, @param:DrawableRes val icon: Int) {
    Chats("Czaty", R.drawable.outline_chat_bubble_24),
    Groups("Grupy", R.drawable.outline_group_24),
    Profile("Profil", R.drawable.outline_person_24)
}
package com.ppz.projekty.data

import com.ppz.projekty.data.model.Contact
import com.ppz.projekty.data.model.User

val fakeContacts = listOf(
    Contact(id = "2", name = "Ewa Morga", lastMessage = "Siema",time = "11:00", isOnline = true, unreadCount = 4),
    Contact(id = "3", name = "Oliwier Pałka", lastMessage = "Właśnie skończyłem backlog", time = "10:00", isOnline = false, unreadCount = 2),
    Contact(id = "4", name = "Samuel Zabczyński", lastMessage = "Scrum Master to moja ulubiona praca", time = "9:00", isOnline = true, unreadCount = 102),
    Contact(id = "5", name = "Mikołaj Sikora", lastMessage = "Witam", time = "00:00", isOnline = true)
)

val currentUser = User(id = "0", name = "Wiktor Markiewicz", username = "wiktor")
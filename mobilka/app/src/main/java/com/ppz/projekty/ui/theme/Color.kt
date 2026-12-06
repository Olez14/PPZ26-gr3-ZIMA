package com.ppz.projekty.ui.theme

import androidx.compose.ui.graphics.Color
import com.ppz.projekty.data.model.Presence

val Neutral950 = Color(0xFF060505)
val White11 = Color(0x1CFFFFFF)
val Orange500 = Color(0xFFF97316)
val Orange400 = Color(0xFFFB923C)
val Orange600 = Color(0xFFEA580C)
val Amber500 = Color(0xFFF59E0B)
val Zinc100 = Color(0xFFF4F4F5)
val Zinc400 = Color(0xFFA1A1AA)
val Zinc500 = Color(0xFF71717A)
val Zinc950 = Color(0xFF09090B)
val Emerald400 = Color(0xFF34D399)
val Red700 = Color(0xFFB91C1C)

val Amber400 = Color(0xFFFBBF24)

val Presence.dotColor: Color
    get() = when (this) {
        Presence.Online -> Emerald400
        Presence.Away -> Amber400
        Presence.Offline -> Zinc400
    }
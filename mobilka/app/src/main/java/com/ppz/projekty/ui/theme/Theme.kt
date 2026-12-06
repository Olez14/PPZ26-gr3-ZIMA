package com.ppz.projekty.ui.theme

import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider

private val OrangeScheme = darkColorScheme(
    primary = Orange500,
    primaryContainer = Orange600,
    onPrimary = Zinc950,
    secondary = Amber500,
    tertiary = Orange400,
    background = Neutral950,
    onBackground = Zinc100,
    surface = Neutral950,
    onSurface = Zinc100,
    onSurfaceVariant = Zinc400,
    outline = White11,
    outlineVariant = White11
)


@Composable
fun ProjektYTheme(
    content: @Composable () -> Unit
) {
    val colorScheme = OrangeScheme

    MaterialTheme(
        colorScheme = colorScheme,
        typography = Typography,
    ){
        CompositionLocalProvider(LocalContentColor provides colorScheme.onBackground) {
            content()
        }
    }
}
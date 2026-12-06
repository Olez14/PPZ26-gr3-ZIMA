package com.ppz.projekty

import android.app.Application
import com.ppz.projekty.data.AppContainer

class ProjektYApp : Application() {
    override fun onCreate() {
        super.onCreate()
        AppContainer.init(this)
    }
}

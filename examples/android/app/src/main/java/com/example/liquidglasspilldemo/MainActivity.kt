package com.example.liquidglasspilldemo

import android.app.Activity
import android.os.Bundle
import android.view.Gravity
import android.widget.FrameLayout
import com.example.liquidglasspill.LiquidGlassPillItem
import com.example.liquidglasspill.LiquidGlassPillView

class MainActivity : Activity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        val root = FrameLayout(this).apply {
            setBackgroundColor(0xFFEDF3FB.toInt())
        }
        val pill = LiquidGlassPillView(this).apply {
            setItems(listOf(
                LiquidGlassPillItem("all", "全部"),
                LiquidGlassPillItem("high", "高危"),
                LiquidGlassPillItem("err", "异常"),
                LiquidGlassPillItem("evt", "活动"),
                LiquidGlassPillItem("proc", "进程")
            ), selected = "all")
            onPick = { code, label -> title = "LiquidGlassPill Demo — $code / $label" }
        }
        root.addView(pill, FrameLayout.LayoutParams(dp(360), dp(78), Gravity.CENTER))
        setContentView(root)
    }

    private fun dp(v: Int): Int = (v * resources.displayMetrics.density + 0.5f).toInt()
}
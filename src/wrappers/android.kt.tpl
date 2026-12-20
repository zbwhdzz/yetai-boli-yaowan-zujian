/*
 * LiquidGlassPillView —— Android 单文件组件（Kotlin）
 *
 * 渲染核心：内嵌与 Web 预览完全相同的 HTML/CSS/JS（Canvas 逐像素移植原版
 * SysTrace-GlassUI/LiquidGlassDock.java 的两个 AGSL shader），宿主使用系统 WebView。
 * 所有平台共用同一份核心与同一份内嵌字体，因此视觉效果四端一致。
 *
 * 依赖：仅 Android 系统 API（minSdk 21；建议 WebView 版本 >= 90）。
 * 用法：
 *   val pill = LiquidGlassPillView(context)
 *   pill.setItems(listOf(
 *       LiquidGlassPillItem("all", "全部"),
 *       LiquidGlassPillItem("high", "高危"),
 *       LiquidGlassPillItem("err", "异常")
 *   ), selected = "all")
 *   pill.onPick = { code, label -> Log.d("Pill", "$code / $label") }
 *   container.addView(pill)   // 宽度自适应父容器（建议 >= 360dp），高度固定 78dp
 */
package com.example.liquidglasspill

import android.content.Context
import android.graphics.Color
import android.os.Handler
import android.os.Looper
import android.util.AttributeSet
import android.util.Base64
import android.view.View
import android.view.ViewGroup
import android.webkit.JavascriptInterface
import android.webkit.WebChromeClient
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import org.json.JSONArray
import org.json.JSONObject
import kotlin.math.max

/** 单个分类项。 */
data class LiquidGlassPillItem(val code: String, val label: String)

class LiquidGlassPillView @JvmOverloads constructor(
    context: Context,
    attrs: AttributeSet? = null,
    defStyleAttr: Int = 0
) : FrameLayout(context, attrs, defStyleAttr) {

    companion object {
        const val PILL_HEIGHT_DP = 78
        private val DEFAULT_ITEMS = listOf(
            LiquidGlassPillItem("all", "全部"),
            LiquidGlassPillItem("normal", "正常"),
            LiquidGlassPillItem("late", "迟到"),
            LiquidGlassPillItem("early", "早退"),
            LiquidGlassPillItem("both", "迟到早退")
        )
    }

    /** 松手选中某一项时回调（code, label）。在主线程触发。 */
    var onPick: ((code: String, label: String) -> Unit)? = null

    private val webView: WebView
    private var items: List<LiquidGlassPillItem> = DEFAULT_ITEMS
    private var selectedCode: String = DEFAULT_ITEMS.first().code
    private var pageReady = false
    private val mainHandler = Handler(Looper.getMainLooper())

    init {
        setWillNotDraw(true)
        setBackgroundColor(Color.TRANSPARENT)
        clipChildren = false
        clipToPadding = false
        minimumHeight = dp(PILL_HEIGHT_DP)

        webView = WebView(context).apply {
            layoutParams = LayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.MATCH_PARENT)
            setBackgroundColor(Color.TRANSPARENT)
            overScrollMode = OVER_SCROLL_NEVER
            isVerticalScrollBarEnabled = false
            isHorizontalScrollBarEnabled = false
            settings.javaScriptEnabled = true
            settings.domStorageEnabled = false
            settings.allowFileAccess = false
            settings.setSupportZoom(false)
            settings.builtInZoomControls = false
            settings.displayZoomControls = false
            settings.loadWithOverviewMode = false
            settings.useWideViewPort = false
            webChromeClient = WebChromeClient()
            webViewClient = object : WebViewClient() {
                override fun onPageFinished(view: WebView?, url: String?) {
                    super.onPageFinished(view, url)
                    pageReady = true
                    webView.evaluateJavascript("window.lgpSetEmbedMode && window.lgpSetEmbedMode();", null)
                    pushItems()
                }
            }
            addJavascriptInterface(Bridge(), "LiquidGlassPillAndroid")
        }
        addView(webView)
        webView.loadDataWithBaseURL(
            "https://liquid-glass-pill.local/#embed",
            LGP_HTML,
            "text/html",
            "utf-8",
            null
        )
    }

    override fun onMeasure(widthMeasureSpec: Int, heightMeasureSpec: Int) {
        val minH = dp(PILL_HEIGHT_DP)
        val mode = MeasureSpec.getMode(heightMeasureSpec)
        val size = MeasureSpec.getSize(heightMeasureSpec)
        val h = when (mode) {
            MeasureSpec.UNSPECIFIED -> MeasureSpec.makeMeasureSpec(minH, MeasureSpec.EXACTLY)
            MeasureSpec.AT_MOST -> MeasureSpec.makeMeasureSpec(max(minH, size).coerceAtMost(size), MeasureSpec.EXACTLY)
            else -> MeasureSpec.makeMeasureSpec(max(size, minH), MeasureSpec.EXACTLY)
        }
        super.onMeasure(widthMeasureSpec, h)
        setMeasuredDimension(measuredWidth, max(measuredHeight, minH))
    }

    /** 替换分类项；selected 无效或为空时沿用当前选中项（仍存在）或第一项。 */
    fun setItems(newItems: List<LiquidGlassPillItem>, selected: String? = null) {
        if (newItems.isEmpty()) return
        items = newItems.toList()
        val wanted = selected ?: selectedCode
        selectedCode = if (items.any { it.code == wanted }) wanted else items.first().code
        if (pageReady) pushItems()
    }

    /** 代码方式切换选中项（不会触发 onPick，也不会播放镜头动画）。 */
    fun setSelected(code: String) {
        if (items.none { it.code == code }) return
        selectedCode = code
        if (pageReady) {
            webView.evaluateJavascript("window.lgpSetSelected(${JSONObject.quote(code)});", null)
        }
    }

    /** 当前选中项的 code。 */
    fun getSelectedCode(): String = selectedCode

    private fun pushItems() {
        val arr = JSONArray()
        for (it in items) {
            arr.put(JSONObject().put("code", it.code).put("label", it.label))
        }
        val js = "window.lgpSetEmbedMode && window.lgpSetEmbedMode();" +
            "window.lgpSetItems($arr, ${JSONObject.quote(selectedCode)});"
        webView.evaluateJavascript(js, null)
    }

    private fun dp(v: Int): Int = (v * resources.displayMetrics.density + 0.5f).toInt()

    inner class Bridge {
        @JavascriptInterface
        fun onPick(code: String) {
            mainHandler.post {
                val label = items.firstOrNull { it.code == code }?.label ?: ""
                selectedCode = code
                onPick?.invoke(code, label)
            }
        }
    }
}

/* ===== 内嵌渲染核心（base64 编码的完整 HTML，含字体与全部 shader 逐像素移植代码） ===== */
private val LGP_HTML_B64: String = listOf(
__B64_CHUNKS__
).joinToString("")

private val LGP_HTML: String by lazy {
    String(Base64.decode(LGP_HTML_B64, Base64.NO_WRAP), Charsets.UTF_8)
}

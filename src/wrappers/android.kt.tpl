/*
 * LiquidGlassPillView —— Android 单文件组件（Kotlin）
 *
 * 渲染核心：内嵌与 Web 预览完全相同的 HTML/CSS/JS（Canvas 逐像素移植原版
 * SysTrace-GlassUI/LiquidGlassDock.java 的 AGSL shader），宿主使用系统 WebView。
 * 所有平台共用同一份核心与同一份内嵌 Lite 字体子集，因此视觉效果四端一致。
 * 页面通过本地虚拟域名 + shouldInterceptRequest 内存响应加载，不依赖数据 URL 长度上限。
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
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import org.json.JSONArray
import org.json.JSONObject
import java.io.ByteArrayInputStream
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

    private var webView: WebView? = null
    private var items: List<LiquidGlassPillItem> = DEFAULT_ITEMS
    private var selectedCode: String = DEFAULT_ITEMS.first().code
    private var themeMode: String = "light"
    private var pageReady = false
    private val mainHandler = Handler(Looper.getMainLooper())
    private val virtualHost = "liquid-glass-pill.local"
    private val pageUrl = "https://$virtualHost/index.html"

    init {
        setWillNotDraw(true)
        setBackgroundColor(Color.TRANSPARENT)
        clipChildren = false
        clipToPadding = false
        minimumHeight = dp(PILL_HEIGHT_DP)
    }

    override fun onAttachedToWindow() {
        super.onAttachedToWindow()
        ensureWebView()
    }

    override fun onDetachedFromWindow() {
        super.onDetachedFromWindow()
        cleanupWebView()
    }

    /** 首次 attach 或从窗口移除后再次 attach 时创建全新的 WebView。 */
    private fun ensureWebView() {
        if (webView != null) return
        val wv = WebView(context)
        webView = wv
        pageReady = false
        wv.apply {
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
                // 本地虚拟资源加载：不走 loadDataWithBaseURL 的数据 URL，不受 Chromium data URL 长度上限约束
                override fun shouldInterceptRequest(view: WebView?, request: WebResourceRequest?): WebResourceResponse? {
                    val url = request?.url?.toString() ?: return null
                    if (url.startsWith("https://$virtualHost/")) {
                        val headers = mapOf(
                            "Content-Type" to "text/html; charset=utf-8",
                            "Cache-Control" to "no-store"
                        )
                        return WebResourceResponse(
                            "text/html", "utf-8", 200, "OK", headers,
                            ByteArrayInputStream(LGP_HTML.toByteArray(Charsets.UTF_8))
                        )
                    }
                    return null
                }

                override fun onPageFinished(view: WebView?, url: String?) {
                    super.onPageFinished(view, url)
                    val finished = view ?: return
                    // 已 detach 并释放的旧 WebView 回调直接忽略
                    if (finished !== webView) return
                    pageReady = true
                    finished.evaluateJavascript("window.lgpSetEmbedMode && window.lgpSetEmbedMode();", null)
                    pushItems()
                    pushTheme()
                }
            }
            addJavascriptInterface(Bridge(wv), "LiquidGlassPillAndroid")
        }
        addView(wv)
        wv.loadUrl(pageUrl)
    }

    /** detach 时彻底释放 WebView，避免页面反复进出遗留实例、JS 桥和主线程回调。 */
    private fun cleanupWebView() {
        val wv = webView ?: return
        webView = null
        pageReady = false
        mainHandler.removeCallbacksAndMessages(null)
        wv.stopLoading()
        removeView(wv)
        wv.removeJavascriptInterface("LiquidGlassPillAndroid")
        wv.webChromeClient = null
        wv.webViewClient = WebViewClient()
        wv.destroy()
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
            webView?.evaluateJavascript("window.lgpSetSelected(${JSONObject.quote(code)});", null)
        }
    }

    /** 当前选中项的 code。 */
    fun getSelectedCode(): String = selectedCode

    /** 切换主题："light" / "dark" / "auto"（auto 跟随系统深色模式）。 */
    fun setTheme(mode: String) {
        themeMode = mode
        pushTheme()
    }

    /** 当前主题模式："light" / "dark" / "auto"。 */
    fun getTheme(): String = themeMode

    private fun pushTheme() {
        if (!pageReady) return
        webView?.evaluateJavascript("window.lgpSetTheme && window.lgpSetTheme(${JSONObject.quote(themeMode)});", null)
    }

    private fun pushItems() {
        val arr = JSONArray()
        for (it in items) {
            arr.put(JSONObject().put("code", it.code).put("label", it.label))
        }
        val js = "window.lgpSetEmbedMode && window.lgpSetEmbedMode();" +
            "window.lgpSetItems($arr, ${JSONObject.quote(selectedCode)});"
        webView?.evaluateJavascript(js, null)
    }

    private fun dp(v: Int): Int = (v * resources.displayMetrics.density + 0.5f).toInt()

    inner class Bridge(private val owner: WebView) {
        @JavascriptInterface
        fun onPick(code: String) {
            mainHandler.post {
                // 只接受当前挂载且仍是同一个 WebView 实例的回调；detach 或重建后旧回调直接丢弃
                if (owner !== webView) return@post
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

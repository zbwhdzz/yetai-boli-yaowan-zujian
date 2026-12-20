/*
 * LiquidGlassPillControl —— Windows 单文件组件（C# / WinForms + WebView2）
 *
 * 渲染核心：内嵌与 Web 预览完全相同的 HTML/CSS/JS（Canvas 逐像素移植原版
 * SysTrace-GlassUI/LiquidGlassDock.java 的 AGSL shader），宿主使用系统 WebView2。
 * 所有平台共用同一份核心与同一份内嵌 Lite 字体子集，因此视觉效果四端一致。
 * 页面经本地虚拟域名 https://lgp.local/ 加载，不受 NavigateToString 的 2MB 限制。
 *
 * 依赖：.NET 6+（net6.0-windows 或更高），NuGet 包 Microsoft.Web.WebView2；
 *       运行机器需要已安装 Microsoft Edge WebView2 Runtime（Win10/11 一般自带）。
 * 用法：
 *   var pill = new LiquidGlassPillControl { Width = 360 };
 *   pill.SetItems(new[] {
 *       new LiquidGlassPillItem("all", "全部"),
 *       new LiquidGlassPillItem("high", "高危"),
 *       new LiquidGlassPillItem("err", "异常")
 *   }, selected: "all");
 *   pill.Picked += (_, e) => Console.WriteLine($"{e.Code} / {e.Label}");
 *   this.Controls.Add(pill);   // 高度固定 78，宽度随父容器（建议 >= 360）
 */
#nullable enable
using System;
using System.Collections.Generic;
using System.Drawing;
using System.IO;
using System.Linq;
using System.Text;
using System.Text.Encodings.Web;
using System.Text.Json;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

namespace LiquidGlassPill
{
    /// <summary>单个分类项。</summary>
    public sealed class LiquidGlassPillItem
    {
        public string Code { get; }
        public string Label { get; }
        public LiquidGlassPillItem(string code, string label)
        {
            Code = code;
            Label = label;
        }
    }

    public sealed class LiquidGlassPillPickEventArgs : EventArgs
    {
        public string Code { get; }
        public string Label { get; }
        public LiquidGlassPillPickEventArgs(string code, string label)
        {
            Code = code;
            Label = label;
        }
    }

    public sealed class LiquidGlassPillControl : UserControl
    {
        public const int PillHeight = 78;

        private static readonly LiquidGlassPillItem[] DefaultItems =
        {
            new LiquidGlassPillItem("all", "全部"),
            new LiquidGlassPillItem("normal", "正常"),
            new LiquidGlassPillItem("late", "迟到"),
            new LiquidGlassPillItem("early", "早退"),
            new LiquidGlassPillItem("both", "迟到早退")
        };

        private static readonly JsonSerializerOptions JsonOptions = new JsonSerializerOptions
        {
            Encoder = JavaScriptEncoder.UnsafeRelaxedJsonEscaping
        };

        private readonly WebView2 _webView;
        private List<LiquidGlassPillItem> _items = DefaultItems.ToList();
        private string _selectedCode = DefaultItems[0].Code;
        private string _themeMode = "light";
        private bool _initStarted;
        private bool _ready;

        /// <summary>松手选中某一项时触发（主线程）。</summary>
        public event EventHandler<LiquidGlassPillPickEventArgs>? Picked;

        /// <summary>初始化失败时的错误信息（通常是缺少 WebView2 Runtime）。</summary>
        public string? LastError { get; private set; }

        public LiquidGlassPillControl()
        {
            SetStyle(ControlStyles.SupportsTransparentBackColor |
                     ControlStyles.OptimizedDoubleBuffer |
                     ControlStyles.AllPaintingInWmPaint, true);
            BackColor = Color.Transparent;
            Height = PillHeight;
            MinimumSize = new Size(120, PillHeight);

            _webView = new WebView2
            {
                Dock = DockStyle.Fill,
                DefaultBackgroundColor = Color.Transparent
            };
            Controls.Add(_webView);
            Load += async (_, __) => await InitializeAsync();
        }

        private async System.Threading.Tasks.Task InitializeAsync()
        {
            if (_initStarted) return;
            _initStarted = true;
            try
            {
                await _webView.EnsureCoreWebView2Async(null);
                var core = _webView.CoreWebView2;
                _webView.DefaultBackgroundColor = Color.Transparent;

                core.Settings.AreDefaultContextMenusEnabled = false;
                core.Settings.AreDevToolsEnabled = false;
                core.Settings.IsStatusBarEnabled = false;
                core.Settings.IsZoomControlEnabled = false;
                core.Settings.AreBrowserAcceleratorKeysEnabled = false;

                core.WebMessageReceived += OnWebMessageReceived;
                core.NavigationCompleted += OnNavigationCompleted;
                await core.AddScriptToExecuteOnDocumentCreatedAsync("window.__LGP_EMBED__ = true;");

                // 本地虚拟域名加载：把内嵌 HTML 写到临时目录并映射为 https://lgp.local/，
                // 避免 NavigateToString 的 2MB 限制，也避免 file:// 在 WebView2 中的限制。
                var cacheDir = Path.Combine(Path.GetTempPath(), "LiquidGlassPill", "v1");
                Directory.CreateDirectory(cacheDir);
                var htmlPath = Path.Combine(cacheDir, "index.html");
                File.WriteAllText(htmlPath, Html, new UTF8Encoding(false));
                core.SetVirtualHostNameToFolderMapping("lgp.local", cacheDir, CoreWebView2HostResourceAccessKind.Allow);
                core.Navigate("https://lgp.local/index.html");
            }
            catch (Exception ex)
            {
                LastError = ex.Message;
            }
        }

        private void OnNavigationCompleted(object? sender, CoreWebView2NavigationCompletedEventArgs e)
        {
            if (!e.IsSuccess) return;
            _ready = true;
            PushItems();
            PushTheme();
        }

        private void OnWebMessageReceived(object? sender, CoreWebView2WebMessageReceivedEventArgs e)
        {
            try
            {
                using var doc = JsonDocument.Parse(e.WebMessageAsJson);
                var root = doc.RootElement;
                if (root.ValueKind != JsonValueKind.Object) return;
                if (!root.TryGetProperty("type", out var typeEl) || typeEl.GetString() != "pick") return;
                if (!root.TryGetProperty("code", out var codeEl)) return;
                var code = codeEl.GetString();
                if (code == null) return;
                var label = _items.FirstOrDefault(it => it.Code == code)?.Label ?? "";
                _selectedCode = code;
                Picked?.Invoke(this, new LiquidGlassPillPickEventArgs(code, label));
            }
            catch (JsonException)
            {
                // 忽略格式不正确的原生消息
            }
        }

        /// <summary>替换分类项；selected 无效或为空时沿用当前选中项（仍存在）或第一项。</summary>
        public void SetItems(IEnumerable<LiquidGlassPillItem> newItems, string? selected = null)
        {
            if (newItems == null) return;
            var list = newItems.Where(it => it != null).ToList();
            if (list.Count == 0) return;
            _items = list;
            var wanted = selected ?? _selectedCode;
            _selectedCode = list.Any(it => it.Code == wanted) ? wanted : list[0].Code;
            PushItems();
        }

        /// <summary>代码方式切换选中项（不会触发 Picked，也不会播放镜头动画）。</summary>
        public void SetSelected(string code)
        {
            if (!_items.Any(it => it.Code == code)) return;
            _selectedCode = code;
            if (!_ready || _webView.CoreWebView2 == null) return;
            var js = "window.lgpSetSelected(" + JsonSerializer.Serialize(code, JsonOptions) + ");";
            _webView.CoreWebView2.ExecuteScriptAsync(js);
        }

        /// <summary>当前选中项的 code。</summary>
        public string GetSelectedCode() => _selectedCode;

        /// <summary>切换主题："light" / "dark" / "auto"（auto 跟随系统深色模式）。</summary>
        public void SetTheme(string mode)
        {
            if (string.IsNullOrEmpty(mode)) return;
            _themeMode = mode;
            PushTheme();
        }

        /// <summary>当前主题模式："light" / "dark" / "auto"。</summary>
        public string GetTheme() => _themeMode;

        private void PushTheme()
        {
            if (!_ready || _webView.CoreWebView2 == null) return;
            var js = "window.lgpSetTheme && window.lgpSetTheme(" +
                     JsonSerializer.Serialize(_themeMode, JsonOptions) + ");";
            _webView.CoreWebView2.ExecuteScriptAsync(js);
        }

        private void PushItems()
        {
            if (!_ready || _webView.CoreWebView2 == null) return;
            var payload = new
            {
                items = _items.Select(it => new { code = it.Code, label = it.Label }).ToArray(),
                selected = _selectedCode
            };
            var json = JsonSerializer.Serialize(payload, JsonOptions);
            var js = "window.lgpSetEmbedMode && window.lgpSetEmbedMode();" +
                     "(function(p){window.lgpSetItems(p.items, p.selected);})(" + json + ");";
            _webView.CoreWebView2.ExecuteScriptAsync(js);
        }

        protected override void Dispose(bool disposing)
        {
            if (disposing)
            {
                try
                {
                    if (_webView.CoreWebView2 != null)
                    {
                        _webView.CoreWebView2.WebMessageReceived -= OnWebMessageReceived;
                        _webView.CoreWebView2.NavigationCompleted -= OnNavigationCompleted;
                    }
                }
                catch
                {
                    // 控件尚未完成初始化
                }
            }
            base.Dispose(disposing);
        }

        /* ===== 内嵌渲染核心（base64 编码的完整 HTML，含字体与全部 shader 逐像素移植代码） ===== */
        private static readonly string Html = Encoding.UTF8.GetString(Convert.FromBase64String(HtmlB64));

        private const string HtmlB64 =
__B64_CHUNKS__;
    }
}

using System.Drawing;
using System.Windows.Forms;
using LiquidGlassPill;

namespace LiquidGlassPillDemo;

public sealed class MainForm : Form
{
    public MainForm()
    {
        Text = "LiquidGlassPill Windows Demo";
        ClientSize = new Size(520, 240);
        StartPosition = FormStartPosition.CenterScreen;
        BackColor = Color.FromArgb(237, 243, 251);

        var pill = new LiquidGlassPillControl
        {
            Width = 420,
            Height = LiquidGlassPillControl.PillHeight,
            Location = new Point(50, 80)
        };
        pill.SetItems(new[]
        {
            new LiquidGlassPillItem("all", "全部"),
            new LiquidGlassPillItem("high", "高危"),
            new LiquidGlassPillItem("err", "异常"),
            new LiquidGlassPillItem("evt", "活动"),
            new LiquidGlassPillItem("proc", "进程")
        }, selected: "all");
        pill.Picked += (_, e) => Text = $"LiquidGlassPill Windows Demo — {e.Code} / {e.Label}";
        Controls.Add(pill);
    }
}
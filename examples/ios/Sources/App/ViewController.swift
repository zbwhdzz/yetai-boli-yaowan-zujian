import UIKit

final class ViewController: UIViewController {
    private let statusLabel = UILabel()

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = UIColor(red: 0.93, green: 0.95, blue: 0.99, alpha: 1)

        statusLabel.text = "全部"
        statusLabel.textAlignment = .center
        statusLabel.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(statusLabel)

        let pill = LiquidGlassPillView(frame: .zero)
        pill.translatesAutoresizingMaskIntoConstraints = false
        pill.setItems([
            LiquidGlassPillItem(code: "all", label: "全部"),
            LiquidGlassPillItem(code: "high", label: "高危"),
            LiquidGlassPillItem(code: "err", label: "异常"),
            LiquidGlassPillItem(code: "evt", label: "活动"),
            LiquidGlassPillItem(code: "proc", label: "进程")
        ], selected: "all")
        pill.onPick = { [weak self] code, label in
            self?.statusLabel.text = "\(code) / \(label)"
        }
        view.addSubview(pill)

        NSLayoutConstraint.activate([
            pill.centerXAnchor.constraint(equalTo: view.centerXAnchor),
            pill.centerYAnchor.constraint(equalTo: view.centerYAnchor),
            pill.widthAnchor.constraint(equalToConstant: 360),
            pill.heightAnchor.constraint(equalToConstant: 78),
            statusLabel.topAnchor.constraint(equalTo: pill.bottomAnchor, constant: 16),
            statusLabel.centerXAnchor.constraint(equalTo: view.centerXAnchor)
        ])
    }
}
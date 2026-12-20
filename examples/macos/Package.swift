// swift-tools-version: 5.9
import PackageDescription

let package = Package(
    name: "LiquidGlassPillMacDemo",
    platforms: [.macOS(.v12)],
    targets: [
        .executableTarget(
            name: "LiquidGlassPillMacDemo",
            path: "Sources/Demo"
        )
    ]
)
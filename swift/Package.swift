// swift-tools-version: 5.9

import PackageDescription

let package = Package(
    name: "ReadingMachine",
    platforms: [.macOS(.v12)],
    targets: [
        .executableTarget(
            name: "ReadingMachine",
            dependencies: [
                .product(name: "RaycastSwiftMacros", package: "extensions-swift-tools"),
                .product(name: "RaycastSwiftPlugin", package: "extensions-swift-tools"),
                .product(name: "RaycastTypeScriptPlugin", package: "extensions-swift-tools"),
            ]
        ),
    ]
)
